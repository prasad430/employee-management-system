import { Routes, Route, Navigate } from 'react-router-dom';

import { useAuth } from './context/AuthContext';
import { ROLES } from './utils/constants';
import ProtectedRoute from './routes/ProtectedRoute';
import Layout from './components/layout/Layout';
import Spinner from './components/Spinner';

import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import ChangePassword from './pages/ChangePassword';
import Dashboard from './pages/Dashboard';
import Organizations from './pages/organizations/Organizations';
import Employees from './pages/employees/Employees';
import EmployeeDetail from './pages/employees/EmployeeDetail';
import Profile from './pages/Profile';
import Unauthorized from './pages/Unauthorized';
import NotFound from './pages/NotFound';

const ADMINS = [ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN];

/** Sends users to the right landing page for their role. */
function RootRedirect() {
  const { loading, isAuthenticated, role } = useAuth();
  if (loading) return <Spinner full label="Loading..." />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={role === ROLES.EMPLOYEE ? '/profile' : '/dashboard'} replace />;
}

/** Public pages redirect authenticated users home. */
function PublicOnly({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <Spinner full />;
  return isAuthenticated ? <Navigate to="/" replace /> : children;
}

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
      <Route path="/forgot-password" element={<PublicOnly><ForgotPassword /></PublicOnly>} />
      <Route path="/reset-password" element={<PublicOnly><ResetPassword /></PublicOnly>} />
      <Route path="/unauthorized" element={<Unauthorized />} />

      {/* Authenticated app shell */}
      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<ProtectedRoute roles={ADMINS}><Dashboard /></ProtectedRoute>} />
        <Route path="/organizations" element={<ProtectedRoute roles={[ROLES.SUPER_ADMIN]}><Organizations /></ProtectedRoute>} />
        <Route path="/employees" element={<ProtectedRoute roles={ADMINS}><Employees /></ProtectedRoute>} />
        <Route path="/employees/:id" element={<ProtectedRoute roles={ADMINS}><EmployeeDetail /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute roles={[ROLES.EMPLOYEE]}><Profile /></ProtectedRoute>} />
        <Route path="/change-password" element={<ChangePassword />} />
      </Route>

      <Route path="/" element={<RootRedirect />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
