import { useState } from 'react';

export default function SubmitModal({ onClose, onSubmit, project = null }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const form = new FormData(event.currentTarget);
    try { await onSubmit(form); onClose(); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  return <div className="modal-backdrop" onClick={onClose}><div className="modal" onClick={e => e.stopPropagation()}>
    <button className="modal-close" onClick={onClose}>×</button>
    <div className="eyebrow">STUDENT WORKSPACE</div>
    <h2>{project ? 'Submit a new version' : 'Submit your project'}</h2>
    <p className="modal-sub">{project ? `Upload a new source snapshot for ${project.title}. Earlier versions and their feedback stay available.` : 'Share a public GitHub/GitLab repository or upload your ZIP archive.'}</p>
    <form onSubmit={submit}>
      {project ? <input type="hidden" name="title" value={project.title}/> : <label className="field-label">PROJECT TITLE<input name="title" required maxLength="120" placeholder="e.g. CampusConnect"/></label>}
      <label className="field-label">GITHUB OR GITLAB URL<input name="repositoryUrl" placeholder="https://github.com/you/project"/></label>
      <div className="or-divider"><span>OR UPLOAD AN ARCHIVE</span></div>
      <label className="dropzone"><input name="archive" type="file" accept=".zip,application/zip"/><span className="upload-icon">↑</span><b>Choose a ZIP file</b><small>Up to 100 MB · ZIP format</small></label>
      {project ? <label className="field-label">VERSION NOTES<textarea name="notes" rows="3" placeholder="What changed in this version?"/></label> : <label className="field-label">PROJECT SUMMARY<textarea name="description" rows="3" placeholder="What does your project do?"/></label>}
      {error && <p className="form-error">{error}</p>}
      <div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button" disabled={busy}>{busy ? 'Submitting…' : project ? 'Submit new version ↗' : 'Submit project ↗'}</button></div>
    </form>
  </div></div>;
}
