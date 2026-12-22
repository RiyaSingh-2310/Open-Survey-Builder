import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import type { Prisma } from '@prisma/client';
import { prisma } from '../prisma.js';
import { config } from '../config.js';
import { sendTransactionalEmail } from '../mailer.js';
import {
    adminProfileStatusSchema,
    deleteAccountSchema,
    getValidationMessage,
    loginSchema,
    profileUpdateSchema,
    registerSchema,
    requestPasswordResetSchema,
    resetPasswordSchema,
    twoFactorCodeSchema,
    twoFactorDisableSchema,
    twoFactorLoginSchema,
    updatePasswordSchema,
} from '../validators/auth.js';
import {
    consumeBackupCode,
    createQrCodeDataUrl,
    createTotpSecret,
    decryptSecret,
    encryptSecret,
    generateBackupCodes,
    hashBackupCode,
    parseBackupHashes,
    serializeBackupHashes,
    verifyTotpCode,
} from '../security/totp.js';

const logControllerError = (scope: string, error: unknown) => {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error(`[${scope}] ${message}`);
};

const normalizeEmail = (email: string) => email.trim().toLowerCase();

const profileSelect = {
    id: true,
    email: true,
    name: true,
    avatarUrl: true,
    emailNotifications: true,
    marketingEmails: true,
    role: true,
    status: true,
    twoFactorEnabled: true,
    updatedAt: true,
} as const;

const issueAuthToken = (userId: string) => {
    if (!config.jwtSecret) {
        throw new Error('JWT_SECRET is not defined');
    }
    return jwt.sign({ userId }, config.jwtSecret, { expiresIn: '24h' });
};

const issueTwoFactorChallenge = (userId: string) => {
    if (!config.jwtSecret) {
        throw new Error('JWT_SECRET is not defined');
    }
    return jwt.sign({ userId, purpose: '2fa-login' }, config.jwtSecret, { expiresIn: '5m' });
};

const verifyTwoFactorChallenge = (token: string): string | null => {
    if (!config.jwtSecret) {
        return null;
    }
    try {
        const payload = jwt.verify(token, config.jwtSecret) as { userId?: string; purpose?: string };
        if (payload.purpose !== '2fa-login' || typeof payload.userId !== 'string') {
            return null;
        }
        return payload.userId;
    } catch {
        return null;
    }
};

const authUserPayload = (user: {
    id: string;
    email: string;
    name: string | null;
    role: string;
    status: string;
    twoFactorEnabled?: boolean;
}) => ({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    status: user.status,
    twoFactorEnabled: Boolean(user.twoFactorEnabled),
});

export const register = async (req: Request, res: Response) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: getValidationMessage(parsed.error.issues) });
    }

    const { password, name } = parsed.data;
    const email = normalizeEmail(parsed.data.email);

    try {
        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            return res.status(400).json({ message: 'User already exists', code: 'EMAIL_IN_USE' });
        }

        // First registered user is automatically approved as admin
        const userCount = await prisma.user.count();
        const isFirstUser = userCount === 0;

        const passwordHash = await bcrypt.hash(password, 10);
        const user = await prisma.user.create({
            data: {
                email,
                passwordHash,
                name,
                status: isFirstUser ? 'approved' : 'pending',
                role: isFirstUser ? 'admin' : 'user',
            },
        });

        const profile = {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            status: user.status,
        };

        // Only an approved account (the first user, who becomes the admin) gets a session straight away.
        // Everyone else stays signed out until an administrator approves them, so signing up can never be
        // used to skip the approval step.
        if (user.status === 'approved') {
            return res.status(201).json({ token: issueAuthToken(user.id), user: profile, requiresApproval: false });
        }

        res.status(201).json({ user: profile, requiresApproval: true });
    } catch (error) {
        logControllerError('auth.register', error);
        res.status(500).json({ message: 'Error creating user' });
    }
};

