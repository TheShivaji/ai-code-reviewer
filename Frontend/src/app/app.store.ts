import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/states/auth.slice.ts';
import reviewReducer from '../features/chat/reviewSlice.ts';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    review: reviewReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
