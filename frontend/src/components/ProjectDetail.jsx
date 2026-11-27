import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client.js';
import ReportModal from './ReportModal.jsx';
import './project-explorer.css';

const TEXT_EXTENSIONS = new Set(['.js','.jsx','.ts','.tsx','.mjs','.cjs','.py','.java','.kt','.go','.rs','.rb','.php','.cs','.cpp','.c','.h','.hpp','.html','.css','.scss','.sass','.json','.md','.mdx','.txt','.yaml','.yml','.toml','.xml','.sql','.sh','.bash','.vue','.svelte']);
const SECRET_FILE = /(^|\/)(\.env($|\.)[^/]*|[^/]*(secret|credential|token|private|id_rsa)[^/]*|[^/]+\.(pem|key|p12|pfx))$/i;

function isReadableFile(file) {
  const ext = file.path.match(/\.[^.\/]+$/)?.[0]?.toLowerCase() || '';
  return TEXT_EXTENSIONS.has(ext) && file.size <= 200 * 1024 && !SECRET_FILE.test(file.path);
}

function detectStack(files) {
  const paths = files.map(file => file.path.toLowerCase());
  const badges = [];
  if (paths.some(path => /(^|\/)package\.json$/.test(path))) badges.push('Node.js');
  if (paths.some(path => /(^|\/)(requirements\.txt|pyproject\.toml|setup\.py)$/.test(path)) || paths.some(path => path.endsWith('.py'))) badges.push('Python');
  if (paths.some(path => path.endsWith('.jsx') || path.endsWith('.tsx'))) badges.push('React');
  if (paths.some(path => /(^|\/)pom\.xml$/.test(path)) || paths.some(path => path.endsWith('.java'))) badges.push('Java');
  if (paths.some(path => /(^|\/)go\.mod$/.test(path)) || paths.some(path => path.endsWith('.go'))) badges.push('Go');
  if (paths.some(path => /(^|\/)composer\.json$/.test(path)) || paths.some(path => path.endsWith('.php'))) badges.push('PHP');
  if (paths.some(path => path.endsWith('.cs') || /(^|\/)\.csproj$/.test(path))) badges.push('.NET');
  if (paths.some(path => /(^|\/)cargo\.toml$/.test(path)) || paths.some(path => path.endsWith('.rs'))) badges.push('Rust');
  if (paths.some(path => /(^|\/)index\.html$/.test(path))) badges.push('HTML');
  return [...new Set(badges)].slice(0, 6);
}

