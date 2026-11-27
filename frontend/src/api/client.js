const API = '/api';

async function request(url, options = {}) {
  const response = await fetch(`${API}${url}`, { credentials: 'include', ...options });
  const data = response.headers.get('content-type')?.includes('application/json') ? await response.json() : null;
  if (!response.ok) throw new Error(data?.message || 'The request could not be completed.');
  return data;
}

export const api = {
  login: role => request('/auth/demo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role }) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: () => request('/auth/me'),
  projects: () => request('/projects'),
  submitProject: formData => request('/projects', { method: 'POST', body: formData }),
  submitVersion: (id, formData) => request(`/projects/${id}/versions`, { method: 'POST', body: formData }),
  projectVersions: id => request(`/projects/${id}/versions`),
  projectFiles: (id, version) => request(`/projects/${id}/files?version=${version}`),
  projectComments: (id, version) => request(`/projects/${id}/comments?version=${version}`),
  addProjectComment: (id, payload) => request(`/projects/${id}/comments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }),
  replyToComment: (id, commentId, body) => request(`/projects/${id}/comments/${commentId}/replies`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ body }) }),
  resolveComment: (id, commentId, resolved) => request(`/projects/${id}/comments/${commentId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ resolved }) }),
  rubricTemplates: () => request('/projects/rubric-templates'),
  createRubricTemplate: payload => request('/projects/rubric-templates', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }),
  setDeadline: (id, dueDate) => request(`/projects/${id}/deadline`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ dueDate }) }),
  markInReview: id => request(`/projects/${id}/review`, { method: 'POST' }),
  projectSource: (id, filePath, version) => request(`/projects/${id}/source?path=${encodeURIComponent(filePath)}&version=${version}`),
  generateReport: id => request(`/projects/${id}/report`, { method: 'POST' }),
  grade: (id, payload) => request(`/projects/${id}/grade`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }),
  askAssistant: (id, question) => request(`/projects/${id}/assistant`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question }) })
};
