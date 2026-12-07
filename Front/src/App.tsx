import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { PreferencesProvider } from './context/PreferencesContext';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import RoleRoute from './components/RoleRoute';
import AppLayout from './components/AppLayout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Equipment from './pages/Equipment';
import Reservations from './pages/Reservations';
import Settings from './pages/Settings';
import Monitoring from './pages/Monitoring';
import AdminOverview from './pages/admin/AdminOverview';
import Infrastructure from './pages/admin/Infrastructure';
import AllReservations from './pages/admin/AllReservations';
import Users from './pages/admin/Users';
import Catalog from './pages/admin/Catalog';
import NotFound from './pages/NotFound';

/**
 * Role access for pages (the server enforces the same rules on the API):
 *   STUDENT                 dashboard, equipment, reservations
 *   IT_AGENT, TECH_ADMIN    monitoring
 *   TECH_ADMIN              everything under /admin
 *   everyone                settings
 */
export default function App() {
  return (
    <PreferencesProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route element={<RoleRoute roles={['STUDENT']} />}>
                  <Route index element={<Dashboard />} />
                  <Route path="equipment" element={<Equipment />} />
                  <Route path="reservations" element={<Reservations />} />
                </Route>

                <Route element={<RoleRoute roles={['IT_AGENT', 'TECH_ADMIN']} />}>
                  <Route path="monitoring" element={<Monitoring />} />
                </Route>

                <Route element={<RoleRoute roles={['TECH_ADMIN']} />}>
                  <Route path="admin" element={<AdminOverview />} />
                  <Route path="admin/infrastructure" element={<Infrastructure />} />
                  <Route path="admin/reservations" element={<AllReservations />} />
                  <Route path="admin/users" element={<Users />} />
                  <Route path="admin/catalog" element={<Catalog />} />
                </Route>

                <Route path="settings" element={<Settings />} />
              </Route>
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </PreferencesProvider>
  );
}
