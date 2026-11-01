import { useAuth } from '../hook/useAuth.ts';
import { Navigate, Outlet } from 'react-router-dom';
import React, { ReactNode } from 'react';

export interface ProtectedRouteProps {
  children?: ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'var(--surface-base)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.5rem',
      }}>
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  return children ? <>{children}</> : <Outlet />;
};

export default ProtectedRoute;
