import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { auth } from '../src/middleware/auth.js';
import { config } from '../src/config.js';

const app = express();
app.get('/protected', auth, (req, res) => res.json({ id: req.user?.id }));

describe('auth middleware token errors', () => {
  const secret = config.jwtSecret as string;

  it('accepts a valid session token', async () => {
    const token = jwt.sign({ userId: 'u1' }, secret, { expiresIn: '1h' });
    const res = await request(app).get('/protected').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe('u1');
  });

  it('reports an expired token distinctly so the client can say the session expired', async () => {
    const token = jwt.sign({ userId: 'u1' }, secret, { expiresIn: -60 });
    const res = await request(app).get('/protected').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('TOKEN_EXPIRED');
    expect(res.body.message).toMatch(/expired/i);
  });

  it('reports a malformed token and a 2FA challenge token as invalid', async () => {
    const garbage = await request(app).get('/protected').set('Authorization', 'Bearer not.a.jwt');
    expect(garbage.status).toBe(401);
    expect(garbage.body.code).toBe('TOKEN_INVALID');

    const challenge = jwt.sign({ userId: 'u1', purpose: '2fa-login' }, secret, { expiresIn: '5m' });
    const res = await request(app).get('/protected').set('Authorization', `Bearer ${challenge}`);
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('TOKEN_INVALID');
  });

  it('asks for a token when none is sent', async () => {
    const res = await request(app).get('/protected');
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('No token provided');
  });
});
