import React, { useEffect, useState } from 'react';
import { KeyRound, LogOut, Shield, Smartphone, UserRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { PasswordInput } from '@/components/ui/password-input';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from '@/components/ui/sonner';
import { useAuth } from '@/providers/AuthProvider';
import { useProfile } from '@/hooks/useProfile';
import { SettingsSectionTitle } from './SettingsSectionTitle';
import { apiFetch } from '@/lib/api';
import { getErrorMessage } from '@/lib/error-utils';
import {
  getCapabilityReason,
  isCapabilityEnabled,
  useCapabilities,
} from '@/hooks/useCapabilities';
import PersonalInfoTab from '@/components/profile/PersonalInfoTab';

type TwoFactorStatus = {
  enabled: boolean;
  pending: boolean;
  backupCodesRemaining?: number;
};

type TwoFactorSetupResponse = {
  otpauthUrl: string;
  qrCodeDataUrl: string;
  secret: string;
};

type TwoFactorEnableResponse = {
  enabled: boolean;
  backupCodes: string[];
};

export const AccountSecurityCard: React.FC = () => {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { profile, updateProfile } = useProfile();
  const { capabilities, isLoading: capabilitiesLoading } = useCapabilities();
  const twoFactorAvailable = isCapabilityEnabled('twoFactor', capabilities);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [twoFactorStatus, setTwoFactorStatus] = useState<TwoFactorStatus | null>(null);
  const [setup, setSetup] = useState<TwoFactorSetupResponse | null>(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [disablePassword, setDisablePassword] = useState('');
  const [disableCode, setDisableCode] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [twoFactorBusy, setTwoFactorBusy] = useState(false);
  const [twoFactorError, setTwoFactorError] = useState<string | null>(null);
  const [disableOpen, setDisableOpen] = useState(false);
  const [disableError, setDisableError] = useState<string | null>(null);

  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const refreshTwoFactorStatus = async () => {
    if (!twoFactorAvailable) {
      setTwoFactorStatus({ enabled: false, pending: false });
      return;
    }
    try {
      const status = await apiFetch('/auth/2fa/status') as TwoFactorStatus;
      setTwoFactorStatus(status);
    } catch {
      setTwoFactorStatus({ enabled: false, pending: false });
    }
  };

  useEffect(() => {
    if (capabilitiesLoading) return;
    void refreshTwoFactorStatus();
  }, [capabilitiesLoading, twoFactorAvailable]);

  const handlePasswordChange = async () => {
    setPasswordMessage(null);
    setPasswordError(null);

    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords don't match.");
      return;
    }
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setPasswordError('Password must be at least 8 characters and include a letter and a number.');
      return;
    }

    try {
      setIsUpdatingPassword(true);
      await apiFetch('/auth/password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, password: newPassword }),
      });
      setPasswordMessage('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password updated successfully.');
    } catch (error) {
      setPasswordError(getErrorMessage(error));
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const startTwoFactorSetup = async () => {
    setTwoFactorError(null);
    setBackupCodes(null);
    try {
      setTwoFactorBusy(true);
      const result = await apiFetch('/auth/2fa/setup', { method: 'POST' }) as TwoFactorSetupResponse;
      setSetup(result);
      setVerificationCode('');
      await refreshTwoFactorStatus();
    } catch (error) {
      setTwoFactorError(getErrorMessage(error));
    } finally {
      setTwoFactorBusy(false);
    }
  };

  const confirmTwoFactor = async () => {
    setTwoFactorError(null);
    if (!/^\d{6}$/.test(verificationCode.trim())) {
      setTwoFactorError('Enter the 6-digit code from your authenticator app.');
      return;
    }
    try {
      setTwoFactorBusy(true);
      const result = await apiFetch('/auth/2fa/enable', {
        method: 'POST',
        body: JSON.stringify({ code: verificationCode.trim() }),
      }) as TwoFactorEnableResponse;
      setBackupCodes(result.backupCodes);
      setSetup(null);
      setVerificationCode('');
      await refreshTwoFactorStatus();
      toast.success('Two-factor authentication enabled.');
    } catch (error) {
      setTwoFactorError(getErrorMessage(error));
    } finally {
      setTwoFactorBusy(false);
    }
  };

  const closeDisableDialog = () => {
    setDisableOpen(false);
    setDisablePassword('');
    setDisableCode('');
    setDisableError(null);
  };

  // The server re-checks the current password and an authenticator / recovery code before it switches 2FA off.
  const disableTwoFactor = async () => {
    setDisableError(null);
    try {
      setTwoFactorBusy(true);
      await apiFetch('/auth/2fa/disable', {
        method: 'POST',
        body: JSON.stringify({
          currentPassword: disablePassword,
          code: disableCode.trim() || undefined,
        }),
      });
      // Reflect the new state straight away; the refresh below only confirms it.
      setTwoFactorStatus({ enabled: false, pending: false });
      setBackupCodes(null);
      setSetup(null);
      closeDisableDialog();
      toast.success('Two-factor authentication disabled.');
      await refreshTwoFactorStatus();
    } catch (error) {
      setDisableError(getErrorMessage(error));
    } finally {
      setTwoFactorBusy(false);
    }
  };

  const handleTwoFactorToggle = (checked: boolean) => {
    setTwoFactorError(null);
    if (checked) {
      void startTwoFactorSetup();
      return;
    }
    if (twoFactorStatus?.enabled) {
      // Turning an active 2FA off needs a confirmation with the password and a code.
      setDisableError(null);
      setDisableOpen(true);
      return;
    }
    // Setup was started but not confirmed: switching off simply abandons it.
    setSetup(null);
    setVerificationCode('');
  };

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      await signOut();
      toast('You have been signed out.');
      navigate('/login', { replace: true });
    } catch {
      toast.error('There was a problem signing out. Please try again.');
    } finally {
      setLoggingOut(false);
      setLogoutOpen(false);
    }
  };

  return (
    <section className="overflow-hidden rounded-[34px] border border-border/70 bg-background shadow-[0_14px_50px_rgba(15,15,15,0.05)]">
      <div className="flex items-center gap-3 border-b border-border/60 bg-muted/[0.18] px-6 py-4 sm:px-8">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-border/70 bg-background">
          <Shield className="h-4 w-4 text-foreground/70" />
        </div>
        <div>
          <SettingsSectionTitle>Account Settings</SettingsSectionTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Update your profile, change your password, manage 2FA, and sign out.
          </p>
        </div>
      </div>

      <div className="divide-y divide-border/40 px-6 sm:px-8">
        <div id="account-profile" className="scroll-mt-6 space-y-4 py-7">
          <div className="flex items-center gap-2">
            <UserRound className="h-4 w-4 text-muted-foreground" />
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
              Profile
            </p>
          </div>
          <PersonalInfoTab profile={profile} updateProfile={updateProfile} />
        </div>

        <div className="space-y-4 py-7">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-muted-foreground" />
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
              Change Password
            </p>
          </div>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              void handlePasswordChange();
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="account-current-password">Current Password</Label>
                <PasswordInput
                  id="account-current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  autoComplete="current-password"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="account-new-password">New Password</Label>
                <PasswordInput
                  id="account-new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="account-confirm-password">Confirm New Password</Label>
                <PasswordInput
                  id="account-confirm-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                />
              </div>
            </div>
            {passwordError ? <p className="text-sm text-destructive">{passwordError}</p> : null}
            {passwordMessage ? <p className="text-sm text-emerald-700">{passwordMessage}</p> : null}
            <Button
              type="submit"
              disabled={isUpdatingPassword || !currentPassword || !newPassword || !confirmPassword}
            >
              {isUpdatingPassword ? 'Updating…' : 'Update Password'}
            </Button>
          </form>
        </div>

        <div className="space-y-4 py-7">
          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-muted-foreground" />
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
              Two-Factor Authentication
            </p>
          </div>

          {!twoFactorAvailable ? (
            <p className="text-sm text-muted-foreground">
              {getCapabilityReason('twoFactor', capabilities) || 'Two-factor authentication is not available yet.'}
            </p>
          ) : (
            <>
              <div className="rounded-2xl border border-border/70 bg-muted/[0.06] px-4 py-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {twoFactorStatus?.enabled ? '2FA is enabled' : 'Authenticator app (TOTP)'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {twoFactorStatus?.enabled
                        ? `${twoFactorStatus.backupCodesRemaining ?? 0} recovery codes remaining`
                        : 'Protect your account with a time-based one-time password.'}
                    </p>
                  </div>
                  <Switch
                    aria-label="Two-factor authentication"
                    checked={Boolean(twoFactorStatus?.enabled || setup)}
                    disabled={twoFactorBusy}
                    onCheckedChange={handleTwoFactorToggle}
                  />
                </div>
              </div>

              {setup ? (
                <div className="space-y-4 rounded-2xl border border-border/70 bg-muted/[0.04] p-4">
                  <p className="text-sm text-muted-foreground">
                    Scan this QR code with your authenticator app, then enter the 6-digit code to activate 2FA.
                  </p>
                  <div className="flex flex-wrap items-start gap-4">
                    <img
                      src={setup.qrCodeDataUrl}
                      alt="Two-factor authentication QR code"
                      className="h-40 w-40 rounded-xl border border-border/70 bg-white p-2"
                    />
                    <div className="min-w-[200px] flex-1 space-y-2">
                      <Label htmlFor="account-2fa-secret">Manual setup key</Label>
                      <Input id="account-2fa-secret" value={setup.secret} readOnly className="font-mono text-xs" />
                      <Label htmlFor="account-2fa-code">Verification code</Label>
                      <Input
                        id="account-2fa-code"
                        inputMode="numeric"
                        maxLength={6}
                        value={verificationCode}
                        onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="123456"
                      />
                      <div className="flex flex-wrap gap-2">
                        <Button type="button" onClick={() => void confirmTwoFactor()} disabled={twoFactorBusy}>
                          {twoFactorBusy ? 'Verifying…' : 'Confirm & Enable'}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          disabled={twoFactorBusy}
                          onClick={() => {
                            setSetup(null);
                            setVerificationCode('');
                          }}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}

              {backupCodes?.length ? (
                <div className="space-y-2 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4">
                  <p className="text-sm font-medium text-foreground">Save these recovery codes</p>
                  <p className="text-xs text-muted-foreground">
                    Each code can be used once if you lose access to your authenticator. They will not be shown again.
                  </p>
                  <ul className="grid gap-1 font-mono text-sm sm:grid-cols-2">
                    {backupCodes.map((code) => (
                      <li key={code}>{code}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

            </>
          )}

          {twoFactorError ? <p className="text-sm text-destructive">{twoFactorError}</p> : null}
        </div>

        <div className="space-y-4 py-7">
          <div className="flex items-center gap-2">
            <LogOut className="h-4 w-4 text-muted-foreground" />
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
              Session
            </p>
          </div>
          <p className="text-sm text-muted-foreground">
            Sign out clears your authenticated session on this device and returns you to the login page.
          </p>
          <Button type="button" variant="destructive" onClick={() => setLogoutOpen(true)}>
            Log out
          </Button>
        </div>
      </div>

      <Dialog open={disableOpen} onOpenChange={(open) => (open ? setDisableOpen(true) : closeDisableDialog())}>
        <DialogContent data-testid="disable-2fa-dialog">
          <DialogHeader>
            <DialogTitle>Turn off two-factor authentication?</DialogTitle>
            <DialogDescription>
              Confirm it is you: enter your current password and a code from your authenticator app (or a recovery code).
              Your account will be less protected once it is off.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              void disableTwoFactor();
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="disable-2fa-password">Current password</Label>
              <PasswordInput
                id="disable-2fa-password"
                value={disablePassword}
                onChange={(e) => setDisablePassword(e.target.value)}
                autoComplete="current-password"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="disable-2fa-code">Authenticator or recovery code</Label>
              <Input
                id="disable-2fa-code"
                value={disableCode}
                onChange={(e) => setDisableCode(e.target.value)}
                placeholder="123456 or recovery code"
                autoComplete="one-time-code"
              />
            </div>
            {disableError ? <p className="text-sm text-destructive" role="alert">{disableError}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={closeDisableDialog} disabled={twoFactorBusy}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={twoFactorBusy || !disablePassword || !disableCode.trim()}
            >
              {twoFactorBusy ? 'Turning off…' : 'Turn off 2FA'}
            </Button>
          </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={logoutOpen} onOpenChange={setLogoutOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Log out?</DialogTitle>
            <DialogDescription>
              You will need to sign in again to access the survey builder or admin portal.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLogoutOpen(false)} disabled={loggingOut}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={() => void handleLogout()} disabled={loggingOut}>
              {loggingOut ? 'Signing out…' : 'Log out'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
};
