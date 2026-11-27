import path from 'node:path';
import { realpath, readFile } from 'node:fs/promises';

const TEXT_EXTENSIONS = new Set([
  '.js','.jsx','.ts','.tsx','.mjs','.cjs','.py','.java','.kt','.go','.rs','.rb','.php','.cs','.cpp','.c','.h','.hpp',
  '.html','.css','.scss','.sass','.json','.md','.mdx','.txt','.yaml','.yml','.toml','.xml','.sql','.sh','.bash','.vue','.svelte'
]);
const SECRET_NAME = /(^\.env($|\.)|secret|credential|token|private|id_rsa|\.pem$|\.key$|\.p12$|\.pfx$)/i;
const STOP_WORDS = new Set(['the','and','for','that','this','with','from','what','where','when','does','how','are','can','you','project','file','code','into','then','than','have','has','does','not','use','using','about']);

function tokens(text) {
  return [...new Set((text.toLowerCase().match(/[a-z0-9_./-]{3,}/g) || []).filter(word => !STOP_WORDS.has(word)))];
}

function scoreText(text, terms) {
  const haystack = text.toLowerCase();
  return terms.reduce((score, term) => score + (haystack.includes(term) ? (term.length > 5 ? 2 : 1) : 0), 0);
}

export async function retrieveProjectContext(project, question) {
  const root = await realpath(project.storagePath);
  const terms = tokens(question);
  const candidates = project.files
    .filter(file => {
      const name = path.posix.basename(file.path);
      return TEXT_EXTENSIONS.has(path.posix.extname(name).toLowerCase()) && !SECRET_NAME.test(name) && file.size <= 300_000;
    })
    .map(file => ({ file, pathScore: scoreText(file.path, terms) }))
    .sort((a,b) => b.pathScore - a.pathScore)
    .slice(0, 120);

  const chunks = [];
  for (const { file, pathScore } of candidates) {
    const fullPath = path.resolve(root, file.path);
    if (!fullPath.startsWith(root + path.sep)) continue;
    try {
      const actualPath = await realpath(fullPath);
      if (!actualPath.startsWith(root + path.sep)) continue;
      const content = (await readFile(actualPath, 'utf8')).slice(0, 60_000);
      if (content.includes('\u0000')) continue;
      const lines = content.split(/\r?\n/);
      const windowSize = 70;
      for (let start=0; start<lines.length; start+=55) {
        const end = Math.min(start + windowSize, lines.length);
        const body = lines.slice(start,end).join('\n');
        const textScore = scoreText(body, terms);
        chunks.push({ path: file.path, startLine: start + 1, endLine: end, score: textScore + Math.min(pathScore,5), body });
      }
    } catch { /* Ignore deleted, invalid, or unreadable files. */ }
  }

  chunks.sort((a,b)=>b.score-a.score);
  let budget = 24_000;
  const selected = [];
  for (const chunk of chunks) {
    if (selected.length >= 8 || budget <= 0) break;
    if (chunk.score === 0 && selected.length > 0) continue;
    const source = { path: chunk.path, startLine: chunk.startLine, endLine: chunk.endLine };
    const text = `SOURCE ${source.path}:${source.startLine}-${source.endLine}\n${chunk.body}`;
    if (text.length > budget) continue;
    selected.push({ ...source, text });
    budget -= text.length;
  }

  return { sources: selected.map(({path,startLine,endLine})=>({path,startLine,endLine})), context: selected.map(item=>item.text).join('\n\n---\n\n') };
}
