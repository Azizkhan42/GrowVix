import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { Loader2 } from 'lucide-react';

export default function AdminProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <div className="h-8 w-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
        <p className="mt-4 text-sm text-slate-500">Loading admin panel...</p>
      </div>
    );
  }

  const isAdmin = Boolean(user && user.token && user.role === 'admin');

  if (!isAdmin) return <Navigate to="/login" replace />;
  return children;
}