export default function ProjectDetail({ project, role, onBack, onGrade, onChat, onResubmit }) {
  const [files, setFiles] = useState([]);
  const [versions, setVersions] = useState([]);
  const [versionNumber, setVersionNumber] = useState(1);
  const [query, setQuery] = useState('');
  const [selectedPath, setSelectedPath] = useState('');
  const [source, setSource] = useState('');
  const [sourceLoading, setSourceLoading] = useState(false);
  const [sourceError, setSourceError] = useState('');
  const [comments, setComments] = useState([]);
  const [commentStart, setCommentStart] = useState(1);
  const [commentEnd, setCommentEnd] = useState(1);
  const [commentBody, setCommentBody] = useState('');
  const [replyDrafts, setReplyDrafts] = useState({});
  const [commentBusy, setCommentBusy] = useState(false);
  const [commentError, setCommentError] = useState('');
  const [deadline, setDeadline] = useState(project.dueDate ? new Date(project.dueDate).toISOString().slice(0, 10) : '');
  const [savedDeadline, setSavedDeadline] = useState(project.dueDate || null);
  const [deadlineBusy, setDeadlineBusy] = useState(false);
  const [workflowStatus, setWorkflowStatus] = useState(project.status);
  const [report, setReport] = useState(project.report || null);
  const [showReport, setShowReport] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState('');
  const readableFiles = useMemo(() => files.filter(isReadableFile), [files]);
  const filteredFiles = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return readableFiles.filter(file => !needle || file.path.toLowerCase().includes(needle)).slice(0, 300);
  }, [readableFiles, query]);
  const stack = useMemo(() => detectStack(files), [files]);

  const openSource = useCallback(async filePath => {
    setSelectedPath(filePath);
    setSource('');
    setSourceError('');
    setSourceLoading(true);
    try {
      const result = await api.projectSource(project._id, filePath, versionNumber);
      setSource(result.content);
    } catch (error) {
      setSourceError(error.message);
    } finally {
      setSourceLoading(false);
    }
  }, [project._id, versionNumber]);

  useEffect(() => {
    let active = true;
    api.projectVersions(project._id).then(rows => {
      if (!active) return;
      setVersions(rows);
      setVersionNumber(rows[0]?.number || 1);
    }).catch(error => { if (active) setSourceError(error.message); });
    return () => { active = false; };
  }, [project._id, project.updatedAt]);

  useEffect(() => {
    let active = true;
    api.projectFiles(project._id, versionNumber).then(rows => {
      if (!active) return;
      setFiles(rows);
      const preferred = rows.find(file => /^readme\.md$/i.test(file.path.split('/').at(-1)) && isReadableFile(file)) || rows.find(isReadableFile);
      if (preferred) openSource(preferred.path);
      else { setSelectedPath(''); setSource(''); }
    }).catch(error => { if (active) setSourceError(error.message); });
    api.projectComments(project._id, versionNumber).then(rows => { if (active) setComments(rows); }).catch(() => { if (active) setComments([]); });
    return () => { active = false; };
  }, [project._id, versionNumber, openSource]);

  useEffect(() => {
    setDeadline(project.dueDate ? new Date(project.dueDate).toISOString().slice(0, 10) : '');
    setSavedDeadline(project.dueDate || null);
    setWorkflowStatus(project.status);
  }, [project._id, project.dueDate, project.status]);

  async function fetchReport() {
    setShowReport(true);
    setReportLoading(true);
    setReportError('');
    try {
      const generated = await api.generateReport(project._id);
      setReport(generated);
    } catch (error) {
      setReportError(error.message);
    } finally {
      setReportLoading(false);
    }
  }

  function openReport() {
    setShowReport(true);
    if (!report) fetchReport();
  }

  const fileComments = comments.filter(comment => comment.filePath === selectedPath);

  async function refreshComments() {
    setComments(await api.projectComments(project._id, versionNumber));
  }

  async function saveComment() {
    setCommentError('');
    setCommentBusy(true);
    try {
      await api.addProjectComment(project._id, { version: versionNumber, filePath: selectedPath, startLine: Number(commentStart), endLine: Number(commentEnd), body: commentBody });
      setCommentBody('');
      await refreshComments();
    } catch (error) { setCommentError(error.message); }
    finally { setCommentBusy(false); }
  }

  async function reply(commentId) {
    const body = String(replyDrafts[commentId] || '').trim();
    if (!body) return;
    setCommentError('');
    try {
      await api.replyToComment(project._id, commentId, body);
      setReplyDrafts(current => ({ ...current, [commentId]: '' }));
      await refreshComments();
    } catch (error) { setCommentError(error.message); }
  }

  async function toggleResolved(comment) {
    try {
      await api.resolveComment(project._id, comment._id, !comment.resolved);
      await refreshComments();
    } catch (error) { setCommentError(error.message); }
  }

  async function saveDeadline() {
    setDeadlineBusy(true);
    try { const result = await api.setDeadline(project._id, deadline || null); setSavedDeadline(result.dueDate); }
    catch (error) { setCommentError(error.message); }
    finally { setDeadlineBusy(false); }
  }

  async function startReview() {
    try { const result = await api.markInReview(project._id); setWorkflowStatus(result.status); }
    catch (error) { setCommentError(error.message); }
  }

  const student = project.student?.name || project.studentName || 'Student';
  const language = selectedPath.match(/\.([^.\/]+)$/)?.[1]?.toUpperCase() || 'SOURCE';
  const selectedVersion = versions.find(version => version.number === versionNumber);

  return <>
    <button className="back-link" onClick={onBack}>← Back to projects</button>
    <section className="detail-hero">
      <div className="project-symbol detail-symbol blue">{project.title?.[0]}</div>
      <div className="detail-title">
        <div className="eyebrow">PROJECT SUBMISSION <span className="slash">/</span> {workflowStatus?.toUpperCase()}</div>
        <h1>{project.title}</h1>
        <p>{project.description || project.repositoryUrl || `Submitted by ${student}`}</p>
      </div>
      <div className="detail-actions">
        <button className="secondary-button" onClick={onChat}>✦ Ask assistant</button>
        {role === 'teacher' && <>
          <button className="secondary-button" onClick={openReport}>▤ {report ? 'View report' : 'Generate report'}</button>
          {workflowStatus === 'submitted' && <button className="secondary-button" onClick={startReview}>Start review</button>}
          <button className="primary-button" onClick={onGrade}>Grade project ↗</button>
        </>}
        {role === 'student' && <button className="secondary-button" onClick={onResubmit}>Submit new version</button>}
      </div>
    </section>

    <div className="detail-grid">
      <section className="project-explorer">
        <header className="explorer-header">
          <div><b>Project explorer</b><small>Browse source files without running submitted code</small></div>
          <span>{files.length} FILES · v{versionNumber}</span>
        </header>
        <div className="version-bar"><label>Submission version <select value={versionNumber} onChange={event => setVersionNumber(Number(event.target.value))}>{[...versions].sort((a,b) => b.number-a.number).map(version => <option key={version.number} value={version.number}>v{version.number} · {new Date(version.submittedAt).toLocaleDateString()}{version.grade?.score != null ? ` · ${version.grade.score}/100` : ''}</option>)}</select></label><small>{versions.find(version => version.number === versionNumber)?.notes || 'No version notes'}</small></div>
        <div className="stack-summary">
          <span>DETECTED STACK</span>
          <div>{stack.length ? stack.map(item => <i key={item}>{item}</i>) : <small>Inspecting project files</small>}</div>
        </div>
        <div className="explorer-body">
          <aside className="explorer-file-panel">
            <label className="explorer-search"><span>⌕</span><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Find a source file" aria-label="Find a source file" /></label>
            <div className="explorer-file-count">{filteredFiles.length}{readableFiles.length > 300 ? '+' : ''} readable files</div>
            <div className="explorer-file-list">
              {filteredFiles.map(file => <button className={selectedPath === file.path ? 'explorer-file active' : 'explorer-file'} key={file.path} onClick={() => openSource(file.path)} title={file.path}>
                <span>⌘</span><code>{file.path}</code><small>{Math.max(1, Math.ceil(file.size / 1024))} KB</small>
              </button>)}
              {!filteredFiles.length && <p className="explorer-empty">No readable files match this search.</p>}
            </div>
          </aside>
          <section className="explorer-source" aria-live="polite">
            <header><code>{selectedPath || 'Select a source file'}</code><span>{selectedPath ? language : ''}</span></header>
            {sourceLoading ? <div className="explorer-message">Loading source…</div>
              : sourceError ? <div className="explorer-message explorer-error">{sourceError}</div>
                : selectedPath ? <pre>{source}</pre>
                  : <div className="explorer-message">Choose a file to inspect its source.</div>}
            {selectedPath && <div className="source-review">
              <div className="source-review-heading"><b>Review comments</b><span>{fileComments.length} on this file</span></div>
              {role === 'teacher' && source && <div className="new-comment-form">
                <div className="comment-line-range"><label>From line<input type="number" min="1" value={commentStart} onChange={event => setCommentStart(event.target.value)}/></label><label>To line<input type="number" min="1" value={commentEnd} onChange={event => setCommentEnd(event.target.value)}/></label></div>
                <textarea value={commentBody} onChange={event => setCommentBody(event.target.value)} maxLength="4000" placeholder="Leave feedback on this part of the file…"/>
                <button className="secondary-button" onClick={saveComment} disabled={commentBusy || !commentBody.trim()}>{commentBusy ? 'Posting…' : 'Add source comment'}</button>
              </div>}
              {fileComments.map(comment => <article className={`source-comment ${comment.resolved?'resolved':''}`} key={comment._id}>
                <header><b>L{comment.startLine}{comment.endLine !== comment.startLine ? `–L${comment.endLine}` : ''}</b><span>{comment.author?.name || 'Teacher'} · {new Date(comment.createdAt).toLocaleDateString()}</span></header>
                <p>{comment.body}</p>
                {comment.replies?.map(item => <div className="source-reply" key={item._id}><b>{item.author?.name || 'User'}</b><span>{item.body}</span></div>)}
                <div className="comment-actions"><button className="text-link" onClick={() => toggleResolved(comment)}>{comment.resolved ? 'Reopen thread' : 'Mark resolved'}</button></div>
                {!comment.resolved && <div className="comment-reply-form"><input value={replyDrafts[comment._id] || ''} onChange={event => setReplyDrafts(current => ({ ...current, [comment._id]: event.target.value }))} placeholder="Reply to this comment" maxLength="2000"/><button className="text-link" onClick={() => reply(comment._id)}>Reply</button></div>}
              </article>)}
              {commentError && <p className="form-error">{commentError}</p>}
              {!fileComments.length && role !== 'teacher' && <small className="no-comments">No review comments on this file yet.</small>}
            </div>}
          </section>
        </div>
        <footer className="explorer-footer">Text files up to 200 KB are shown. Likely secret files and binaries are excluded.</footer>
      </section>

      <section className="submission-card">
        <div className="card-title"><div><b>Submission details</b><small>Files and student information</small></div></div>
        <div className="student-detail"><div className="avatar big blue">{student.split(' ').map(x => x[0]).slice(0, 2).join('')}</div><div><b>{student}</b><small>{project.student?.studentId || 'B.Tech · Computer Science'}</small></div></div>
        <div className="info-row"><span>Submitted</span><b>{new Date(versions.find(version => version.number === versionNumber)?.submittedAt || project.createdAt).toLocaleDateString()}</b></div>
        <div className="info-row"><span>Submission history</span><b>{versions.length} version{versions.length === 1 ? '' : 's'}</b></div>
        <div className="info-row"><span>Course</span><b>{project.course || 'Web Development II'}</b></div>
        <div className="info-row"><span>Files indexed</span><b>{files.length}</b></div>
        <div className="info-row"><span>Repository</span><a href={selectedVersion?.repositoryUrl || project.repositoryUrl || '#'} target="_blank" rel="noreferrer">{selectedVersion?.repositoryUrl || project.repositoryUrl ? 'View repository' : 'Uploaded archive'} ↗</a></div>
        <div className="deadline-control"><label>DEADLINE {role === 'teacher' && <input type="date" value={deadline} onChange={event => setDeadline(event.target.value)}/>}</label>{role === 'teacher' ? <button className="text-link" onClick={saveDeadline} disabled={deadlineBusy}>{deadlineBusy ? 'Saving…' : 'Save deadline'}</button> : <b>{project.dueDate ? new Date(project.dueDate).toLocaleDateString() : 'No deadline set'}</b>}</div>
        <div className="detail-stack"><span>TECH STACK</span><div>{(stack.length ? stack : ['Needs review']).map(item => <i key={item}>{item}</i>)}</div></div>
      </section>
    </div>

    <section className="progress-card"><div><span>SUBMISSION PROGRESS</span><b>{workflowStatus === 'graded' ? 'Review complete' : workflowStatus === 'in-review' ? 'Teacher review in progress' : 'Submitted and awaiting review'}</b></div><ol><li className="complete">Submitted</li><li className={workflowStatus === 'in-review' || workflowStatus === 'graded' ? 'complete' : ''}>In review</li><li className={workflowStatus === 'graded' ? 'complete' : ''}>Graded</li></ol><div className="progress-deadline">{savedDeadline ? `Due ${new Date(savedDeadline).toLocaleDateString()}${new Date(savedDeadline) < new Date() && workflowStatus !== 'graded' ? ' · overdue' : ''}` : 'No deadline set'}</div></section>
    <section className="feedback-card"><div><span className="feedback-icon">✦</span><b>Assessment & feedback</b><small>{project.grade?.gradedAt ? `Graded · ${new Date(project.grade.gradedAt).toLocaleDateString()}` : 'Not graded yet'}</small></div><div className="score-chip">{project.grade?.score ?? '—'} <small>/ 100</small></div>{project.grade?.feedback && <p>{project.grade.feedback}</p>}{role === 'teacher' && !project.grade?.score && <button className="text-link" onClick={onGrade}>Start assessment →</button>}</section>
    {showReport && <ReportModal report={report} projectTitle={project.title} loading={reportLoading} error={reportError} onClose={() => setShowReport(false)} onRegenerate={fetchReport} />}
  </>;
}
