const navigation = [['Overview','▦'],['Projects','▱'],['Students','♙'],['Analytics','⌁']];

export default function Sidebar({ page, setPage, role, user }) {
  return <aside className="sidebar">
    <div className="brand"><div className="brand-mark"><span/><span/><span/></div><span>forgefolio</span><small>EDU</small></div>
    <div className="workspace"><span className="campus-dot">G</span><div><b>Graphic Era Hill</b><small>University workspace</small></div><span className="chevrons">⌄</span></div>
    <div className="side-label">WORKSPACE</div>
    <nav>{navigation.map(([name,icon])=><button key={name} className={`nav-item ${page===name?'active':''}`} onClick={()=>setPage(name)}><span className="nav-icon">{icon}</span>{name}{name==='Projects'&&<em>04</em>}</button>)}</nav>
    <div className="side-label course-label">COURSES <button>+</button></div>
    <div className="course"><i className="course-dot dot-purple"/>Web Development II</div><div className="course"><i className="course-dot dot-green"/>Software Engineering</div>
    <div className="sidebar-bottom"><div className="upgrade"><div className="upgrade-icon">✦</div><b>Better reviews,<br/>brighter futures.</b><p>Give every project the feedback it deserves.</p><button>Explore toolkit <span>↗</span></button></div><button className="nav-item"><span className="nav-icon">⚙</span>Settings</button><div className="profile"><div className="avatar avatar-user">{user?.name?.split(' ').map(x=>x[0]).slice(-2).join('')||'MJ'}</div><div className="profile-copy"><b>{user?.name||'Dr. Meera Joshi'}</b><small>{role==='teacher'?'Faculty · Computer Science':'B.Tech · Computer Science'}</small></div><button className="more">···</button></div></div>
  </aside>;
}
