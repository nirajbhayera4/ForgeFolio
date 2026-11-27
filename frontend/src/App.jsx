import { useCallback, useEffect, useState } from 'react';
import { gsap } from 'gsap';
import { api } from './api/client.js';
import Sidebar from './components/Sidebar.jsx';
import Topbar from './components/Topbar.jsx';
import Dashboard from './components/Dashboard.jsx';
import ProjectTable from './components/ProjectTable.jsx';
import ProjectDetail from './components/ProjectDetail.jsx';
import SubmitModal from './components/SubmitModal.jsx';
import GradeModal from './components/GradeModal.jsx';
import ChatPanel from './components/ChatPanel.jsx';
import Analytics from './components/Analytics.jsx';
import LandingPage from './components/LandingPage.jsx';
import LoginPage from './components/LoginPage.jsx';

export default function App() {
  const [role,setRole]=useState('student'),[user,setUser]=useState(null),[page,setPage]=useState('Overview');
  const [screen,setScreen]=useState('landing'),[loginRole,setLoginRole]=useState('student');
  const [projects,setProjects]=useState([]),[selected,setSelected]=useState(null),[modal,setModal]=useState(''),[chat,setChat]=useState(false),[toast,setToast]=useState('');
  const notify=useCallback(message=>{setToast(message);window.setTimeout(()=>setToast(''),2800)},[]);
  const refresh=useCallback(async()=>{try{const rows=await api.projects();setProjects(rows);return rows}catch(error){notify(`Could not load projects: ${error.message}`);return null}},[notify]);

  useEffect(()=>{
    api.me().then(async profile=>{setUser(profile);setRole(profile.role);setScreen('workspace');await refresh()}).catch(()=>{});
  },[refresh]);

  async function login(nextRole){try{const profile=await api.login(nextRole);setUser(profile);setRole(nextRole);setSelected(null);setPage('Overview');setProjects([]);setScreen('workspace');await refresh()}catch(error){notify(error.message)}}
  async function logout(){try{await api.logout()}finally{setUser(null);setSelected(null);setChat(false);setModal('');setPage('Overview');setScreen('landing')}}
  function openLogin(nextRole='student'){setLoginRole(nextRole);setScreen('login')}
  async function submitProject(form){if(modal==='resubmit'&&selected){const result=await api.submitVersion(selected._id,form);const rows=await refresh();if(rows)setSelected(rows.find(row=>row._id===selected._id)||selected);notify(`Version ${result.version} submitted`)}else{await api.submitProject(form);await refresh();notify('Project submitted and saved to MongoDB')}}
  async function saveGrade(payload){await api.grade(selected._id,payload);await refresh();setSelected({...selected,grade:{...payload,gradedAt:new Date()},status:'graded'});notify('Grade saved to the student project profile')}
  async function askAssistant(question){try{return await api.askAssistant(selected._id,question)}catch(error){return {answer:error.message,sources:[]}}}
  const filtered=projects.filter(p=>role!=='student'||String(p.student?._id||p.student)===String(user?._id||user?.id));

  if(screen==='landing')return <><LandingPage onLogin={()=>openLogin()} onRoleLogin={openLogin}/>{toast&&<div className="toast"><span>✓</span>{toast}</div>}</>;
  if(screen==='login')return <><LoginPage initialRole={loginRole} onBack={()=>setScreen('landing')} onDemoLogin={login} onCampusLogin={()=>notify('Campus SSO is not connected yet. Configure the university OIDC/SAML integration to enable this sign-in.')}/>{toast&&<div className="toast"><span>✓</span>{toast}</div>}</>;
  return <div className="app-shell"><Sidebar page={page} setPage={p=>{setPage(p);setSelected(null)}} role={role} user={user}/><main className="main"><Topbar page={page} project={selected} role={role} user={user} onLogout={logout} onNotify={()=>notify('You’re all caught up')}/><div className="content">
    {selected?<ProjectDetail key={selected._id} project={selected} role={role} onBack={()=>setSelected(null)} onGrade={()=>setModal('grade')} onChat={()=>setChat(true)} onResubmit={()=>setModal('resubmit')}/>:page==='Overview'?<Dashboard role={role} projects={filtered} onSelect={setSelected} onPage={setPage} onSubmit={()=>setModal('submit')} onNotify={notify}/>:page==='Projects'?<><section className="welcome compact"><div><div className="eyebrow">PROJECT LIBRARY</div><h1>All projects<span className="wave">✳</span></h1><p>Browse submissions, source files, and feedback in one place.</p></div>{role==='student'&&<button className="primary-button" onClick={()=>setModal('submit')}>＋ Add project <span className="button-arrow">↗</span></button>}</section><ProjectTable projects={filtered} onSelect={setSelected} onAll={()=>{}} onNotify={notify}/></>:page==='Analytics'?<Analytics projects={filtered}/>:<section className="empty-state"><div>♙</div><h2>Student profiles</h2><p>Profiles, project portfolios, and grades come from MongoDB and the campus identity provider.</p><button className="primary-button" onClick={()=>notify('Connect the campus SSO provider to provision student profiles')}>Connect campus SSO ↗</button></section>}
  </div></main>
  {chat&&selected&&<ChatPanel project={selected} onClose={()=>setChat(false)} onAsk={askAssistant}/>} {(modal==='submit'||modal==='resubmit')&&<SubmitModal project={modal==='resubmit'?selected:null} onClose={()=>setModal('')} onSubmit={submitProject}/>} {modal==='grade'&&selected&&<GradeModal project={selected} onClose={()=>setModal('')} onSave={saveGrade}/>} {toast&&<div className="toast"><span>✓</span>{toast}</div>}
  </div>;
}
