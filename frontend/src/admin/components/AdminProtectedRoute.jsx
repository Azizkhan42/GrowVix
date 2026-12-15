import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';

export default function AdminProtectedRoute({ children }) {
  const [checked, setChecked] = useState(false);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || 'null');
    if (user && user.token && user.role === 'admin') {
      setAuthorized(true);
    } else {
      setAuthorized(false);
    }
    setChecked(true);
  }, []);

  if (!checked) return null;
  if (!authorized) return <Navigate to="/login" replace />;
  return children;
}
