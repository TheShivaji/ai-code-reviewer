import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  History as HistoryIcon, ArrowRight, Calendar,
  AlertCircle, Code2, TrendingUp, Filter,
} from 'lucide-react';
import { getReviews as getReviewsAPI, getScoreHistory as getScoreHistoryAPI } from '../services/api.ts';
import { setHistory, setScoreHistory, setCurrentReview, setLoading, setError } from '../reviewSlice.ts';
import type { RootState, AppDispatch } from '../../../app/app.store.ts';
import type { ReviewResult } from '../../../types';

function getScore(item: any): number | null {
  const s = item?.score;
  if (!s) return null;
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

  return (
    <div style={{ minHeight: '100vh', background: 'var(--surface-base)', padding: '2rem 1.5rem' }}>
      <div style={{ maxWidth: '860px', margin: '0 auto', width: '100%' }}>
        {/* Page header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
          <div>
            <h1 style={{
              fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)',
              letterSpacing: '-0.025em', display: 'flex', alignItems: 'center', gap: '0.625rem',
            }}>
              <HistoryIcon size={22} color="var(--accent-400)" />
              Review History
            </h1>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '0.375rem' }}>
              Browse and re-inspect your past AI code reviews
            </p>
          </div>

          {/* Score trend pill */}
          {trendData.length >= 2 && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              padding: '0.5rem 0.875rem',
              background: 'var(--surface-overlay)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-md)',
            }}>
              <TrendingUp size={14} color="var(--accent-400)" />
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Avg score:{' '}
                <strong style={{ color: 'var(--text-primary)' }}>
                  {(trendData.reduce((a, b) => a + b, 0) / trendData.length).toFixed(1)}
                </strong>
              </span>
            </div>
          )}
        </div>

        {/* Loading */}
        {isLoading && (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.625rem', padding: '4rem 0', color: 'var(--text-muted)' }}>
            <div className="spinner" />
            <span style={{ fontSize: '0.875rem' }}>Loading history…</span>
          </div>
        )}

        {/* Error */}
        {!isLoading && error && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: '0.625rem',
            padding: '1rem', borderRadius: 'var(--radius-md)',
            background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)',
            color: '#f87171', fontSize: '0.875rem',
          }}>
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        {/* Content */}
        {!isLoading && !error && (
          <>
            {/* Language filter */}
            {history.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
                <Filter size={13} color="var(--text-muted)" />
                {languages.map((lang) => (
                  <button
                    key={lang}
                    onClick={() => setActiveFilter(lang)}
                    style={{
                      padding: '0.3rem 0.75rem',
                      borderRadius: '9999px',
                      border: activeFilter === lang ? '1px solid var(--border-accent)' : '1px solid var(--border-default)',
                      background: activeFilter === lang ? 'var(--accent-glow)' : 'var(--surface-overlay)',
                      color: activeFilter === lang ? 'var(--accent-400)' : 'var(--text-muted)',
                      fontSize: '0.775rem', fontWeight: 600,
                      cursor: 'pointer', transition: 'all var(--transition-fast)',
                      textTransform: lang === 'all' ? 'none' : 'capitalize',
                    }}
                  >
                    {lang === 'all' ? 'All' : lang}
                  </button>
                ))}
                {activeFilter !== 'all' && (
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {filteredItems.length} result{filteredItems.length !== 1 ? 's' : ''}
                  </span>
                )}
              </div>
            )}

            {/* Empty state */}
            {filteredItems.length === 0 && (
              <div className="empty-state">
                <Code2 size={40} style={{ opacity: 0.25 }} />
                <p className="empty-state-title">No reviews yet</p>
                <p className="empty-state-desc">
                  {activeFilter === 'all'
                    ? 'Run your first code review from the Analyze page.'
                    : `No reviews for ${activeFilter}.`}
                </p>
                <button
                  onClick={() => navigate('/dashboard')}
                  className="btn btn-primary"
                  style={{ marginTop: '0.5rem' }}
                >
                  <ArrowRight size={15} />
                  Analyze Code
                </button>
              </div>
            )}

            {/* Review cards */}
            <AnimatePresence>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {filteredItems.map((item, i) => {
                  const score   = getScore(item);
                  const dateStr = item.createdAt || item.created_at;
                  const date    = dateStr ? new Date(dateStr).toLocaleDateString('en-US', {
                    month: 'short', day: 'numeric', year: 'numeric',
                  }) : null;
                  const summary = item.final_summary || item.final_review || item.finalSummary || item.executiveSummary || '';

                  return (
                    <motion.div
                      key={item.id || i}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: i * 0.04 }}
                      className="glass-card"
                      style={{ padding: '1.125rem 1.25rem', cursor: 'pointer' }}
                      onClick={() => handleViewReview(item)}
                      whileHover={{ borderColor: 'var(--border-strong)' }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem' }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', flexWrap: 'wrap', marginBottom: '0.375rem' }}>
                            {item.language && (
                              <span style={{
                                fontSize: '0.725rem', fontWeight: 600,
                                color: 'var(--accent-400)',
                                background: 'var(--accent-glow)',
                                border: '1px solid var(--border-accent)',
                                borderRadius: '9999px', padding: '0.1rem 0.5rem',
                                textTransform: 'capitalize',
                              }}>
                                {item.language}
                              </span>
                            )}
                            {date && (
                              <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                <Calendar size={11} />
                                {date}
                              </span>
                            )}
                          </div>
                          {summary && (
                            <p style={{
                              fontSize: '0.8125rem', color: 'var(--text-secondary)',
                              lineHeight: 1.5, overflow: 'hidden',
                              display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                            }}>
                              {summary.replace(/#+\s/g, '').substring(0, 180)}
                            </p>
                          )}
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexShrink: 0 }}>
                          <ScorePill score={score} />
                          <ArrowRight size={14} color="var(--text-muted)" />
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </AnimatePresence>
          </>
        )}
      </div>
    </div>
  );
};

export default History;
