import path from 'node:path';
import crypto from 'node:crypto';
import { mkdir, readdir, stat, rm } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { Transform } from 'node:stream';
import unzipper from 'unzipper';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const exec = promisify(execFile);
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const uploadsRoot = path.join(projectRoot, 'uploads');
const MAX_FILES = 5000;
const MAX_FILE_BYTES = 100 * 1024 * 1024;
const MAX_PROJECT_BYTES = 500 * 1024 * 1024;

export async function indexProjectFiles(dir, base = dir, depth = 0, files = []) {
  if (depth > 12) throw new Error('Project folder nesting exceeds the 12-level limit.');
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (['.git', 'node_modules', '.next', 'dist'].includes(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) await indexProjectFiles(fullPath, base, depth + 1, files);
    else if (entry.isFile()) {
      if (files.length >= MAX_FILES) throw new Error('Project contains more than 5,000 files.');
      const size = (await stat(fullPath)).size;
      if (size > MAX_FILE_BYTES) throw new Error('A project file exceeds the 100 MB limit.');
      files.push({ path: path.relative(base, fullPath).replaceAll('\\', '/'), size });
    }
  }
  return files;
}

async function extractArchive(archivePath, destination) {
  const zip = createReadStream(archivePath).pipe(unzipper.Parse({ forceStream: true }));
  let fileCount = 0;
  let totalBytes = 0;
  for await (const entry of zip) {
    const name = String(entry.path || '').replaceAll('\\', '/');
    const parts = name.split('/');
    const target = path.resolve(destination, name);
    const relative = path.relative(destination, target);
    const unixMode = (entry.vars?.externalFileAttributes || 0) >>> 16;
    const isSymlink = (unixMode & 0o170000) === 0o120000;
    if (!name || path.posix.isAbsolute(name) || parts.some(part => part === '..') || path.isAbsolute(relative) || relative === '..' || relative.startsWith(`..${path.sep}`) || isSymlink) {
      entry.autodrain();
      throw new Error('The ZIP contains an unsafe path or symbolic link.');
    }
    if (entry.type === 'Directory') {
      await mkdir(target, { recursive: true });
      entry.autodrain();
      continue;
    }
    const expectedBytes = Number(entry.vars?.uncompressedSize || 0);
    fileCount += 1;
    if (fileCount > MAX_FILES || expectedBytes > MAX_FILE_BYTES || totalBytes + expectedBytes > MAX_PROJECT_BYTES) {
      entry.autodrain();
      throw new Error('The ZIP exceeds the limits of 5,000 files, 100 MB per file, or 500 MB extracted.');
    }
    await mkdir(path.dirname(target), { recursive: true });
    let written = 0;
    const limiter = new Transform({ transform(chunk, _encoding, callback) {
      written += chunk.length;
      if (written > MAX_FILE_BYTES || totalBytes + written > MAX_PROJECT_BYTES) return callback(new Error('The ZIP exceeds the extracted size limit.'));
      callback(null, chunk);
    } });
    try {
      await pipeline(entry, limiter, createWriteStream(target, { flags: 'wx' }));
    } catch (error) {
      throw new Error(`Could not safely extract ZIP entry: ${error.message}`);
    }
    if (written !== expectedBytes) throw new Error('The ZIP entry size did not match its directory metadata.');
    totalBytes += written;
  }
}

export async function importProject({ archive, repositoryUrl }) {
  await mkdir(uploadsRoot, { recursive: true });
  const projectId = crypto.randomUUID();
  const storagePath = path.join(uploadsRoot, projectId);
  await mkdir(storagePath, { recursive: true });
  try {
    if (archive) {
      await extractArchive(archive.path, storagePath);
      await rm(archive.path, { force: true });
    } else {
      await exec('git', ['clone', '--depth', '1', '--', repositoryUrl, storagePath], { timeout: 60000, maxBuffer: 1024 * 1024 });
    }
    const files = await indexProjectFiles(storagePath);
    const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
    if (totalBytes > MAX_PROJECT_BYTES) throw new Error('Project source exceeds the 500 MB total size limit.');
    return { storagePath, files };
  } catch (error) {
    await rm(storagePath, { recursive: true, force: true });
    throw error;
  }
}
