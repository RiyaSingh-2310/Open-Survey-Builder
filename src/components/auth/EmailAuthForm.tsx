
import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Loader2 } from 'lucide-react';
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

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
        await signUpWithEmail(email, password, fullName);
      } else {
        const result = await signInWithEmail(email, password);
        if (result && result.requiresTwoFactor && result.challengeToken) {
          setTwoFactorChallenge(result.challengeToken);
          setTwoFactorCode('');
        }
      }
    } catch (error) {
      console.error('Auth error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = () => {
    setShowForgotPassword(true);
    setPassword('');
    setConfirmPassword('');
    setTwoFactorChallenge(null);
  };

  const handleBackToLogin = () => {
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
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <PasswordInput
          id="password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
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
          onClick={onToggleMode}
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