export const login = async (req: Request, res: Response) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: getValidationMessage(parsed.error.issues) });
    }

    const { password } = parsed.data;
    const email = normalizeEmail(parsed.data.email);

    try {
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
            return res.status(400).json({ message: 'Invalid credentials', code: 'INVALID_CREDENTIALS' });
        }

        // Check the password first: the account's approval state is only revealed to someone who
        // actually knows the password, so this endpoint cannot be used to probe which emails exist.
        const isMatch = await bcrypt.compare(password, user.passwordHash);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid credentials', code: 'INVALID_CREDENTIALS' });
        }

        if (user.status === 'pending') {
            return res.status(403).json({ message: 'Account pending approval', code: 'ACCOUNT_PENDING' });
        }

        if (user.status === 'rejected') {
            return res.status(403).json({ message: 'Account has been rejected', code: 'ACCOUNT_REJECTED' });
        }

        if (user.status !== 'approved') {
            return res.status(403).json({ message: 'Account is not approved for login', code: 'ACCOUNT_NOT_APPROVED' });
        }

        if (user.twoFactorEnabled && user.twoFactorSecret) {
            const challengeToken = issueTwoFactorChallenge(user.id);
            return res.json({
                requiresTwoFactor: true,
                challengeToken,
                user: {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                },
            });
        }

        const token = issueAuthToken(user.id);
        res.json({ token, user: authUserPayload(user) });
    } catch (error) {
        logControllerError('auth.login', error);
        res.status(500).json({ message: 'Error logging in' });
    }
};

export const verifyTwoFactorLogin = async (req: Request, res: Response) => {
    const parsed = twoFactorLoginSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: getValidationMessage(parsed.error.issues) });
    }

    const userId = verifyTwoFactorChallenge(parsed.data.challengeToken);
    if (!userId) {
        return res.status(401).json({ message: 'Two-factor challenge expired. Please sign in again.' });
    }

    try {
        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user || !user.twoFactorEnabled || !user.twoFactorSecret) {
            return res.status(400).json({ message: 'Two-factor authentication is not enabled for this account' });
        }

        const secret = decryptSecret(user.twoFactorSecret);
        const code = parsed.data.code.trim();
        let matched = verifyTotpCode(secret, code);

        let backupHashesJson = user.twoFactorBackupHashes;
        if (!matched) {
            const consumed = consumeBackupCode(user.twoFactorBackupHashes, code);
            matched = consumed.matched;
            backupHashesJson = consumed.remainingHashesJson;
            if (matched) {
                await prisma.user.update({
                    where: { id: user.id },
                    data: { twoFactorBackupHashes: backupHashesJson },
                });
            }
        }

        if (!matched) {
            return res.status(401).json({ message: 'Invalid verification code' });
        }

        const token = issueAuthToken(user.id);
        res.json({ token, user: authUserPayload(user) });
    } catch (error) {
        logControllerError('auth.verifyTwoFactorLogin', error);
        res.status(500).json({ message: 'Error verifying two-factor code' });
    }
};

export const getTwoFactorStatus = async (req: Request, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    try {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                twoFactorEnabled: true,
                twoFactorTempSecret: true,
                twoFactorBackupHashes: true,
            },
        });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.json({
            enabled: Boolean(user.twoFactorEnabled),
            pending: Boolean(user.twoFactorTempSecret) && !user.twoFactorEnabled,
            backupCodesRemaining: parseBackupHashes(user.twoFactorBackupHashes).length,
        });
    } catch (error) {
        logControllerError('auth.getTwoFactorStatus', error);
        res.status(500).json({ message: 'Error fetching two-factor status' });
    }
};

export const setupTwoFactor = async (req: Request, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    if (!config.capabilities.twoFactor.enabled) {
        return res.status(403).json({
            message: config.capabilities.twoFactor.reason || 'Two-factor authentication is disabled',
        });
    }

    try {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { email: true, twoFactorEnabled: true },
        });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        if (user.twoFactorEnabled) {
            return res.status(400).json({ message: 'Two-factor authentication is already enabled' });
        }

        const { secret, otpauthUrl } = createTotpSecret(user.email);
        await prisma.user.update({
            where: { id: userId },
            data: { twoFactorTempSecret: encryptSecret(secret) },
        });

        const qrCodeDataUrl = await createQrCodeDataUrl(otpauthUrl);
        res.json({
            otpauthUrl,
            qrCodeDataUrl,
            secret,
        });
    } catch (error) {
        logControllerError('auth.setupTwoFactor', error);
        res.status(500).json({ message: 'Error starting two-factor setup' });
    }
};

