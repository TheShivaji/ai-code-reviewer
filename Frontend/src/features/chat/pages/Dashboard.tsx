import React, { useState, FormEvent } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Code2, GitFork, Link2, AlertCircle, Send,
  Terminal, ChevronLeft, Sparkles, Globe, LucideIcon
} from 'lucide-react';
import { AgentLoader } from '../components/AgentLoader.tsx';
import { ReviewResult } from '../components/ReviewResult.tsx';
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

  return (
    <div style={{ minHeight: '100vh', background: 'var(--surface-base)', display: 'flex', flexDirection: 'column' }}>
      <AnimatePresence mode="wait">
        {/* ── Loading ── */}
        {isLoading && (
          <motion.div
            key="loader"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '3rem 1rem' }}
          >
            <AgentLoader />
          </motion.div>
        )}

        {/* ── Review Result ── */}
        {!isLoading && currentReview && (
          <motion.div
            key="result"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35 }}
            style={{ flex: 1, display: 'flex', flexDirection: 'column' }}
          >
            {/* Top bar */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '0.875rem 1.5rem',
              borderBottom: '1px solid var(--border-default)',
              background: 'var(--surface-raised)',
              gap: '1rem',
            }}>
              <button
                onClick={() => { dispatch(setCurrentReview(null)); dispatch(setError(null)); }}
                className="btn btn-ghost btn-sm"
                style={{ gap: '0.375rem' }}
              >
                <ChevronLeft size={14} />
                New Review
              </button>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span className="badge badge-accent" style={{ fontSize: '0.7rem' }}>
                  <Sparkles size={10} />
                  AI Review Complete
                </span>
                {currentReview.language && (
                  <span className="badge badge-info" style={{ textTransform: 'capitalize' }}>
                    {currentReview.language}
                  </span>
                )}
              </div>
            </div>
            <div style={{ flex: 1, overflow: 'auto' }}>
              <ReviewResult review={currentReview} />
            </div>
          </motion.div>
        )}

        {/* ── Input Form ── */}
        {!isLoading && !currentReview && (
          <motion.div
            key="form"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.35 }}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '2.5rem 1.5rem',
              gap: '0',
            }}
          >
            {/* Page Header */}
            <div style={{ textAlign: 'center', marginBottom: '2rem', maxWidth: '520px' }}>
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                padding: '0.3rem 0.875rem',
                borderRadius: '9999px',
                background: 'var(--accent-glow)',
                border: '1px solid var(--border-accent)',
                fontSize: '0.75rem', fontWeight: 600, color: 'var(--accent-400)',
                marginBottom: '1rem',
              }}>
                <Sparkles size={11} />
                Multi-Agent Code Analysis
              </div>
              <h1 style={{
                fontSize: '1.75rem', fontWeight: 800,
                color: 'var(--text-primary)', letterSpacing: '-0.025em',
                lineHeight: 1.2,
              }}>
                Analyze your code with{' '}
                <span className="gradient-text">AI agents</span>
              </h1>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginTop: '0.625rem', lineHeight: 1.6 }}>
                Detect security vulnerabilities, bugs, performance issues, and get AI-powered fixes.
              </p>
            </div>

            {/* Main form card */}
            <div className="glass-card" style={{ width: '100%', maxWidth: '700px' }}>
              {/* Source mode tabs */}
              <div style={{
                display: 'flex',
                background: 'var(--surface-raised)',
                borderBottom: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-lg) var(--radius-lg) 0 0',
                overflow: 'hidden',
              }}>
                {SOURCE_TABS.map(({ id, label, icon: Icon }) => {
                  const active = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => { setActiveTab(id); setValidationError(''); }}
                      style={{
                        flex: 1,
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                        padding: '0.875rem 0.5rem',
                        border: 'none', cursor: 'pointer',
                        fontSize: '0.8125rem', fontWeight: 600,
                        borderBottom: active ? '2px solid var(--accent-500)' : '2px solid transparent',
                        background: active ? 'var(--accent-glow)' : 'transparent',
                        color: active ? 'var(--accent-400)' : 'var(--text-muted)',
                        transition: 'all var(--transition-fast)',
                      }}
                    >
                      <Icon size={14} />
                      {label}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleStartReview} style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {/* Error */}
                <AnimatePresence>
                  {(validationError || error) && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      style={{
                        display: 'flex', alignItems: 'flex-start', gap: '0.625rem',
                        padding: '0.75rem', borderRadius: 'var(--radius-md)',
                        background: 'rgba(239,68,68,0.08)',
                        border: '1px solid rgba(239,68,68,0.2)',
                        color: '#f87171', fontSize: '0.8125rem',
                      }}
                    >
                      <AlertCircle size={14} style={{ flexShrink: 0, marginTop: '1px' }} />
                      <span>{validationError || error}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Language selector */}
                <div className="input-group">
                  <label className="input-label" style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                    <Globe size={12} /> Language
                  </label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="input"
                    style={{ cursor: 'pointer' }}
                  >
                    {LANGUAGES.map(({ value, label }) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </div>

                {/* Tab-specific inputs */}
                <AnimatePresence mode="wait">
                  {activeTab === 'paste' && (
                    <motion.div
                      key="paste"
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -5 }}
                      transition={{ duration: 0.18 }}
                      className="input-group"
                    >
                      <label className="input-label" style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                        <Terminal size={12} /> Source Code
                      </label>
                      <div className="code-block" style={{ border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)' }}>
                        <div style={{
                          display: 'flex', alignItems: 'center', gap: '0.5rem',
                          padding: '0.5rem 0.875rem',
                          borderBottom: '1px solid var(--border-muted)',
                          background: 'var(--surface-raised)',
                        }}>
                          <div style={{ display: 'flex', gap: '0.375rem' }}>
                            {['#ef4444','#f59e0b','#10b981'].map(c => (
                              <div key={c} style={{ width: '8px', height: '8px', borderRadius: '50%', background: c, opacity: 0.7 }} />
                            ))}
                          </div>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginLeft: '0.25rem' }}>
                            code editor
                          </span>
                        </div>
                        <textarea
                          placeholder={`// Paste your source code here...\n// Example:\nfunction greet(name) {\n  console.log('Hello, ' + name)\n}`}
                          value={code}
                          onChange={(e) => setCode(e.target.value)}
                          style={{
                            display: 'block', width: '100%', height: '280px',
                            background: 'transparent',
                            padding: '1rem', border: 'none', outline: 'none',
                            color: 'var(--text-primary)',
                            fontFamily: "'JetBrains Mono', monospace",
                            fontSize: '0.8125rem', lineHeight: 1.7,
                            resize: 'vertical',
                          }}
                        />
                      </div>
                    </motion.div>
                  )}

                  {activeTab === 'github' && (
                    <motion.div
                      key="github"
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -5 }}
                      transition={{ duration: 0.18 }}
                      className="input-group"
                    >
                      <label className="input-label">GitHub File URL</label>
                      <div style={{ position: 'relative' }}>
                        <Link2 size={14} style={{
                          position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)',
                          color: 'var(--text-muted)', pointerEvents: 'none',
                        }} />
                        <input
                          type="url"
                          placeholder="https://github.com/owner/repo/blob/main/src/index.js"
                          value={githubUrl}
                          onChange={(e) => setGithubUrl(e.target.value)}
                          className="input"
                          style={{ paddingLeft: '2.375rem' }}
                        />
                      </div>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                        The file must be in a public repository.
                      </p>
                    </motion.div>
                  )}

                  {activeTab === 'pr' && (
                    <motion.div
                      key="pr"
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -5 }}
                      transition={{ duration: 0.18 }}
                      className="input-group"
                    >
                      <label className="input-label">Pull Request / Merge Request URL</label>
                      <div style={{ position: 'relative' }}>
                        <GitFork size={14} style={{
                          position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)',
                          color: 'var(--text-muted)', pointerEvents: 'none',
                        }} />
                        <input
                          type="url"
                          placeholder="https://github.com/owner/repo/pull/42 or GitLab MR URL"
                          value={prUrl}
                          onChange={(e) => setPrUrl(e.target.value)}
                          className="input"
                          style={{ paddingLeft: '2.375rem' }}
                        />
                      </div>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                        Supports GitHub PRs and GitLab Merge Requests.
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Submit */}
                <motion.button
                  type="submit"
                  className="btn btn-primary btn-lg"
                  whileHover={{ scale: 1.015 }}
                  whileTap={{ scale: 0.985 }}
                  style={{ width: '100%', marginTop: '0.25rem' }}
                >
                  <Send size={15} />
                  Analyze Code
                </motion.button>
              </form>
            </div>

            {/* Feature hints */}
            <div style={{
              display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center',
              marginTop: '1.75rem', maxWidth: '600px',
            }}>
              {[
                { label: 'Security Scan', color: 'var(--severity-critical)' },
                { label: 'Bug Detection', color: 'var(--severity-high)' },
                { label: 'Performance', color: 'var(--severity-medium)' },
                { label: 'Best Practices', color: 'var(--indigo-400)' },
                { label: 'Auto Fix', color: 'var(--success)' },
              ].map(({ label, color }) => (
                <span key={label} style={{
                  display: 'inline-flex', alignItems: 'center', gap: '0.375rem',
                  fontSize: '0.75rem', color: 'var(--text-muted)',
                }}>
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: color, flexShrink: 0 }} />
                  {label}
                </span>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Dashboard;
