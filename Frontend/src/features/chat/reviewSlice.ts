import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { ReviewState, ReviewResult, ScoreHistoryEntry } from '../../types';

const initialState: ReviewState = {
  currentReview: null,
  history: [],
  scoreHistory: [],
  isLoading: false,
  error: null,
  activeTab: 'final',
};

const reviewSlice = createSlice({
  name: 'review',
  initialState,
  reducers: {
    setCurrentReview: (state, action: PayloadAction<ReviewResult | null>) => {
      state.currentReview = action.payload;
    },
    clearReview: (state) => {
      state.currentReview = null;
      state.activeTab = 'final';
      state.error = null;
    },
    setHistory: (state, action: PayloadAction<ReviewResult[]>) => {
      state.history = action.payload;
    },
    setScoreHistory: (state, action: PayloadAction<ScoreHistoryEntry[]>) => {
      state.scoreHistory = action.payload;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    setActiveTab: (state, action: PayloadAction<string>) => {
      state.activeTab = action.payload;
    },
  },
});

export const {
  setCurrentReview,
  clearReview,
  setHistory,
  setScoreHistory,
  setLoading,
  setError,
  setActiveTab,
} = reviewSlice.actions;

export default reviewSlice.reducer;
