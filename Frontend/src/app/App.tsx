import React, { useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import { router } from './app.routes.tsx';
import { Toaster } from 'react-hot-toast';
import { useAuth } from '../features/auth/hook/useAuth.ts';

export const App: React.FC = () => {
  const { handleGetCurrentUser } = useAuth();

  useEffect(() => {
    handleGetCurrentUser();
  }, [handleGetCurrentUser]);

  return (
    <div>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#111827',
            color: '#f1f5f9',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '10px',
            fontSize: '0.875rem',
            fontFamily: 'Inter, sans-serif',
            boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
          },
          success: {
            iconTheme: { primary: '#10b981', secondary: '#111827' },
          },
          error: {
            iconTheme: { primary: '#ef4444', secondary: '#111827' },
          },
        }}
      />
      <React.Suspense fallback={<div className="session-loading" role="status">Loading…</div>}>
        <RouterProvider router={router} />
      </React.Suspense>
    </div>
  );
};

export default App;
