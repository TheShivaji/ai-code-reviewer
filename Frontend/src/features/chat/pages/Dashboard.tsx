import React, { useState, FormEvent } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Code2, GitFork, Link2, AlertCircle,
  Terminal, Sparkles, LucideIcon
} from 'lucide-react';
const AgentLoader = React.lazy(() => import('../components/AgentLoader.tsx'));
const ReviewResult = React.lazy(() => import('../components/ReviewResult.tsx'));
import { createReview as createReviewAPI } from '../services/api.ts';
import { setCurrentReview, setLoading, setError } from '../reviewSlice.ts';
import type { RootState, AppDispatch } from '../../../app/app.store.ts';
import type { SourceMode, CreateReviewPayload } from '../../../types';

interface SourceTabConfig {
  id: SourceMode;
  label: string;
  icon: LucideIcon;
  desc: string;
}

const SOURCE_TABS: SourceTabConfig[] = [
  { id: 'paste',  label: 'Paste Code',   icon: Code2,    desc: 'Paste your source code directly' },
  { id: 'github', label: 'GitHub File',  icon: Link2,    desc: 'Fetch a file from a public GitHub repo' },
  { id: 'pr',     label: 'PR / MR Diff', icon: GitFork,  desc: 'Review a Pull or Merge Request diff' },
];

const LANGUAGES = [
  { value: 'auto',       label: '🔍 Auto Detect' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'python',     label: 'Python' },
  { value: 'java',       label: 'Java' },
  { value: 'cpp',        label: 'C++' },
  { value: 'go',         label: 'Go' },
  { value: 'rust',       label: 'Rust' },
  { value: 'php',        label: 'PHP' },
  { value: 'ruby',       label: 'Ruby' },
];