export const enableTwoFactor = async (req: Request, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    if (!config.capabilities.twoFactor.enabled) {
        return res.status(403).json({
            message: config.capabilities.twoFactor.reason || 'Two-factor authentication is disabled',
        });
    }

    const parsed = twoFactorCodeSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: getValidationMessage(parsed.error.issues) });
    }

    try {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                twoFactorEnabled: true,
                twoFactorTempSecret: true,
            },
        });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        if (user.twoFactorEnabled) {
            return res.status(400).json({ message: 'Two-factor authentication is already enabled' });
        }
        if (!user.twoFactorTempSecret) {
            return res.status(400).json({ message: 'Start two-factor setup before confirming' });
        }

        const secret = decryptSecret(user.twoFactorTempSecret);
        if (!verifyTotpCode(secret, parsed.data.code)) {
            return res.status(401).json({ message: 'Invalid verification code' });
        }

        const backupCodes = generateBackupCodes();
        const backupHashes = serializeBackupHashes(backupCodes.map(hashBackupCode));

        await prisma.user.update({
            where: { id: userId },
            data: {
                twoFactorEnabled: true,
                twoFactorSecret: encryptSecret(secret),
                twoFactorTempSecret: null,
                twoFactorBackupHashes: backupHashes,
            },
        });

        res.json({
            enabled: true,
            backupCodes,
        });
    } catch (error) {
        logControllerError('auth.enableTwoFactor', error);
        res.status(500).json({ message: 'Error enabling two-factor authentication' });
    }
};

export const disableTwoFactor = async (req: Request, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    const parsed = twoFactorDisableSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: getValidationMessage(parsed.error.issues) });
    }

    try {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                passwordHash: true,
                twoFactorEnabled: true,
                twoFactorSecret: true,
                twoFactorBackupHashes: true,
            },
        });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        if (!user.twoFactorEnabled || !user.twoFactorSecret) {
            return res.status(400).json({ message: 'Two-factor authentication is not enabled' });
        }

        const passwordMatches = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash);
        if (!passwordMatches) {
            return res.status(401).json({ message: 'Current password is incorrect' });
        }

        const secret = decryptSecret(user.twoFactorSecret);
        const code = parsed.data.code.trim();
        let matched = verifyTotpCode(secret, code);
        if (!matched) {
            matched = consumeBackupCode(user.twoFactorBackupHashes, code).matched;
        }
        if (!matched) {
            return res.status(401).json({ message: 'Invalid verification code' });
        }

        await prisma.user.update({
            where: { id: userId },
            data: {
                twoFactorEnabled: false,
                twoFactorSecret: null,
                twoFactorTempSecret: null,
                twoFactorBackupHashes: null,
            },
        });

        res.json({ enabled: false });
    } catch (error) {
        logControllerError('auth.disableTwoFactor', error);
        res.status(500).json({ message: 'Error disabling two-factor authentication' });
    }
};

export const getProfile = async (req: Request, res: Response) => {
    const userId = req.user?.id;
    try {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: profileSelect
        });
        if (!user) return res.status(404).json({ message: 'User not found' });
        res.json(user);
    } catch (error) {
        logControllerError('auth.getProfile', error);
        res.status(500).json({ message: 'Error fetching profile' });
    }
};

export const updateProfile = async (req: Request, res: Response) => {
    const userId = req.user?.id;
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: getValidationMessage(parsed.error.issues) });
    }

    const { name, avatarUrl, emailNotifications, marketingEmails } = parsed.data;

    const data: {
        name?: string | null;
        avatarUrl?: string | null;
        emailNotifications?: boolean;
        marketingEmails?: boolean;
    } = {};

    if (typeof name === 'string' || name === null) {
        data.name = name;
    }

    if (typeof avatarUrl === 'string' || avatarUrl === null) {
        data.avatarUrl = avatarUrl;
    }

    if (typeof emailNotifications === 'boolean') {
        data.emailNotifications = emailNotifications;
    }

    if (typeof marketingEmails === 'boolean') {
        data.marketingEmails = marketingEmails;
    }

    try {
        const user = await prisma.user.update({
            where: { id: userId },
            data,
            select: profileSelect
        });
        res.json(user);
    } catch (error) {
        logControllerError('auth.updateProfile', error);
        res.status(500).json({ message: 'Error updating profile' });
    }
};

