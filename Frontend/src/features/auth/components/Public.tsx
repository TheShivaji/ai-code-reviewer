import { useAuth } from '../hook/useAuth.ts';
import { Navigate } from 'react-router-dom';
import React, { ReactNode } from 'react';

export interface PublicRouteProps {
  children: ReactNode;
}

export const PublicRoute: React.FC<PublicRouteProps> = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  return !user ? <>{children}</> : <Navigate to="/dashboard" replace />;
};

export default PublicRoute;
