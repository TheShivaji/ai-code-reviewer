import { NavLink, useNavigate } from 'react-router-dom';
import { Code2, Plus, LogOut } from 'lucide-react';
import { useAuth } from '../features/auth/hook/useAuth.ts';
import { useAppDispatch } from '../app/hooks.ts';
import { clearReview } from '../features/chat/reviewSlice.ts';
export const Sidebar = () => {
 const { user, handleLogout } = useAuth(); const navigate = useNavigate(); const dispatch = useAppDispatch();
 return <header className="workspace-header">
 <div className="header-top"><NavLink to="/dashboard" className="brand"><span className="brand-mark"><Code2 size={21}/></span>codereview<span className="brand-ai">AI</span></NavLink><span className="header-slash">/</span><span className="workspace-name">{user?.name ? user.name.split(' ')[0] + '’s workspace' : 'Personal workspace'}</span><span className="workspace-tag">Personal</span><div className="header-actions"><button className="btn btn-secondary" onClick={()=>{dispatch(clearReview());navigate('/dashboard');}}><Plus size={15}/><span>New review</span></button><span className="user-avatar" title={user?.email}>{user?.name?.charAt(0)?.toUpperCase() || 'U'}</span><button className="btn btn-ghost" aria-label="Sign out" onClick={async()=>{await handleLogout();navigate('/login');}}><LogOut size={16}/></button></div></div>
 <nav className="workspace-nav" aria-label="Main navigation"><NavLink to="/dashboard">Overview</NavLink><NavLink to="/history">Review history</NavLink><span className="nav-caption">YOUR CODE. A SECOND PERSPECTIVE.</span></nav></header>;
};
export default Sidebar;
