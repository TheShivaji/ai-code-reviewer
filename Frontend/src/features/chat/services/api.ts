import { api } from '../../auth/service/auth.api.ts';
import type {
  CreateReviewPayload,
  ResumeReviewPayload,
  ReviewApiResponse,
  ReviewsListApiResponse,
  ScoreHistoryApiResponse,
} from '../../../types';

export const createReview = async (
  payload: CreateReviewPayload
): Promise<ReviewApiResponse> => {
  const { data } = await api.post<ReviewApiResponse>('/review/create', payload);
  return data;
};

export const resumeReview = async (
  payload: ResumeReviewPayload
): Promise<ReviewApiResponse> => {
  const { data } = await api.post<ReviewApiResponse>('/review/resume', payload);
  return data;
};

export const getReviews = async (): Promise<ReviewsListApiResponse> => {
  const { data } = await api.get<ReviewsListApiResponse>('/review/reviews');
  return data;
};

export const getScoreHistory = async (): Promise<ScoreHistoryApiResponse> => {
  const { data } = await api.get<ScoreHistoryApiResponse>('/review/score-history');
  return data;
};

export const getSharedReview = async (shareToken: string): Promise<ReviewApiResponse> => {
  const { data } = await api.get<ReviewApiResponse>(`/review/shared/${shareToken}`);
  return data;
};
