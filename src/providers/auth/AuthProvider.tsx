
import React, { createContext, useContext, useEffect, useRef } from 'react';
import { SESSION_EXPIRED_EVENT } from '@/lib/api';
import { useAuthState } from './useAuthState';
import { AuthContextType, ApprovalStatus, Session, User } from './types';
import { 
  checkApprovalStatus, 
  refreshSession, 
  signInWithGoogle, 
  signInWithEmail,
  verifyTwoFactorLogin,
  signUpWithEmail,
  resetPassword,
  signOut as authSignOut,
  setAuthNotice,
} from './authService';

// Create the auth context with default values
const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  isLoading: true,
  approvalStatus: 'unknown',
  signInWithGoogle: async () => {},
  signInWithEmail: async () => {},
  verifyTwoFactorLogin: async () => {},
  signUpWithEmail: async () => {},
  resetPassword: async () => {},
  signOut: async () => {},
  refreshSession: async () => false,
  checkApprovalStatus: async () => 'unknown',
});

// Hook for using the auth context
export const useAuth = () => useContext(AuthContext);

// Auth provider component
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    user,
    setUser,
    session,
    setSession,
    isLoading,
    approvalStatus,
    setApprovalStatus,
    statusCacheRef,
    checkingStatusRef
  } = useAuthState();

  const syncAuthStateFromStorage = () => {
    const token = localStorage.getItem('sb_auth_token');
    const userJson = localStorage.getItem('sb_user');

    if (!token || !userJson) {
      setUser(null);
      setSession(null);
      setApprovalStatus('unknown');
      return null;
    }

    try {
      const nextUser = JSON.parse(userJson) as User;
      const nextSession: Session = {
        access_token: token,
        token_type: 'bearer',
        user: nextUser,
      };
      setUser(nextUser);
      setSession(nextSession);
      setApprovalStatus((nextUser.status as ApprovalStatus) || 'unknown');
      return { user: nextUser, session: nextSession };
    } catch (error) {
      console.error('Failed to sync auth state from storage:', error);
      localStorage.removeItem('sb_auth_token');
      localStorage.removeItem('sb_user');
      setUser(null);
      setSession(null);
      setApprovalStatus('unknown');
      return null;
    }
  };

  // Wrapper for checking approval status
  const handleCheckApprovalStatus = async (): Promise<ApprovalStatus> => {
    const status = await checkApprovalStatus(
      user?.id, 
      statusCacheRef, 
      checkingStatusRef, 
      setApprovalStatus
    );
    syncAuthStateFromStorage();
    return status;
  };

  // Wrapper for refresh session
  const handleRefreshSession = async (): Promise<boolean> => {
    const result = await refreshSession();
    syncAuthStateFromStorage();
    return result;
  };

  const handleSignInWithEmail = async (email: string, password: string) => {
    const result = await signInWithEmail(email, password);
    if (!('requiresTwoFactor' in result && result.requiresTwoFactor)) {
      syncAuthStateFromStorage();
    }
    return result;
  };

  const handleVerifyTwoFactorLogin = async (challengeToken: string, code: string) => {
    const result = await verifyTwoFactorLogin(challengeToken, code);
    syncAuthStateFromStorage();
    return result;
  };

  const handleSignUpWithEmail = async (email: string, password: string, fullName?: string) => {
    const result = await signUpWithEmail(email, password, fullName);
    syncAuthStateFromStorage();
    return result;
  };

  // Wrapper for sign out. A second call while one is running (double click, two menus) shares the first.
  const signOutInFlightRef = useRef<Promise<void> | null>(null);
  const handleSignOut = (): Promise<void> => {
    if (signOutInFlightRef.current) return signOutInFlightRef.current;
    const run = (async () => {
      try {
        await authSignOut();
        statusCacheRef.current = { status: 'unknown', timestamp: 0, attemptCount: 0 };
        setUser(null);
        setSession(null);
        setApprovalStatus('unknown');
      } finally {
        signOutInFlightRef.current = null;
      }
    })();
    signOutInFlightRef.current = run;
    return run;
  };

  // The API said the stored token is expired/invalid: end the session once, with an accurate notice on the login page.
  const syncRef = useRef(syncAuthStateFromStorage);
  syncRef.current = syncAuthStateFromStorage;
  useEffect(() => {
    const onExpired = () => {
      if (!localStorage.getItem('sb_auth_token')) return; // already signed out
      void authSignOut().then(() => {
        setAuthNotice('expired');
        syncRef.current();
      });
    };
    // Another tab signed in, signed out or refreshed the profile: follow it.
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === 'sb_auth_token' || event.key === 'sb_user') {
        syncRef.current();
      }
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const contextValue: AuthContextType = {
    user,
    session,
    isLoading,
    approvalStatus,
    signInWithGoogle,
    signInWithEmail: handleSignInWithEmail,
    verifyTwoFactorLogin: handleVerifyTwoFactorLogin,
    signUpWithEmail: handleSignUpWithEmail,
    resetPassword,
    signOut: handleSignOut,
    refreshSession: handleRefreshSession,
    checkApprovalStatus: handleCheckApprovalStatus,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};