// Admin Endpoints
const ADMIN_USER_STATUSES = ['pending', 'approved', 'rejected'] as const;
const ADMIN_USER_ROLES = ['user', 'admin'] as const;
const ADMIN_USERS_MAX_PAGE_SIZE = 100;

/** Only these columns ever leave the server for the admin user list: never password hashes or 2FA material. */
const adminUserSelect = {
    id: true,
    email: true,
    name: true,
    role: true,
    status: true,
    twoFactorEnabled: true,
    createdAt: true,
    updatedAt: true,
    _count: { select: { surveys: true } },
} as const;

const requireAdmin = async (req: Request, res: Response): Promise<boolean> => {
    const userId = req.user?.id;
    if (!userId) {
        res.status(401).json({ message: 'Unauthorized' });
        return false;
    }
    const adminUser = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, status: true } });
    if (adminUser?.role !== 'admin' || adminUser.status !== 'approved') {
        res.status(403).json({ message: 'Forbidden' });
        return false;
    }
    return true;
};

export const getPendingProfiles = async (req: Request, res: Response) => {
    try {
        if (!(await requireAdmin(req, res))) return;

        const pendingUsers = await prisma.user.findMany({
            where: { status: 'pending' },
            select: { id: true, email: true, name: true, role: true, status: true, updatedAt: true, createdAt: true },
            orderBy: { createdAt: 'desc' },
        });
        res.json(pendingUsers);
    } catch (error) {
        logControllerError('auth.getPendingProfiles', error);
        res.status(500).json({ message: 'Error fetching pending profiles' });
    }
};

/** Complete, searchable, paginated user directory for administrators. */
export const listUsers = async (req: Request, res: Response) => {
    try {
        if (!(await requireAdmin(req, res))) return;

        const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : '';
        const status = typeof req.query.status === 'string' ? req.query.status : '';
        const role = typeof req.query.role === 'string' ? req.query.role : '';
        const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1);
        const pageSize = Math.min(
            ADMIN_USERS_MAX_PAGE_SIZE,
            Math.max(1, Number.parseInt(String(req.query.pageSize ?? '25'), 10) || 25),
        );

        const where: Prisma.UserWhereInput = {
            ...((ADMIN_USER_STATUSES as readonly string[]).includes(status) ? { status } : {}),
            ...((ADMIN_USER_ROLES as readonly string[]).includes(role) ? { role } : {}),
            ...(search
                ? { OR: [{ email: { contains: search } }, { name: { contains: search } }] }
                : {}),
        };

        const [users, total, statusCounts, roleCounts, surveyTotal, publishedTotal, responseTotal] = await Promise.all([
            prisma.user.findMany({
                where,
                select: adminUserSelect,
                orderBy: [{ createdAt: 'desc' }, { email: 'asc' }],
                skip: (page - 1) * pageSize,
                take: pageSize,
            }),
            prisma.user.count({ where }),
            prisma.user.groupBy({ by: ['status'], _count: { _all: true } }),
            prisma.user.groupBy({ by: ['role'], _count: { _all: true } }),
            prisma.survey.count(),
            prisma.survey.count({ where: { isPublished: true } }),
            prisma.surveyResponse.count({ where: { status: 'submitted', deletedAt: null } }),
        ]);

        const countFor = <K extends string>(rows: Array<Record<K, string> & { _count: { _all: number } }>, key: K, value: string) =>
            rows.find((row) => row[key] === value)?._count._all ?? 0;

        res.json({
            users: users.map(({ _count, ...user }) => ({ ...user, surveyCount: _count.surveys })),
            total,
            page,
            pageSize,
            counts: {
                total: statusCounts.reduce((sum, row) => sum + row._count._all, 0),
                pending: countFor(statusCounts, 'status', 'pending'),
                approved: countFor(statusCounts, 'status', 'approved'),
                rejected: countFor(statusCounts, 'status', 'rejected'),
                admins: countFor(roleCounts, 'role', 'admin'),
            },
            system: { surveys: surveyTotal, publishedSurveys: publishedTotal, responses: responseTotal },
        });
    } catch (error) {
        logControllerError('auth.listUsers', error);
        res.status(500).json({ message: 'Error fetching users' });
    }
};

