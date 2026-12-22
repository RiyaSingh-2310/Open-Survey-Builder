/** Turns an error thrown by the auth API into one accurate, user-facing message. */
export type AuthErrorKind = 'invalid-credentials' | 'pending' | 'rejected' | 'rate-limited' | 'network' | 'email-in-use' | 'expired' | 'other';

type ApiError = Error & { status?: number; code?: string };

export interface DescribedAuthError {
  kind: AuthErrorKind;
  message: string;
}

export const describeAuthError = (error: unknown, context: 'signin' | 'signup' | '2fa' = 'signin'): DescribedAuthError => {
  const err = (error instanceof Error ? error : new Error(String(error ?? ''))) as ApiError;
  const message = err.message || '';

  if (/unable to reach the api/i.test(message)) {
    return { kind: 'network', message: 'Could not reach the server. Check your connection and try again.' };
  }
  if (err.status === 429) {
    return { kind: 'rate-limited', message: 'Too many attempts. Please wait a few minutes and try again.' };
  }
  switch (err.code) {
    case 'ACCOUNT_PENDING':
      return { kind: 'pending', message: 'Your account is awaiting administrator approval. You will be able to sign in once it is approved.' };
    case 'ACCOUNT_REJECTED':
      return { kind: 'rejected', message: 'Your access request was not approved. Please contact an administrator.' };
    case 'INVALID_CREDENTIALS':
      return { kind: 'invalid-credentials', message: 'Incorrect email or password.' };
    case 'EMAIL_IN_USE':
      return { kind: 'email-in-use', message: 'An account with this email already exists. Try signing in instead.' };
    case 'TOKEN_EXPIRED':
      return { kind: 'expired', message: 'Your session has expired. Please sign in again.' };
    default:
  }
  if (context === 'signin' && err.status === 400 && /invalid credentials/i.test(message)) {
    return { kind: 'invalid-credentials', message: 'Incorrect email or password.' };
  }
  if (context === '2fa' && err.status === 401) {
    return { kind: 'other', message: message || 'Invalid verification code.' };
  }
  if (err.status && err.status >= 500) {
    return { kind: 'other', message: 'Something went wrong on our side. Please try again in a moment.' };
  }
  return {
    kind: 'other',
    message: message || (context === 'signup' ? 'Failed to create account. Please try again.' : 'Failed to sign in. Please try again.'),
  };
};
