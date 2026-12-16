import { Navigate } from 'react-router-dom';

export default function AdminProtectedRoute({ children }) {
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  const isAdmin = Boolean(user && user.token && user.role === 'admin');

  if (!isAdmin) return <Navigate to="/login" replace />;
  return children;
}
