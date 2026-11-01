import React, { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import 'highlight.js/styles/github-dark.css';
import ReviewTabs from './ReviewTabs.tsx';
import {
  Copy, Check, Share2, CheckCircle2,
  GitPullRequest, AlertTriangle, X,
} from 'lucide-react';
import { resumeReview as resumeReviewAPI } from '../services/api.ts';
import { setCurrentReview } from '../reviewSlice.ts';
import type { RootState, AppDispatch } from '../../../app/app.store.ts';
import type { ReviewResult as ReviewResultType, CodeIssue } from '../../../types';

// ── Helpers ──────────────────────────────────────────────────────────────────

function getSeverityClass(severity?: string): string {
  const s = (severity || '').toLowerCase();
  if (s === 'critical') return 'critical';
  if (s === 'high')     return 'high';
  if (s === 'medium')   return 'medium';
  if (s === 'low')      return 'low';
  return 'info';
}

function parseScore(score: any): number | null {
  if (!score) return null;
  if (typeof score === 'number') return score;
  if (typeof score === 'object' && score.overall != null) return score.overall;
  return null;
}

interface ParsedIssues {
  issues?: CodeIssue[];
  summary?: string;
  score?: number;
}

function parseIssues(rawContent: any): ParsedIssues | null {
  if (!rawContent) return null;
  try {
    if (typeof rawContent === 'string') {
      let s = rawContent.trim();
      if (s.startsWith('```')) {
        s = s.replace(/^```json\s*/i, '').replace(/^```\s*/, '').replace(/```\s*$/, '');
      }
      return JSON.parse(s.trim());
    }
    if (typeof rawContent === 'object') {
      return rawContent;
    }
    return null;
  } catch {
    return null;
  }
}

// ── Sub-components ────────────────────────────────────────────────────────────

function MarkdownContent({ content }: { content?: string }) {
  return (
    <div className="prose">
      <ReactMarkdown rehypePlugins={[rehypeHighlight]}>
        {content || '*No data available for this section.*'}
      </ReactMarkdown>
    </div>
  );
}

function SeverityBadge({ severity }: { severity?: string }) {
  const cls = getSeverityClass(severity);
  return (
    <span className={`badge badge-${cls}`}>
      {severity || 'info'}
    </span>
  );
}

function IssuesPanel({ rawContent }: { rawContent: any }) {
  const parsed = parseIssues(rawContent);

  if (!parsed || !parsed.issues) {
    return <MarkdownContent content={typeof rawContent === 'string' ? rawContent : JSON.stringify(rawContent, null, 2)} />;
  }

  const issues = parsed.issues || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
      {parsed.summary && (
        <div style={{
          padding: '0.875rem 1rem',
          borderRadius: 'var(--radius-md)',
          background: 'var(--surface-muted)',
          border: '1px solid var(--border-default)',
          fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6,
        }}>
          <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '0.375rem' }}>
            Analysis Summary
          </span>
          {parsed.summary}
        </div>
      )}

      {issues.length === 0 ? (
        <div className="empty-state">
          <CheckCircle2 size={36} color="var(--success)" style={{ opacity: 0.6 }} />
          <p className="empty-state-title" style={{ color: 'var(--success)' }}>No issues detected</p>
          <p className="empty-state-desc">This section is clean — great work!</p>
        </div>
      ) : (
        issues.map((issue, i) => {
          const cls = getSeverityClass(issue.severity);
          const fixText = issue.fix || issue.fixedCode;
          return (
            <div key={i} className={`issue-card severity-${cls}`}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '0.5rem' }}>
                <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.4 }}>
                  {issue.title || issue.description?.substring(0, 60) || 'Issue'}
                </h4>
                <SeverityBadge severity={issue.severity} />
              </div>
              {issue.description && (
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: fixText ? '0.75rem' : 0 }}>
                  {issue.description}
                </p>
              )}
              {fixText && (
                <div style={{
                  background: 'var(--surface-raised)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.75rem',
                }}>
                  <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--accent-400)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: '0.375rem' }}>
                    Recommended Fix
                  </span>
                  <pre style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: '0.775rem', color: 'var(--text-primary)',
                    whiteSpace: 'pre-wrap', lineHeight: 1.6,
                    margin: 0,
                  }}>{fixText}</pre>
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}

function ScoreDisplay({ score }: { score: any }) {
  const val = parseScore(score);
  if (val == null) return null;
  const pct = Math.min(100, Math.max(0, (val / 10) * 100));
  const color = val >= 8 ? 'var(--success)' : val >= 5 ? 'var(--warning)' : 'var(--error)';

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
      <div style={{
        width: '2.5rem', height: '2.5rem', borderRadius: '50%',
        background: `conic-gradient(${color} ${pct}%, var(--surface-subtle) 0%)`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        position: 'relative',
      }}>
        <div style={{
          position: 'absolute', inset: '4px', borderRadius: '50%',
          background: 'var(--surface-overlay)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color }}>{val}</span>
        </div>
      </div>
      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>/ 10</span>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export interface ReviewResultProps {
  review?: ReviewResultType | null;
}

export const ReviewResult: React.FC<ReviewResultProps> = ({ review }) => {
  const dispatch: AppDispatch = useDispatch();
  const { currentReview: reduxReview, activeTab } = useSelector((s: RootState) => s.review);
  const currentReview = review || reduxReview;

  const [copied,       setCopied]       = useState(false);
  const [shareMsg,     setShareMsg]     = useState('');
  const [isResuming,   setIsResuming]   = useState(false);
  const [resumeError,  setResumeError]  = useState('');
  const [actionDone,   setActionDone]   = useState('');

  if (!currentReview) return null;

  const tabContent: Record<string, any> = {
    security:    currentReview.security_feedback || currentReview.securityFeedback,
    bugs:        currentReview.bug_feedback || currentReview.bugFeedback,
    performance: currentReview.performance_feedback || currentReview.performanceFeedback,
    practices:   currentReview.best_practice_feedback || currentReview.best_practices_feedback || currentReview.bestPracticeFeedback,
    fixed:       currentReview.fixed_code || currentReview.fixedCode,
    pr:          currentReview.pr_comment || currentReview.prComment,
    final:       currentReview.final_summary || currentReview.final_review || currentReview.finalSummary || currentReview.finalReview,
  };

  const isStructuredTab = ['security', 'bugs', 'performance', 'practices'].includes(activeTab);
  const isInterrupted   = !!(currentReview.is_interrupted || currentReview.isInterrupted);
  const shareToken      = currentReview.share_token || currentReview.shareToken;
  const threadId        = currentReview.thread_id || currentReview.threadId;
  const score           = currentReview.score;

  const handleCopy = (text?: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = () => {
    if (!shareToken) return;
    const url = `${window.location.origin}/shared/${shareToken}`;
    navigator.clipboard.writeText(url).catch(() => {});
    setShareMsg('Link copied!');
    setTimeout(() => setShareMsg(''), 2500);
  };

  const handleResume = async (approve: boolean) => {
    if (!threadId || isResuming) return;
    setIsResuming(true);
    setResumeError('');
    setActionDone('');
    try {
      const res = await resumeReviewAPI({
        threadId,
        approve,
        reviewId: currentReview.id,
        actualGitLabUrl: currentReview.actual_gitlab_url || currentReview.actualGitLabUrl,
      });
      if (res.success && res.review) {
        dispatch(setCurrentReview({
          ...currentReview,
          ...res.review,
          is_interrupted: false,
          pending_action: null,
        }));
        setActionDone(approve ? 'PR comment published!' : 'PR comment skipped.');
        setTimeout(() => setActionDone(''), 4000);
      }
    } catch (err: any) {
      setResumeError(
        err?.response?.data?.message || 'Failed to resume. Please try again.'
      );
      setTimeout(() => setResumeError(''), 5000);
    } finally {
      setIsResuming(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      style={{ display: 'flex', flexDirection: 'column', gap: '0', maxWidth: '900px', margin: '0 auto', width: '100%', padding: '1.5rem' }}
    >
      {/* ── Meta row ── */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap',
        gap: '0.75rem', marginBottom: '1.25rem',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Review Complete
          </span>
          {score != null && <ScoreDisplay score={score} />}
          {threadId && (
            <span style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '0.7rem', color: 'var(--text-muted)',
              background: 'var(--surface-subtle)', border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-sm)', padding: '0.15rem 0.5rem',
            }}>
              {threadId.slice(0, 14)}…
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {shareMsg && <span style={{ fontSize: '0.75rem', color: 'var(--success)', fontWeight: 500 }}>{shareMsg}</span>}
          {actionDone && <span style={{ fontSize: '0.75rem', color: 'var(--success)', fontWeight: 500 }}>{actionDone}</span>}
          {shareToken && (
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={handleShare}
              className="btn btn-ghost btn-sm"
              style={{ gap: '0.375rem' }}
            >
              <Share2 size={13} />
              Share
            </motion.button>
          )}
        </div>
      </div>

      {/* ── HITL Approval Banner ── */}
      <AnimatePresence>
        {isInterrupted && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, height: 0 }}
            style={{
              display: 'flex', flexDirection: 'column', gap: '0.875rem',
              padding: '1.125rem 1.25rem',
              borderRadius: 'var(--radius-lg)',
              background: 'linear-gradient(135deg, rgba(245,158,11,0.07), rgba(124,58,237,0.07))',
              border: '1px solid rgba(245,158,11,0.25)',
              marginBottom: '1.25rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.875rem' }}>
              <div style={{
                padding: '0.5rem', borderRadius: 'var(--radius-md)',
                background: 'rgba(245,158,11,0.15)', flexShrink: 0,
              }}>
                <GitPullRequest size={18} color="#f59e0b" />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.375rem' }}>
                  <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Human Approval Required
                  </span>
                  <span style={{
                    fontSize: '0.7rem', background: 'rgba(245,158,11,0.15)', color: '#fbbf24',
                    borderRadius: '9999px', padding: '0.1rem 0.5rem', fontWeight: 600,
                  }}>
                    Paused · Action Agent
                  </span>
                </div>
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  AI analysis is complete. The action agent has drafted a PR comment ready to post.
                  Approve to publish it, or skip to continue without posting.
                </p>
              </div>
            </div>

            {/* Resume error */}
            {resumeError && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem',
                padding: '0.625rem 0.875rem', borderRadius: 'var(--radius-md)',
                background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)',
                color: '#f87171', fontSize: '0.8rem',
              }}>
                <AlertTriangle size={13} />
                {resumeError}
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button
                disabled={isResuming}
                onClick={() => handleResume(false)}
                className="btn btn-secondary btn-sm"
                style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}
              >
                {isResuming ? <div className="spinner" style={{ width: '0.875rem', height: '0.875rem' }} /> : <X size={13} />}
                Skip PR Comment
              </button>
              <button
                disabled={isResuming}
                onClick={() => handleResume(true)}
                className="btn btn-primary btn-sm"
                style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}
              >
                {isResuming ? <div className="spinner" style={{ width: '0.875rem', height: '0.875rem' }} /> : <CheckCircle2 size={13} />}
                Approve &amp; Publish
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Tabs ── */}
      <div style={{ marginBottom: '0.75rem' }}>
        <ReviewTabs review={currentReview} />
      </div>

      {/* ── Tab Content ── */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.14 }}
          style={{
            background: 'var(--surface-overlay)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-lg)',
            padding: '1.5rem',
            position: 'relative',
            minHeight: '280px',
          }}
        >
          {/* Copy button for code/PR tabs */}
          {(activeTab === 'fixed' || activeTab === 'pr') && tabContent[activeTab] && (
            <motion.button
              whileTap={{ scale: 0.92 }}
              onClick={() => handleCopy(tabContent[activeTab])}
              className="btn btn-ghost btn-sm"
              style={{
                position: 'absolute', top: '1rem', right: '1rem',
                gap: '0.375rem',
                color: copied ? 'var(--success)' : 'var(--text-muted)',
              }}
            >
              {copied ? <Check size={12} /> : <Copy size={12} />}
              {copied ? 'Copied!' : 'Copy'}
            </motion.button>
          )}

          {isStructuredTab ? (
            <IssuesPanel rawContent={tabContent[activeTab]} />
          ) : activeTab === 'fixed' && tabContent.fixed ? (
            <div className="code-block" style={{ border: 'none', borderRadius: 0, background: 'transparent' }}>
              <pre style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: '0.8125rem', lineHeight: 1.7,
                color: 'var(--text-primary)', whiteSpace: 'pre-wrap', margin: 0,
                paddingTop: '2rem',
              }}>
                {tabContent.fixed}
              </pre>
            </div>
          ) : (
            <MarkdownContent content={tabContent[activeTab]} />
          )}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
};

export default ReviewResult;
