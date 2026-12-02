import { BrowserRouter, Navigate, Route, Routes, Link } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { LanguageProvider, useLang } from './context/LanguageContext';
import { ToastProvider } from './context/ToastContext';
import { CareStoreProvider } from './context/CareStore';
import { AuthProvider, useAuth, ROLE_HOME } from './context/AuthContext';
import { AiProvider } from './context/AiContext';
import AppShell from './components/AppShell';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import PatientDashboard from './pages/PatientDashboard';
import DoctorDashboard from './pages/DoctorDashboard';
import AdminStaffManagement from './pages/AdminStaffManagement';
import { spring } from './lib/motion';

function HomeRedirect() {
  const { role, user } = useAuth();
  return <Navigate to={role && user ? ROLE_HOME[role] : '/login'} replace />;
}

function NotFound() {
  const { t } = useLang();
  return (
    <div className="glass mx-auto mt-10 max-w-md rounded-3xl p-8 text-center">
      <p className="text-5xl font-extrabold text-teal-600">404</p>
      <p className="mt-2 text-slate-600">{t('common.notFound')}</p>
      <Link to="/" className="mt-4 inline-block font-semibold text-teal-700 underline underline-offset-4">
        {t('common.goHome')}
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <MotionConfig transition={spring} reducedMotion="user">
        <LanguageProvider>
          <ToastProvider>
            <CareStoreProvider>
              <AuthProvider>
                <AiProvider>
                  <Routes>
                    <Route path="/" element={<HomeRedirect />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route element={<AppShell />}>
                      <Route element={<ProtectedRoute roles={['patient']} />}>
                        <Route path="/patient/dashboard" element={<PatientDashboard />} />
                      </Route>
                      <Route element={<ProtectedRoute roles={['doctor', 'admin']} />}>
                        <Route path="/doctor/dashboard" element={<DoctorDashboard />} />
                      </Route>
                      <Route element={<ProtectedRoute roles={['admin']} />}>
                        <Route path="/admin/staff-management" element={<AdminStaffManagement />} />
                      </Route>
                      <Route path="*" element={<NotFound />} />
                    </Route>
                  </Routes>
                </AiProvider>
              </AuthProvider>
            </CareStoreProvider>
          </ToastProvider>
        </LanguageProvider>
      </MotionConfig>
    </BrowserRouter>
  );
}
