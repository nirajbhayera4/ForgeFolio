import ProjectTable from './ProjectTable.jsx';

function Stat({ icon, label, value, note, accent }) { return <div className="stat-card"><div className={`stat-icon ${accent}`}>{icon}</div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-note">{note}</div></div>; }

export default function Dashboard({ role, projects, onSelect, onPage, onSubmit, onNotify }) {
  const pending=projects.filter(p=>p.status!=='graded').length;
  const now=Date.now();
  const dueSoon=projects.filter(p=>p.dueDate&&p.status!=='graded'&&new Date(p.dueDate).getTime()>=now&&new Date(p.dueDate).getTime()-now<7*24*60*60*1000).length;
  return <><section className="welcome"><div><div className="eyebrow"><span className="live-dot"/> YOUR REVIEW SPACE <span className="slash">/</span> FALL 2025</div><h1>{role==='teacher'?'Good morning, Meera':'Your work, in focus'}<span className="wave">✳</span></h1><p>{role==='teacher'?'Here’s what’s happening across your project reviews today.':'Welcome back. Here’s the latest on your projects and feedback.'}</p></div><button className="primary-button" onClick={role==='student'?onSubmit:()=>onPage('Projects')}><span>{role==='student'?'+':'▤'}</span>{role==='student'?'Submit a project':'Review projects'}<span className="button-arrow">↗</span></button></section>
    <section className="stats"><Stat icon="▤" label="Total projects" value={String(projects.length).padStart(2,'0')} note="Across your courses" accent="lavender"/><Stat icon="◷" label="Awaiting review" value={String(pending).padStart(2,'0')} note="Ready for your feedback" accent="amber"/><Stat icon="✓" label="Reviewed this week" value="12" note={<span className="up">↗ 18% from last week</span>} accent="green"/><Stat icon="✦" label="Class average" value="87.4" note={<span className="up">+2.6 this semester</span>} accent="blue"/><Stat icon="◴" label="Due this week" value={String(dueSoon).padStart(2,'0')} note="Unfinished projects" accent="amber"/></section>
    <section className="section-head"><div><h2>{role==='teacher'?'Recent submissions':'My projects'} <span className="count-pill">{projects.length}</span></h2><p>{role==='teacher'?'A little progress goes a long way.':'Keep building. Your progress is saved here.'}</p></div><button className="text-link" onClick={()=>onPage('Projects')}>All projects <span>↗</span></button></section>
    <ProjectTable projects={projects} onSelect={onSelect} onAll={()=>onPage('Projects')} onNotify={onNotify}/>
    <footer className="footer"><span>© 2025 ForgeFolio</span><span>Made for the makers of tomorrow <i>✳</i></span><span>Help center&nbsp; · &nbsp;Privacy</span></footer>
  </>;
}