export const updateProfileStatus = async (req: Request, res: Response) => {
    const userId = req.user?.id;
    const { id } = req.params;
    const parsed = adminProfileStatusSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: getValidationMessage(parsed.error.issues) });
    }

    const { status } = parsed.data;

    try {
        if (!(await requireAdmin(req, res))) return;

        if (id === userId && status !== 'approved') {
            return res.status(400).json({ message: 'You cannot revoke your own access' });
        }

        const target = await prisma.user.findUnique({ where: { id: id as string }, select: { id: true } });
        if (!target) {
            return res.status(404).json({ message: 'User not found' });
        }

        const user = await prisma.user.update({
            where: { id: id as string },
            data: { status },
            select: profileSelect
        });
        res.json(user);
    } catch (error) {
        logControllerError('auth.updateProfileStatus', error);
        res.status(500).json({ message: 'Error updating profile status' });
    }
};
export const updatePassword = async (req: Request, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    const parsed = updatePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: getValidationMessage(parsed.error.issues) });
    }

    const { currentPassword, password } = parsed.data;

    try {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { passwordHash: true },
        });

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
        if (!isMatch) {
            return res.status(401).json({ message: 'Current password is incorrect' });
        }

        const passwordHash = await bcrypt.hash(password, 10);
        await prisma.user.update({
            where: { id: userId },
            data: { passwordHash }
        });
        res.json({ message: 'Password updated successfully' });
    } catch (error) {
        logControllerError('auth.updatePassword', error);
        res.status(500).json({ message: 'Error updating password' });
    }
};

export const exportAccountData = async (req: Request, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    if (!config.capabilities.accountExport.enabled) {
        return res.status(403).json({
            message: config.capabilities.accountExport.reason || 'Account export is not enabled',
        });
    }

    try {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: profileSelect,
        });

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const [surveys, folders, memberships, invitations, responses] = await prisma.$transaction([
            prisma.survey.findMany({
                where: { userId },
                orderBy: { createdAt: 'desc' },
            }),
            prisma.folder.findMany({
                where: { userId },
                orderBy: { createdAt: 'desc' },
            }),
            prisma.teamMember.findMany({
                where: { userId },
                include: {
                    team: {
                        select: {
                            id: true,
                            name: true,
                            description: true,
                            createdAt: true,
                            updatedAt: true,
                        },
                    },
                },
                orderBy: { createdAt: 'desc' },
            }),
            prisma.teamInvitation.findMany({
                where: { email: user.email },
                include: {
                    team: {
                        select: {
                            id: true,
                            name: true,
                            description: true,
                            createdAt: true,
                            updatedAt: true,
                        },
                    },
                },
                orderBy: { createdAt: 'desc' },
            }),
            prisma.surveyResponse.findMany({
                where: { participantId: userId },
                orderBy: { submittedAt: 'desc' },
            }),
        ]);

        res.json({
            exportedAt: new Date().toISOString(),
            user,
            surveys,
            folders,
            teamMemberships: memberships,
            invitations,
            responses,
        });
    } catch (error) {
        logControllerError('auth.exportAccountData', error);
        res.status(500).json({ message: 'Error exporting account data' });
    }
};

