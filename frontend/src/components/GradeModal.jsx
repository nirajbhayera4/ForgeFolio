import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/client.js';

const DEFAULT_CRITERIA = [
  { name: 'Technical execution', score: 0, maxScore: 5 },
  { name: 'Design and usability', score: 0, maxScore: 5 },
  { name: 'Documentation', score: 0, maxScore: 5 }
];

export default function GradeModal({ project, onClose, onSave }) {
  const existingRubric = project.grade?.rubric;
  const [score, setScore] = useState(project.grade?.score ?? 0);
  const [feedback, setFeedback] = useState(project.grade?.feedback || '');
  const [criteria, setCriteria] = useState(existingRubric?.criteria?.length
    ? existingRubric.criteria.map(item => ({ ...item })) : DEFAULT_CRITERIA);
  const [templates, setTemplates] = useState([]);
  const [templateId, setTemplateId] = useState(existingRubric?.templateId || '');
  const [templateName, setTemplateName] = useState(existingRubric?.templateName || '');
  const [newTemplateName, setNewTemplateName] = useState('');
  const [showTemplateForm, setShowTemplateForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const rubricTotal = useMemo(() => criteria.reduce((sum, item) => sum + Number(item.maxScore || 0), 0), [criteria]);

  useEffect(() => {
    api.rubricTemplates().then(setTemplates).catch(() => setTemplates([]));
  }, []);

  function chooseTemplate(id) {
    setTemplateId(id);
    const template = templates.find(item => item._id === id);
    if (!template) {
      setTemplateName('');
      setCriteria(DEFAULT_CRITERIA.map(item => ({ ...item })));
      return;
    }
    setTemplateName(template.name);
    setCriteria(template.criteria.map(item => ({ name: item.name, maxScore: item.maxScore, score: 0 })));
  }

  function updateCriterion(index, changes) {
    setCriteria(current => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...changes } : item));
  }

  function addCriterion() {
    if (criteria.length < 12) setCriteria(current => [...current, { name: '', score: 0, maxScore: 5 }]);
  }

  async function saveTemplate() {
    setError('');
    try {
      const template = await api.createRubricTemplate({ name: newTemplateName, course: project.course, criteria: criteria.map(({ name, maxScore }) => ({ name, maxScore: Number(maxScore) })) });
      setTemplates(current => [...current, template].sort((a, b) => a.name.localeCompare(b.name)));
      setTemplateId(template._id);
      setTemplateName(template.name);
      setShowTemplateForm(false);
      setNewTemplateName('');
    } catch (e) { setError(e.message); }
  }

  async function save() {
    setError('');
    if (!Number.isFinite(Number(score)) || Number(score) < 0 || Number(score) > 100) { setError('Overall score must be between 0 and 100.'); return; }
    if (criteria.some(item => !item.name.trim() || Number(item.score) < 0 || Number(item.score) > Number(item.maxScore))) { setError('Check each rubric name and score.'); return; }
    setBusy(true);
    try {
      await onSave({
        score: Number(score), feedback,
        rubric: { templateId: templateId || null, templateName, criteria: criteria.map(item => ({ name: item.name.trim(), score: Number(item.score), maxScore: Number(item.maxScore) })) }
      });
      onClose();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  return <div className="modal-backdrop" onClick={onClose}><div className="modal grade-modal" onClick={e => e.stopPropagation()}>
    <button className="modal-close" onClick={onClose}>×</button>
    <div className="eyebrow">REVIEW PROJECT</div><h2>Share your assessment</h2>
    <p className="modal-sub">Apply a saved course rubric or create one as you review.</p>
    <label className="field-label">RUBRIC TEMPLATE
      <select value={templateId} onChange={e => chooseTemplate(e.target.value)}>
        <option value="">Quick rubric</option>
        {templates.filter(item => item.course === project.course).map(item => <option key={item._id} value={item._id}>{item.name}</option>)}
      </select>
    </label>
    <div className="rubric rubric-editor"><div className="rubric-editor-heading"><span>CRITERIA · {rubricTotal} POINTS</span><button type="button" className="text-link" onClick={addCriterion} disabled={criteria.length >= 12}>Add criterion +</button></div>
      {criteria.map((item, index) => <div className="rubric-criterion" key={`${index}-${item.name}`}>
        <input aria-label="Criterion name" value={item.name} onChange={e => updateCriterion(index, { name: e.target.value })} placeholder="Criterion" />
        <label><input aria-label={`${item.name || 'Criterion'} score`} type="number" min="0" max={item.maxScore} step="0.5" value={item.score} onChange={e => updateCriterion(index, { score: Number(e.target.value) })}/><span>/ {item.maxScore}</span></label>
      </div>)}
    </div>
    <button type="button" className="text-link rubric-save-template" onClick={() => setShowTemplateForm(value => !value)}>{showTemplateForm ? 'Close template form' : 'Save these criteria as a course template'}</button>
    {showTemplateForm && <div className="rubric-template-form"><label className="field-label">TEMPLATE NAME<input value={newTemplateName} onChange={e => setNewTemplateName(e.target.value)} maxLength="100" placeholder="e.g. Web app project rubric"/></label><small>Saved to {project.course}</small><button type="button" className="secondary-button" onClick={saveTemplate} disabled={!newTemplateName.trim()}>Save template</button></div>}
    <label className="field-label">OVERALL GRADE<div className="grade-input"><input type="number" min="0" max="100" value={score} onChange={e => setScore(e.target.value)}/><span>/ 100</span></div></label>
    <label className="field-label">FEEDBACK<textarea value={feedback} onChange={e => setFeedback(e.target.value)} placeholder="Share specific, constructive feedback..." rows="4"/></label>
    {error && <p className="form-error">{error}</p>}
    <button className="primary-button modal-submit" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save grade ↗'}</button>
  </div></div>;
}
