import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setActiveTab } from '../reviewSlice.ts';
import { Shield, Bug, Zap, Sparkles, Code2, MessageSquare, FileText, LucideIcon } from 'lucide-react';
import type { RootState, AppDispatch } from '../../../app/app.store.ts';
import type { ReviewResult } from '../../../types';

interface TabItem {
  id: string;
  icon: LucideIcon;
  label: string;
}

const TABS: TabItem[] = [
  { id: 'final',      icon: FileText,     label: 'Summary'      },
  { id: 'security',   icon: Shield,       label: 'Security'     },
  { id: 'bugs',       icon: Bug,          label: 'Bugs'         },
  { id: 'performance',icon: Zap,          label: 'Performance'  },
  { id: 'practices',  icon: Sparkles,     label: 'Best Practices' },
  { id: 'fixed',      icon: Code2,        label: 'Fixed Code'   },
  { id: 'pr',         icon: MessageSquare,label: 'PR Comment'   },
];

export interface ReviewTabsProps {
  review?: ReviewResult | null;
}

export const ReviewTabs: React.FC<ReviewTabsProps> = ({ review }) => {
  const dispatch: AppDispatch = useDispatch();
  const { activeTab } = useSelector((s: RootState) => s.review);

  // Determine which tabs have content
  const tabContent: Record<string, any> = {
    final:       review?.final_summary || review?.final_review || review?.finalSummary || review?.finalReview,
    security:    review?.security_feedback || review?.securityFeedback,
    bugs:        review?.bug_feedback || review?.bugFeedback,
    performance: review?.performance_feedback || review?.performanceFeedback,
    practices:   review?.best_practice_feedback || review?.best_practices_feedback || review?.bestPracticeFeedback,
    fixed:       review?.fixed_code || review?.fixedCode,
    pr:          review?.pr_comment || review?.prComment,
  };

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '0.25rem',
      overflowX: 'auto', paddingBottom: '0.25rem',
    }}>
      {TABS.map(({ id, icon: Icon, label }) => {
        const active   = activeTab === id;
        const hasData  = !!tabContent[id];
        return (
          <button
            key={id}
            onClick={() => dispatch(setActiveTab(id))}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.375rem',
              padding: '0.45rem 0.875rem',
              borderRadius: 'var(--radius-md)',
              border: active
                ? '1px solid var(--border-accent)'
                : '1px solid transparent',
              background: active ? 'var(--accent-glow)' : 'transparent',
              color: active
                ? 'var(--accent-400)'
                : hasData ? 'var(--text-secondary)' : 'var(--text-muted)',
              fontSize: '0.8rem', fontWeight: active ? 600 : 500,
              cursor: 'pointer', whiteSpace: 'nowrap',
              transition: 'all var(--transition-fast)',
              opacity: hasData ? 1 : 0.5,
            }}
            title={!hasData ? 'No data for this section' : label}
          >
            <Icon size={13} />
            {label}
            {!hasData && (
              <span style={{
                width: '5px', height: '5px', borderRadius: '50%',
                background: 'var(--text-muted)', flexShrink: 0,
              }} />
            )}
          </button>
        );
      })}
    </div>
  );
};

export default ReviewTabs;