export const requestPasswordReset = async (req: Request, res: Response) => {
    const parsed = requestPasswordResetSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: getValidationMessage(parsed.error.issues) });
    }

    // Always respond with the same message to prevent email enumeration
    const successMessage = 'If that email is registered, a reset link has been sent.';

    if (!config.capabilities.passwordReset.enabled) {
        return res.json({ message: successMessage });
    }

    const email = normalizeEmail(parsed.data.email);

    try {
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
            return res.json({ message: successMessage });
        }

        // Invalidate any existing unused tokens for this user
        await prisma.passwordResetToken.updateMany({
            where: { userId: user.id, usedAt: null },
            data: { usedAt: new Date() },
        });

        const token = crypto.randomBytes(32).toString('hex');
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

        await prisma.passwordResetToken.create({
            data: { userId: user.id, token, expiresAt },
        });

        const frontendUrl = config.frontendUrl || 'http://localhost:3100';
        const resetUrl = `${frontendUrl}/reset-password?token=${token}`;

        await sendTransactionalEmail({
            to: email,
            subject: 'Reset your password',
            text: [
                'You requested a password reset for your Survey Builder account.',
                '',
                `Reset your password here: ${resetUrl}`,
                '',
                'This link expires in 1 hour.',
                '',
                'If you did not request this, you can safely ignore this email.',
            ].join('\n'),
            html: `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#111">
  <h2 style="margin-bottom:4px">Reset your password</h2>
  <p style="color:#555;margin-top:0">
    You requested a password reset for your Survey Builder account.
  </p>
  <p style="margin:24px 0">
    <a href="${resetUrl}" style="display:inline-block;background:#111;color:#fff;text-decoration:none;padding:12px 24px;border-radius:8px;font-size:14px;font-weight:600">
      Reset Password
    </a>
  </p>
  <p style="color:#888;font-size:13px">
    Or copy this link: <a href="${resetUrl}" style="color:#6366f1">${resetUrl}</a>
  </p>
  <p style="color:#888;font-size:12px;margin-top:32px;border-top:1px solid #eee;padding-top:16px">
    This link expires in 1 hour. If you did not request this, you can safely ignore this email.
  </p>
</body>
</html>
`.trim(),
        });

        res.json({ message: successMessage });
    } catch (error) {
        logControllerError('auth.requestPasswordReset', error);
        res.status(500).json({ message: 'Error sending reset email' });
    }
};

export const resetPasswordWithToken = async (req: Request, res: Response) => {
    const parsed = resetPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: getValidationMessage(parsed.error.issues) });
    }

    const { token, password } = parsed.data;

    try {
        const resetToken = await prisma.passwordResetToken.findUnique({
            where: { token },
            include: { user: { select: { id: true } } },
        });

        if (!resetToken || resetToken.usedAt || resetToken.expiresAt < new Date()) {
            return res.status(400).json({ message: 'Invalid or expired reset token.' });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        await prisma.$transaction([
            prisma.user.update({
                where: { id: resetToken.userId },
                data: { passwordHash },
            }),
            prisma.passwordResetToken.update({
                where: { id: resetToken.id },
                data: { usedAt: new Date() },
            }),
        ]);

        res.json({ message: 'Password updated successfully.' });
    } catch (error) {
        logControllerError('auth.resetPasswordWithToken', error);
        res.status(500).json({ message: 'Error resetting password' });
    }
};

export const deleteAccount = async (req: Request, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    if (!config.capabilities.accountDeletion.enabled) {
        return res.status(403).json({
            message: config.capabilities.accountDeletion.reason || 'Account deletion is not enabled',
        });
    }

    const parsed = deleteAccountSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: getValidationMessage(parsed.error.issues) });
    }

    const { currentPassword } = parsed.data;

    try {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                email: true,
                passwordHash: true,
            },
        });

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
        if (!isMatch) {
            return res.status(401).json({ message: 'Current password is incorrect' });
        }

        const ownerMemberships = await prisma.teamMember.findMany({
            where: {
                userId,
                role: 'owner',
            },
            select: {
                teamId: true,
            },
        });

        for (const membership of ownerMemberships) {
            const ownerCount = await prisma.teamMember.count({
                where: {
                    teamId: membership.teamId,
                    role: 'owner',
                },
            });

            if (ownerCount <= 1) {
                return res.status(400).json({
                    message: 'Transfer team ownership before deleting this account',
                });
            }
        }

        await prisma.$transaction([
            prisma.surveyResponse.deleteMany({
                where: { participantId: userId },
            }),
            prisma.teamInvitation.deleteMany({
                where: { email: user.email },
            }),
            prisma.survey.deleteMany({
                where: { userId },
            }),
            prisma.folder.deleteMany({
                where: { userId },
            }),
            prisma.teamMember.deleteMany({
                where: { userId },
            }),
            prisma.user.delete({
                where: { id: userId },
            }),
        ]);

        res.status(204).send();
    } catch (error) {
        logControllerError('auth.deleteAccount', error);
        res.status(500).json({ message: 'Error deleting account' });
    }
};
