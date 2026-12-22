import { debugLog } from '@/lib/logger';

import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/providers/AuthProvider';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { toast } from '@/components/ui/sonner';
import { AlertCircle, Loader2 } from 'lucide-react';
import EmailAuthForm from '@/components/auth/EmailAuthForm';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { clearAuthNotice, peekAuthNotice, setAuthNotice, type AuthNotice } from '@/providers/auth/authService';
import { resolvePostLoginPath } from '@/features/auth/lib/post-login';

const NOTICE_TEXT: Record<AuthNotice, { title: string; body: string }> = {
  expired: { title: 'Your session has expired', body: 'Please sign in again to continue.' },
  rejected: { title: 'Access denied', body: 'Your access request was not approved. Please contact an administrator.' },
};

const Login = () => {
  const { user, isLoading, session, checkApprovalStatus, signOut } = useAuth();
  const [isSignUp, setIsSignUp] = useState(false);
  const [forceAccountSwitch, setForceAccountSwitch] = useState(false);
  const [switchingAccount, setSwitchingAccount] = useState(false);
  const [showSignedInCard, setShowSignedInCard] = useState(false);
  const [notice, setNotice] = useState<AuthNotice | null>(() => peekAuthNotice());
  const navigate = useNavigate();
  const location = useLocation();
  // The user id whose redirect has already been started, so a re-render can never start it twice (no redirect loops).
  const handledUserRef = useRef<string | null>(null);

  // The notice is one-shot: it stays visible on this page but is not shown again after a reload.
  useEffect(() => { clearAuthNotice(); }, []);

  // After "Use a different account", the next successful sign-in must redirect like any other.
  useEffect(() => {
    if (forceAccountSwitch && user) setForceAccountSwitch(false);
  }, [forceAccountSwitch, user]);

  const requestedFrom = location.state?.from;
  const authenticated = Boolean(user && session?.access_token);
  const destination = user ? resolvePostLoginPath(user, requestedFrom) : '/dashboard';

  // A signed-in user (fresh login, signup of an approved account, or an existing session) is sent on straight away.
  useEffect(() => {
    if (isLoading || !user || !session?.access_token || forceAccountSwitch) return;
    if (handledUserRef.current === user.id) return;
    handledUserRef.current = user.id;

    const status = user.status;
    debugLog('Login page: signed-in user with status', status);

    if (status === 'approved') {
      navigate(destination, { replace: true });
      return;
    }
    if (status === 'pending') {
      navigate('/pending', { replace: true });
      return;
    }
    if (status === 'rejected') {
      void signOut().then(() => {
        setAuthNotice('rejected');
        setNotice('rejected');
      });
      return;
    }

    // Status not known yet: ask the server once, then continue; otherwise let the user choose.
    void checkApprovalStatus().then((resolved) => {
      if (resolved === 'approved') navigate(destination, { replace: true });
      else if (resolved === 'pending') navigate('/pending', { replace: true });
      else if (resolved === 'rejected') {
        void signOut().then(() => { setAuthNotice('rejected'); setNotice('rejected'); });
      } else {
        toast.error('Unable to check your access status', { description: 'Please try again.' });
        setShowSignedInCard(true);
      }
    }).catch(() => setShowSignedInCard(true));
  }, [user, session, isLoading, forceAccountSwitch, destination, navigate, checkApprovalStatus, signOut]);

  const toggleAuthMode = () => {
    setNotice(null);
    setIsSignUp((value) => !value);
  };

  // Only show loading state while checking authentication
  const redirecting = authenticated && !forceAccountSwitch && !showSignedInCard;
  if (isLoading || redirecting) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
          <p className="text-muted-foreground">
            {redirecting ? "Preparing your dashboard..." : "Checking authentication..."}
          </p>
        </div>
      </div>
    );
  }

  // Already authenticated: allow continue OR switch account (needed for admin login).
  if (user && session?.access_token && !forceAccountSwitch) {
    const continueTo = destination;
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl text-center">Already signed in</CardTitle>
            <CardDescription className="text-center">
              You are signed in as{' '}
              <span className="font-medium text-foreground">{user.email || 'your account'}</span>
              {user.role ? ` (${user.role})` : ''}.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button
              className="w-full"
              onClick={() => navigate(continueTo, { replace: true })}
            >
              Continue
            </Button>
            <Button
              variant="outline"
              className="w-full"
              disabled={switchingAccount}
              onClick={async () => {
                setSwitchingAccount(true);
                try {
                  await signOut();
                  handledUserRef.current = null;
                  setForceAccountSwitch(true);
                } finally {
                  setSwitchingAccount(false);
                }
              }}
            >
              {switchingAccount ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing out...
                </>
              ) : (
                'Use a different account'
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader>
          <CardTitle className="text-2xl text-center">
            {isSignUp ? 'Create Account' : 'Welcome Back'}
          </CardTitle>
          <CardDescription className="text-center">
            {isSignUp
              ? 'Sign up to create and manage your surveys'
              : forceAccountSwitch
                ? 'Sign in with the account you want to use'
                : 'Sign in to create and manage your surveys'
            }
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {(notice || location.state?.reason === 'auth-required') && !isSignUp && (
            <div
              role="status"
              data-testid="auth-notice"
              className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-medium">{notice ? NOTICE_TEXT[notice].title : 'Please sign in to continue'}</p>
                {notice && <p>{NOTICE_TEXT[notice].body}</p>}
              </div>
            </div>
          )}
          <EmailAuthForm onToggleMode={toggleAuthMode} isSignUp={isSignUp} />

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <Separator />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">Or</span>
            </div>
          </div>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="w-full">
                  <Button variant="outline" className="w-full" disabled>
                    Continue with Google
                  </Button>
                </div>
              </TooltipTrigger>
              <TooltipContent>On the roadmap</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </CardContent>
        <CardFooter className="text-center text-sm text-gray-500 justify-center">
          By signing in, you agree to our Terms of Service and Privacy Policy
        </CardFooter>
      </Card>
    </div>
  );
};

export default Login;
