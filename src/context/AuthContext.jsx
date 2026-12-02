import { createContext, useCallback, useContext, useMemo } from 'react';
import { usePersistentState } from '../lib/usePersistentState';
import { KEYS } from '../lib/storage';
import { mockAdmin } from '../schemas/mockEntities';
import { useCare } from './CareStore';

const AuthContext = createContext(null);

export const ROLE_HOME = {
  patient: '/patient/dashboard',
  doctor: '/doctor/dashboard',
  admin: '/admin/staff-management',
};

export function AuthProvider({ children }) {
  const [session, setSession] = usePersistentState(KEYS.session, null);
  const { patients, getDoctor } = useCare();

  const login = useCallback((role, userId) => setSession({ role, userId, at: Date.now() }), [setSession]);
  const logout = useCallback(() => setSession(null), [setSession]);

  const user = useMemo(() => {
    if (!session) return null;
    if (session.role === 'patient') return patients[session.userId] || null;
    if (session.role === 'doctor') return getDoctor(session.userId);
    if (session.role === 'admin') return mockAdmin;
    return null;
  }, [session, patients, getDoctor]);

  const value = useMemo(() => ({ session, role: session?.role || null, user, login, logout }), [session, user, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
