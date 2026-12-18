import dotenv from 'dotenv';
import * as OTPAuth from 'otpauth';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '@prisma/client';
import { parseMysqlDatabaseUrl } from './mysql-url.mjs';

dotenv.config();

const API = process.env.SMOKE_API_URL || 'http://127.0.0.1:3011/api';
const email = `2fa.smoke.${Date.now()}@example.com`;
const password = 'SecurePass1';

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is required');
  process.exit(1);
}

const adapter = new PrismaMariaDb(parseMysqlDatabaseUrl(process.env.DATABASE_URL, 2));
const prisma = new PrismaClient({ adapter });

const json = async (res) => ({ status: res.status, body: await res.json().catch(() => ({})) });

const register = await json(await fetch(`${API}/auth/register`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password, name: '2FA Smoke' }),
}));
if (register.status !== 201) {
  console.error('register failed', register);
  process.exit(1);
}

await prisma.user.update({
  where: { email },
  data: { status: 'approved', role: 'user' },
});

const login = await json(await fetch(`${API}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
}));
if (!login.body.token) {
  console.error('login failed', login);
  process.exit(1);
}

const setup = await json(await fetch(`${API}/auth/2fa/setup`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${login.body.token}` },
}));
if (!setup.body.secret || !setup.body.qrCodeDataUrl) {
  console.error('setup failed', setup);
  process.exit(1);
}

const totp = new OTPAuth.TOTP({
  algorithm: 'SHA1',
  digits: 6,
  period: 30,
  secret: OTPAuth.Secret.fromBase32(setup.body.secret),
});

const enable = await json(await fetch(`${API}/auth/2fa/enable`, {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${login.body.token}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({ code: totp.generate() }),
}));
if (!enable.body.enabled) {
  console.error('enable failed', enable);
  process.exit(1);
}

const challenge = await json(await fetch(`${API}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
}));
if (!challenge.body.requiresTwoFactor || !challenge.body.challengeToken) {
  console.error('challenge failed', challenge);
  process.exit(1);
}

const verify = await json(await fetch(`${API}/auth/2fa/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    challengeToken: challenge.body.challengeToken,
    code: totp.generate(),
  }),
}));
if (!verify.body.token) {
  console.error('verify failed', verify);
  process.exit(1);
}

console.log(JSON.stringify({
  ok: true,
  email,
  backupCodes: enable.body.backupCodes?.length || 0,
  verifiedUserId: verify.body.user?.id || null,
}, null, 2));

await prisma.$disconnect();
