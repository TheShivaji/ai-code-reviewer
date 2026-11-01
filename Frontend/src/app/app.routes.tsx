import { createBrowserRouter, Navigate } from "react-router-dom";
import { Login } from "../features/auth/pages/Login.tsx";
import { Register } from "../features/auth/pages/Register.tsx";
import { Dashboard } from "../features/chat/pages/Dashboard.tsx";
import { History } from "../features/chat/pages/History.tsx";
import { SharedReview } from "../features/chat/pages/SharedReview.tsx";
import { ProtectedRoute } from "../features/auth/components/Protected.tsx";
import { PublicRoute } from "../features/auth/components/Public.tsx";
import { AppLayout } from "../components/AppLayout.tsx";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Navigate to="/dashboard" replace />
  },
  {
    path: "/login",
    element: <PublicRoute><Login /></PublicRoute>
  },
  {
    path: "/register",
    element: <PublicRoute><Register /></PublicRoute>
  },
  {
    // Protected routes wrapped with sidebar layout
    element: <ProtectedRoute><AppLayout /></ProtectedRoute>,
    children: [
      {
        path: "/dashboard",
        element: <Dashboard />
      },
      {
        path: "/history",
        element: <History />
      },
    ]
  },
  {
    path: "/shared/:shareToken",
    element: <SharedReview />
  }
]);

export default router;
