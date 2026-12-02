import { Navigate, Outlet } from 'react-router-dom';
import { useAuth, ROLE_HOME } from '../context/AuthContext';

/** Role-based routing guard. */
export default function ProtectedRoute({ roles }) {
  const { role, user } = useAuth();
  if (!role || !user) return <Navigate to="/login" replace />;
  if (!roles.includes(role)) return <Navigate to={ROLE_HOME[role]} replace />;
  return <Outlet />;
}
