import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle, Code2,
} from 'lucide-react';
import { getReviews as getReviewsAPI, getScoreHistory as getScoreHistoryAPI } from '../services/api.ts';
import { setHistory, setScoreHistory, setCurrentReview, setLoading, setError } from '../reviewSlice.ts';
import type { RootState, AppDispatch } from '../../../app/app.store.ts';
import type { ReviewResult } from '../../../types';

function getScore(item: any): number | null {
  const s = item?.score;
  if (s == null) return null;
  if (typeof s === 'number') return s;
  if (typeof s === 'object' && s.overall != null) return s.overall;
  return null;
}

function ScorePill({ score }: { score: number | null }) {
  if (score == null) return null;
  const color =
    score >= 8 ? { bg: 'rgba(16,185,129,0.12)', text: '#34d399', border: 'rgba(16,185,129,0.2)' } :
    score >= 6 ? { bg: 'rgba(245,158,11,0.12)', text: '#fbbf24', border: 'rgba(245,158,11,0.2)' } :
                 { bg: 'rgba(239,68,68,0.12)',  text: '#f87171', border: 'rgba(239,68,68,0.2)'  };
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '0.2rem',
      padding: '0.2rem 0.625rem',
      borderRadius: '9999px',
      background: color.bg, color: color.text,
      border: `1px solid ${color.border}`,
      fontSize: '0.75rem', fontWeight: 700,
    }}>
      {score}<span style={{ fontWeight: 400, opacity: 0.7 }}>/10</span>
    </span>
  );
}

export const History: React.FC = () => {
  const dispatch: AppDispatch  = useDispatch();
  const navigate  = useNavigate();
  const { history, scoreHistory, isLoading, error } = useSelector((s: RootState) => s.review);
  const [activeFilter, setActiveFilter] = useState('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const load = async () => {
      dispatch(setLoading(true));
      dispatch(setError(null));
      try {
        const [reviewsRes, scoreRes] = await Promise.all([
          getReviewsAPI(),
          getScoreHistoryAPI(),
        ]);
        if (reviewsRes.success && reviewsRes.reviews) dispatch(setHistory(reviewsRes.reviews));
        if (scoreRes.success && scoreRes.history)     dispatch(setScoreHistory(scoreRes.history));
      } catch {
        dispatch(setError('Failed to fetch history.'));
      } finally {
        dispatch(setLoading(false));
      }
    };
    load();
  }, [dispatch]);

  const handleViewReview = (review: ReviewResult) => {
    dispatch(setCurrentReview(review));
    navigate('/dashboard');
  };

  const languages: string[] = ['all', ...Array.from(new Set(history.map((r) => r.language).filter(Boolean) as string[]))];
  const filteredItems = activeFilter === 'all'
    ? history
    : history.filter((r) => r.language === activeFilter);

  // Score trend for mini chart (last 10 reviews)
  const trendData = [...scoreHistory]
    .slice(-10)
    .map((s) => getScore(s))
    .filter((v): v is number => v != null);

  const visibleItems = filteredItems.filter(item => [item.language, item.code, item.final_summary, item.finalSummary].filter(Boolean).join(' ').toLowerCase().includes(search.toLowerCase()));
  return <div className="workspace-page history-page">
    <div className="page-heading compact"><div><div className="eyebrow">YOUR REVIEW LIBRARY</div><h1>A better codebase.<br/><span>One review at a time.</span></h1><p>Every insight, every improvement. Pick up where you left off.</p></div><button className="btn btn-primary" onClick={()=>{dispatch(setCurrentReview(null));navigate('/dashboard');}}><Code2 size={16}/>New review</button></div>
    <div className="stats-grid"><div><span>Total reviews</span><strong>{isLoading?'—':history.length}<small>reviews</small></strong><p>Your growing body of work</p></div><div><span>Average score</span><strong>{trendData.length?(trendData.reduce((a,b)=>a+b,0)/trendData.length).toFixed(1):'—'}<small>/ 10</small></strong><p>Across recent scored reviews</p></div><div><span>Languages explored</span><strong>{isLoading?'—':languages.length-1}<small>languages</small></strong><p>A perspective for every stack</p></div></div>
    <section className="history-library"><div className="library-toolbar"><h2>All reviews <span className="count-label">{history.length}</span></h2><input className="input search-input" aria-label="Search reviews" placeholder="Search code or language…" value={search} onChange={e=>setSearch(e.target.value)}/><select className="language-select" aria-label="Filter by language" value={activeFilter} onChange={e=>setActiveFilter(e.target.value)}>{languages.map(l=><option key={l} value={l}>{l==='all'?'All languages':l}</option>)}</select></div>
    {isLoading?<div className="empty-state" role="status"><div className="spinner"/>Loading your reviews…</div>:error?<div className="error-banner" role="alert"><AlertCircle size={16}/>{error}</div>:visibleItems.length===0?<div className="library-empty"><div className="empty-art" aria-hidden="true"><div/><div/><div><Code2 size={28}/><span/><span/></div></div><span className="eyebrow">{history.length?'NO MATCHES':'A CLEAN SLATE'}</span><h2>{history.length?'No reviews found.':'Your next improvement starts here.'}</h2><p>{history.length?'Try another search or language filter.':'Run your first review to turn a few lines of code into meaningful insights.'}</p>{history.length?<button className="btn btn-secondary" onClick={()=>{setSearch('');setActiveFilter('all');}}>Clear filters</button>:<button className="btn btn-primary" onClick={()=>{dispatch(setCurrentReview(null));navigate('/dashboard');}}>Create your first review</button>}</div>:<div className="review-list">{visibleItems.map((item,i)=>{const date=item.createdAt||item.created_at;const summary=item.final_summary||item.final_review||item.finalSummary||item.executiveSummary||'Open this review to explore the findings and suggested fixes.';return <button className="review-row" key={item.id||i} onClick={()=>handleViewReview(item)}><span className="review-file-icon"><Code2 size={20}/></span><span className="review-row-content"><strong>{item.language || 'Code'} review <span>#{item.id || i+1}</span></strong><span>{summary.replace(/[#*`]/g,'').slice(0,155)}</span></span><span className="review-date">{date?new Date(date).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'—'}</span><ScorePill score={getScore(item)}/></button>})}</div>}
    </section><footer className="workspace-footer"><span>Small improvements. Lasting impact.</span><span>AI insights · Human judgment</span></footer>
  </div>;
};
export default History;
