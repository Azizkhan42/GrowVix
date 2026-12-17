import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';

export default function AdminProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) return null;

  const isAdmin = Boolean(user && user.token && user.role === 'admin');

  if (!isAdmin) return <Navigate to="/login" replace />;
  return children;
}
