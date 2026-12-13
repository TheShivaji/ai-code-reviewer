import { useAuth } from '../hook/useAuth.ts';
import { Navigate } from 'react-router-dom';
import React, { ReactNode } from 'react';

export interface PublicRouteProps {
  children: ReactNode;
}

export const PublicRoute: React.FC<PublicRouteProps> = ({ children }) => {
  const { user, loading } = useAuth();
  const [checkingSession, setCheckingSession] = React.useState(loading);
  React.useEffect(() => {
    if (!loading) setCheckingSession(false);
  }, [loading]);
  if (checkingSession && !user) return <div className="session-loading" role="status">Checking your session…</div>;
  return !user ? <>{children}</> : <Navigate to="/dashboard" replace />;
};

export default PublicRoute;
