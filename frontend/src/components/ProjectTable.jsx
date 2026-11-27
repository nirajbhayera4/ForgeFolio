function initials(name = 'Student') { return name.split(' ').map(x => x[0]).slice(0, 2).join('').toUpperCase(); }
function statusLabel(status) { return status === 'graded' ? 'Graded' : status === 'in-review' ? 'In review' : 'Submitted'; }

export default function ProjectTable({ projects, onSelect, onAll, onNotify }) {
  return <section className="project-table">
    <div className="table-toolbar"><div className="filter-tabs"><button className="filter-active" onClick={onAll}>All projects <span>{projects.length}</span></button><button onClick={() => onNotify('Projects awaiting review')}>Needs review <span className="needs-count">{projects.filter(p => p.status !== 'graded').length}</span></button><button onClick={() => onNotify('Showing archived projects')}>Archived</button></div><div className="table-tools"><label className="search"><span>⌕</span><input placeholder="Search projects..."/></label><button className="small-icon">⚙</button></div></div>
    <div className="table-head"><span>PROJECT</span><span>STUDENT</span><span>TECH STACK</span><span>STATUS</span><span>SUBMITTED / DUE</span><span/></div>
    {projects.slice(0, 5).map((project, index) => {
      const name = project.student?.name || project.studentName || 'Student';
      const overdue = project.dueDate && new Date(project.dueDate) < new Date() && project.status !== 'graded';
      return <div className="project-row" key={project._id} onClick={() => onSelect(project)}>
        <div className="project-name"><div className={`project-symbol ${['lilac','mint','peach','blue'][index % 4]}`}>{project.title?.[0]}</div><div><b>{project.title}</b><small>{project.description || project.repositoryUrl || 'Student project submission'}</small></div></div>
        <div className="student-cell"><div className={`avatar ${['lilac','mint','peach','blue'][index % 4]}`}>{initials(name)}</div><div><b>{name}</b><small>{project.student?.studentId || 'B.Tech · CSE'}</small></div></div>
        <div className="stack-cell">{(project.techStack || ['Repository']).slice(0, 2).map(x => <span key={x}>{x}</span>)}</div>
        <div><span className={`status ${project.status === 'graded' ? 'graded' : project.status === 'in-review' ? 'review' : 'submitted'}`}><i/>{statusLabel(project.status)}</span></div>
        <div className="date-cell"><span>{project.createdAt ? new Date(project.createdAt).toLocaleDateString() : 'Today'}</span>{project.dueDate && <small className={overdue ? 'overdue-label' : ''}>{overdue ? 'Overdue · ' : 'Due · '}{new Date(project.dueDate).toLocaleDateString()}</small>}</div>
        <button className="row-more" onClick={event => { event.stopPropagation(); onSelect(project); }}>···</button>
      </div>;
    })}
    <button className="table-footer" onClick={onAll}>View all projects <span>→</span></button>
  </section>;
}
