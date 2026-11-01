// ─── User & Auth ─────────────────────────────────────────────────────────────

export interface User {
  id: number | string;
  name: string;
  email: string;
  createdAt?: string;
  created_at?: string;
  updatedAt?: string;
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  user?: User;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

// ─── Review & Analysis ───────────────────────────────────────────────────────

export type SourceMode = 'paste' | 'github' | 'pr';

export type IssueSeverity = 'critical' | 'high' | 'medium' | 'low' | 'info' | 'warning' | 'Warning';

export type IssueCategory =
  | 'security'
  | 'bug'
  | 'performance'
  | 'best_practice'
  | 'style'
  | 'other';

export interface CodeIssue {
  type?: IssueCategory;
  title?: string;
  severity?: IssueSeverity;
  line?: number | string;
  description?: string;
  suggestion?: string;
  fix?: string;
  fixedCode?: string;
}

export interface ReviewScore {
  overall: number;
  security?: number;
  performance?: number;
  maintainability?: number;
  reliability?: number;
}

export interface ReviewResult {
  id?: number | string;
  userId?: number | string;
  user_id?: number | string;
  threadId?: string;
  thread_id?: string;
  shareToken?: string;
  share_token?: string;
  language?: string;
  code?: string;
  sourceType?: string;
  source_type?: string;
  securityFeedback?: string;
  security_feedback?: string | any;
  bugFeedback?: string;
  bug_feedback?: string | any;
  performanceFeedback?: string;
  performance_feedback?: string | any;
  bestPracticeFeedback?: string;
  best_practice_feedback?: string | any;
  best_practices_feedback?: string | any;
  severity?: any;
  fixedCode?: string;
  fixed_code?: string;
  prComment?: string;
  pr_comment?: string;
  finalSummary?: string;
  final_summary?: string;
  finalReview?: string;
  final_review?: string;
  score?: number | ReviewScore | null;
  summary?: string;
  executiveSummary?: string;
  issues?: CodeIssue[];
  securityIssues?: CodeIssue[];
  bugIssues?: CodeIssue[];
  performanceIssues?: CodeIssue[];
  bestPracticeIssues?: CodeIssue[];
  isInterrupted?: boolean;
  is_interrupted?: boolean;
  interruptStatus?: 'interrupted' | 'completed' | null;
  requiresApproval?: boolean;
  pendingAction?: string | null;
  pending_action?: string | null;
  actualGitLabUrl?: string;
  actual_gitlab_url?: string;
  createdAt?: string;
  created_at?: string;
}

// ─── API Payloads & Responses ─────────────────────────────────────────────────

export interface CreateReviewPayload {
  sourceMode?: SourceMode;
  code?: string;
  githubUrl?: string;
  prUrl?: string;
  gitlabUrl?: string;
  language?: string;
  threadId?: string;
}

export interface ResumeReviewPayload {
  threadId: string;
  approve?: boolean;
  action?: 'approve' | 'skip';
  reviewId?: number | string;
  actualGitLabUrl?: string;
}

export interface ReviewApiResponse {
  success: boolean;
  message?: string;
  thread_id?: string;
  is_interrupted?: boolean;
  pending_action?: string | null;
  review?: ReviewResult;
}

export interface ReviewsListApiResponse {
  success: boolean;
  message?: string;
  reviews: ReviewResult[];
}

export interface ScoreHistoryEntry {
  id?: string | number;
  date?: string;
  createdAt?: string;
  created_at?: string;
  score?: number | ReviewScore | null;
  language?: string;
  summary?: string;
}

export interface ScoreHistoryApiResponse {
  success: boolean;
  message?: string;
  history: ScoreHistoryEntry[];
}

// ─── Review State (Redux) ────────────────────────────────────────────────────

export interface ReviewState {
  currentReview: ReviewResult | null;
  history: ReviewResult[];
  scoreHistory: ScoreHistoryEntry[];
  isLoading: boolean;
  error: string | null;
  activeTab: string;
}

// ─── API Generic Response ────────────────────────────────────────────────────

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
}
