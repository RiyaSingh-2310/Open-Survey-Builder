
import React, { useRef, useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { AlertCircle, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import { toast } from '@/components/ui/sonner';
import { describeAuthError, type AuthErrorKind } from '@/providers/auth/authErrors';
import { useAuth } from '@/providers/AuthProvider';
import {
  getCapabilityReason,
  isCapabilityEnabled,
  useCapabilities,
} from '@/hooks/useCapabilities';

interface EmailAuthFormProps {
  onToggleMode: () => void;
  isSignUp: boolean;
}

const EmailAuthForm: React.FC<EmailAuthFormProps> = ({ onToggleMode, isSignUp }) => {
  const { signInWithEmail, verifyTwoFactorLogin, signUpWithEmail, resetPassword } = useAuth();
  const { capabilities } = useCapabilities();
  const passwordResetEnabled = isCapabilityEnabled('passwordReset', capabilities);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [twoFactorChallenge, setTwoFactorChallenge] = useState<string | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [formError, setFormError] = useState<{ kind: AuthErrorKind; message: string } | null>(null);
  const [signupPending, setSignupPending] = useState<string | null>(null);
  // Blocks a second submit (double click / Enter twice) before React has re-rendered the disabled button.
  const submittingRef = useRef(false);

  const clearError = () => setFormError(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setIsLoading(true);
    setFormError(null);

    try {
      if (twoFactorChallenge) {
        await verifyTwoFactorLogin(twoFactorChallenge, twoFactorCode.trim());
        setTwoFactorChallenge(null);
        setTwoFactorCode('');
      } else if (showForgotPassword) {
        await resetPassword(email);
        setShowForgotPassword(false);
        setEmail('');
      } else if (isSignUp) {
        if (password !== confirmPassword) {
          throw new Error("Passwords don't match");
        }
        const result = await signUpWithEmail(email, password, fullName) as { requiresApproval?: boolean } | undefined;
        if (result?.requiresApproval) {
          // No session yet: an administrator has to approve the account first.
          setSignupPending(email.trim());
          setPassword('');
          setConfirmPassword('');
        } else {
          // Approved on sign-up: the session is already stored and the login page redirects.
          toast.success('Account created', { description: 'You are now signed in.' });
        }
      } else {
        const result = await signInWithEmail(email, password);
        if (result && result.requiresTwoFactor && result.challengeToken) {
          setTwoFactorChallenge(result.challengeToken);
          setTwoFactorCode('');
        }
      }
    } catch (error) {
      const context = twoFactorChallenge ? '2fa' : isSignUp ? 'signup' : 'signin';
      const described = error instanceof Error && error.message === "Passwords don't match"
        ? { kind: 'other' as const, message: "Passwords don't match." }
        : describeAuthError(error, context);
      setFormError(described);
      if (described.kind === 'invalid-credentials') setPassword('');
    } finally {
      submittingRef.current = false;
      setIsLoading(false);
    }
  };

  const errorAlert = formError ? (
    formError.kind === 'pending' ? (
      <div role="status" data-testid="auth-pending" className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        <Clock className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <p className="font-medium">Waiting for approval</p>
          <p>{formError.message}</p>
        </div>
      </div>
    ) : (
      <div role="alert" data-testid="auth-error" className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <p>{formError.message}</p>
      </div>
    )
  ) : null;

  if (signupPending) {
    return (
      <div className="space-y-4" data-testid="signup-pending">
        <div role="status" className="flex items-start gap-3 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          <div className="space-y-1">
            <p className="font-medium">Account created</p>
            <p>
              <span className="break-all font-medium">{signupPending}</span> is registered and waiting for administrator approval.
              You can sign in as soon as it has been approved.
            </p>
          </div>
        </div>
        <Button
          type="button"
          className="w-full"
          onClick={() => {
            const registered = signupPending;
            setSignupPending(null);
            setEmail(registered);
            onToggleMode();
          }}
        >
          Go to sign in
        </Button>
      </div>
    );
  }

  const handleForgotPassword = () => {
    setFormError(null);
    setShowForgotPassword(true);
    setPassword('');
    setConfirmPassword('');
    setTwoFactorChallenge(null);
  };

  const handleBackToLogin = () => {
    setFormError(null);
    setShowForgotPassword(false);
    setTwoFactorChallenge(null);
    setTwoFactorCode('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
  };

  if (twoFactorChallenge) {
    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="two-factor-code">Authenticator code</Label>
          <Input
            id="two-factor-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="Enter 6-digit or recovery code"
            value={twoFactorCode}
            onChange={(e) => setTwoFactorCode(e.target.value)}
            required
          />
          <p className="text-xs text-muted-foreground">
            Open your authenticator app for a code, or use a one-time recovery code.
          </p>
        </div>
        {errorAlert}
        <Button type="submit" className="w-full" disabled={isLoading || !twoFactorCode.trim()}>
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Verifying...
            </>
          ) : (
            'Verify and continue'
          )}
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="w-full"
          onClick={handleBackToLogin}
        >
          Back to Login
        </Button>
      </form>
    );
  }

  if (showForgotPassword) {
    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="reset-email">Email</Label>
          <Input
            id="reset-email"
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <Button type="submit" className="w-full" disabled={isLoading}>
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Sending...
            </>
          ) : (
            'Send Reset Link'
          )}
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="w-full"
          onClick={handleBackToLogin}
        >
          Back to Login
        </Button>
      </form>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {isSignUp && (
        <div className="space-y-2">
          <Label htmlFor="fullName">Full Name</Label>
          <Input
            id="fullName"
            type="text"
            placeholder="Enter your full name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            autoComplete="name"
            required
          />
        </div>
      )}
      
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          placeholder="Enter your email"
          value={email}
          onChange={(e) => { setEmail(e.target.value); clearError(); }}
          autoComplete="username"
          required
        />
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <PasswordInput
          id="password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => { setPassword(e.target.value); clearError(); }}
          required
          minLength={isSignUp ? 8 : 1}
          autoComplete={isSignUp ? 'new-password' : 'current-password'}
        />
      </div>
      
      {isSignUp && (
        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Confirm Password</Label>
          <PasswordInput
            id="confirmPassword"
            placeholder="Confirm your password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
          />
        </div>
      )}
      
      {errorAlert}
      <Button type="submit" className="w-full" disabled={isLoading}>
        {isLoading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            {isSignUp ? 'Creating Account...' : 'Signing In...'}
          </>
        ) : (
          isSignUp ? 'Create Account' : 'Sign In'
        )}
      </Button>
      
      <div className="flex flex-col gap-2 text-center text-sm">
        {!isSignUp && passwordResetEnabled && (
          <button
            type="button"
            className="text-primary hover:underline"
            onClick={handleForgotPassword}
          >
            Forgot your password?
          </button>
        )}

        {!isSignUp && !passwordResetEnabled && (
          <p className="text-xs text-muted-foreground">
            {getCapabilityReason('passwordReset', capabilities) || 'Password reset is currently unavailable.'}
          </p>
        )}
        
        <button
          type="button"
          className="text-muted-foreground hover:text-primary"
          onClick={() => { clearError(); onToggleMode(); }}
        >
          {isSignUp 
            ? 'Already have an account? Sign in' 
            : "Don't have an account? Sign up"
          }
        </button>
      </div>
    </form>
  );
};

export default EmailAuthForm;
