import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';

interface JwtPayload {
    userId: string;
    purpose?: string;
    scope?: string;
}

/**
 * A session token carries a userId and NO `purpose` / `scope` claim.
 * - `purpose` marks the short-lived 2FA login challenge (issued after the password step only).
 *   Accepting it would let a password-only login skip the second factor.
 * - `scope` marks response-session / public-form access tokens.
 */
const getSessionUserId = (decoded: Partial<JwtPayload>): string | null => {
    if (typeof decoded.userId !== 'string' || decoded.userId.length === 0) return null;
    if (decoded.purpose !== undefined || decoded.scope !== undefined) return null;
    return decoded.userId;
};

const verifyOptions = { algorithms: ['HS256' as const] };

declare module 'express-serve-static-core' {
  interface Request {
    user?: {
      id: string;
    };
  }
}

export const auth = (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
        return res.status(401).json({ message: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];
    try {
        if (!config.jwtSecret) {
            return res.status(500).json({ message: 'Internal server configuration error' });
        }

        const decoded = jwt.verify(token, config.jwtSecret, verifyOptions) as unknown as Partial<JwtPayload>;
        // Only full user session tokens are accepted (see getSessionUserId).
        const userId = getSessionUserId(decoded);
        if (!userId) {
            return res.status(401).json({ message: 'Invalid token', code: 'TOKEN_INVALID' });
        }
        req.user = { id: userId };
        next();
    } catch (error) {
        // Distinguish an expired session from a bad token so the client can say so (and sign out cleanly).
        if ((error as { name?: string } | null)?.name === 'TokenExpiredError') {
            return res.status(401).json({ message: 'Your session has expired. Please sign in again.', code: 'TOKEN_EXPIRED' });
        }
        return res.status(401).json({ message: 'Invalid token', code: 'TOKEN_INVALID' });
    }
};

// Optional auth: populates req.user if token is valid, but doesn't reject unauthenticated requests
export const optionalAuth = (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
        return next();
    }

    const token = authHeader.split(' ')[1];
    try {
        if (config.jwtSecret) {
            const decoded = jwt.verify(token, config.jwtSecret, verifyOptions) as unknown as Partial<JwtPayload>;
            const userId = getSessionUserId(decoded);
            if (userId) {
                req.user = { id: userId };
            }
        }
    } catch {
        // Token invalid, proceed without user context
    }
    next();
};
