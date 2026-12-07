import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { homeFor } from '../lib/roles';
import type { Role } from '../types';

/** Role access for pages: anyone whose role is not listed is sent to the home page of their own role. */
export default function RoleRoute({ roles }: { roles: Role[] }) {
  const { user } = useAuth();
  if (!user) return null;
  if (!roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return <Outlet />;
}