export const Dashboard: React.FC = () => {
  const dispatch: AppDispatch = useDispatch();
  const { currentReview, isLoading, error } = useSelector((s: RootState) => s.review);

  const [activeTab, setActiveTab]         = useState<SourceMode>('paste');
  const [code, setCode]                   = useState('');
  const [language, setLanguage]           = useState('auto');
  const [githubUrl, setGithubUrl]         = useState('');
  const [prUrl, setPrUrl]                 = useState('');
  const [validationError, setValidationError] = useState('');

  const handleStartReview = async (e: FormEvent) => {
    e.preventDefault();
    setValidationError('');
    dispatch(setError(null));

    if (activeTab === 'paste' && !code.trim()) {
      setValidationError('Please paste some code to review.');
      return;
    }
    if (activeTab === 'github' && !githubUrl.trim()) {
      setValidationError('Please enter a GitHub repository file URL.');
      return;
    }
    if (activeTab === 'pr' && !prUrl.trim()) {
      setValidationError('Please enter a Pull Request URL.');
      return;
    }

    dispatch(setLoading(true));
    dispatch(setCurrentReview(null));

    try {
      const payload: CreateReviewPayload = {
        sourceMode: activeTab,
        language
      };
      if (activeTab === 'paste')  payload.code = code;
      if (activeTab === 'github') payload.githubUrl = githubUrl;
      if (activeTab === 'pr') {
        if (prUrl.includes('gitlab.com')) payload.gitlabUrl = prUrl;
        else payload.prUrl = prUrl;
      }

      const res = await createReviewAPI(payload);
      if (res.success && res.review) {
        dispatch(setCurrentReview(res.review));
      } else {
        dispatch(setError(res.message || 'Failed to generate code review.'));
      }
    } catch (err: any) {
      dispatch(setError(
        err?.response?.data?.message || 'Something went wrong while connecting to the review agents.'
      ));
    } finally {
      dispatch(setLoading(false));
    }
  };

  return <div className="workspace-page">
    {isLoading ? <div className="loading-stage"><AgentLoader /></div> : currentReview ? <><div className="result-heading"><button className="btn btn-secondary" onClick={()=>{dispatch(setCurrentReview(null));dispatch(setError(null));}}>New review</button><span className="eyebrow">REVIEW / {currentReview.language || 'CODE'}</span></div><ReviewResult review={currentReview}/></> : <>
    <div className="page-heading"><div><div className="eyebrow">THE REVIEW WORKSPACE</div><h1>Good code.<br/><span>Great confidence.</span></h1><p>A fresh perspective on every line. Find issues, understand<br className="desktop-break"/> the tradeoffs, and ship code you believe in.</p></div><div className="hero-symbol" aria-hidden="true"><span>‹</span><i/><span>›</span><small>BUILT FOR THE DETAILS</small></div></div>
    <div className="review-workspace"><section className="editor-panel"><div className="panel-topline"><span><Terminal size={16}/> New review</span><span className="small-muted">Start with your source</span></div>
      <form onSubmit={handleStartReview}><div className="source-tabs" role="group" aria-label="Code source">{SOURCE_TABS.map(({id,label,icon:Icon})=><button type="button" key={id} aria-pressed={activeTab===id} className={activeTab===id?'selected':''} onClick={()=>{setActiveTab(id);setValidationError('');dispatch(setError(null));}}><Icon size={15}/>{label}</button>)}</div>
      <div className="editor-toolbar"><label htmlFor="review-language">Language</label><select id="review-language" className="language-select" value={language} onChange={e=>setLanguage(e.target.value)}>{LANGUAGES.map(l=><option key={l.value} value={l.value}>{l.label.replace('🔍 ','')}</option>)}</select></div>
      {activeTab==='paste'?<div className="code-input"><div className="line-gutter" aria-hidden="true">{Array.from({length:Math.max(12,code.split('\n').length)},(_,i)=><span key={i}>{i+1}</span>)}</div><textarea aria-label="Source code" spellCheck={false} onScroll={e=>{const gutter=e.currentTarget.previousElementSibling;if(gutter) gutter.scrollTop=e.currentTarget.scrollTop;}} value={code} onChange={e=>setCode(e.target.value)} placeholder={'// Your next great commit starts here.\n\nfunction greet(name) {\n  return "Hello, " + name;\n}\n\n// Paste your code to get started.'}/></div>:<div className="url-input-area"><label htmlFor="source-url">{activeTab==='github'?'GitHub file URL':'Pull request or merge request URL'}</label><input id="source-url" type="url" className="input" placeholder={activeTab==='github'?'https://github.com/owner/repo/blob/main/index.js':'https://github.com/owner/repo/pull/42'} value={activeTab==='github'?githubUrl:prUrl} onChange={e=>activeTab==='github'?setGithubUrl(e.target.value):setPrUrl(e.target.value)}/><p>{activeTab==='github'?'Use a file from a public GitHub repository.':'Supports GitHub pull requests and GitLab merge requests.'}</p></div>}
      {(validationError||error)&&<div className="error-banner" role="alert"><AlertCircle size={16}/>{validationError||error}</div>}
      <div className="editor-footer"><span className="small-muted">{activeTab==='paste'?code.length.toLocaleString()+' characters':'Review changes in context'}</span><button type="submit" className="btn btn-primary"><Sparkles size={15}/>Run review</button></div></form></section>
      <aside className="analysis-panel"><div className="eyebrow">A DEEPER LOOK</div><h2>One review.<br/> Every perspective.</h2><p>Specialized agents work together to turn feedback into your next move.</p><div className="analysis-list">{[{title:'Security',desc:'Vulnerabilities and unsafe patterns',icon:'◇'},{title:'Bugs & edge cases',desc:'Logic that deserves a second look',icon:'⌘'},{title:'Performance',desc:'Less overhead. More efficiency.',icon:'↗'},{title:'Code quality',desc:'Clearer, more maintainable code',icon:'⌁'}].map(x=><div className="analysis-item" key={x.title}><span className="analysis-icon">{x.icon}</span><div><h3>{x.title}</h3><p>{x.desc}</p></div></div>)}</div><div className="analysis-note"><Code2 size={16}/><span>Actionable feedback.<br/>Suggested fixes included.</span></div></aside></div>
      <footer className="workspace-footer"><span>Crafted for the way you build.</span><span>AI insights · Human judgment</span></footer>
    </>}
  </div>;
};
export default Dashboard;
