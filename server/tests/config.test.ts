import { describe, expect, it } from 'vitest';
import './setup.js';

import { createConfig } from '../src/config.js';

describe('config', () => {
  it('requires a jwt secret', () => {
    expect(() => createConfig({
      PORT: '3001',
      DATABASE_URL: 'mysql://db',
    })).toThrow('JWT_SECRET is required');
  });

  it('requires a database url', () => {
    expect(() => createConfig({
      PORT: '3001',
      JWT_SECRET: 'secret',
    })).toThrow('DATABASE_URL is required');
  });

  it('builds a production-safe config from explicit env', () => {
    const config = createConfig({
      PORT: '3001',
      DATABASE_URL: 'mysql://db',
      JWT_SECRET: 'this-is-a-long-production-jwt-secret-value',
      FRONTEND_URL: 'https://app.example.com',
      NODE_ENV: 'production',
    });

    expect(config.port).toBe('3001');
    expect(config.databaseUrl).toBe('mysql://db');
    expect(config.jwtSecret).toBe('this-is-a-long-production-jwt-secret-value');
    expect(config.allowedOrigins).toEqual(['https://app.example.com']);
  });

  it('merges local Vite origins in development even when ALLOWED_ORIGINS is set', () => {
    const config = createConfig({
      DATABASE_URL: 'mysql://db',
      JWT_SECRET: 'dev-secret',
      NODE_ENV: 'development',
      ALLOWED_ORIGINS: 'http://localhost:8080',
    });

    expect(config.allowedOrigins).toEqual(expect.arrayContaining([
      'http://localhost:8080',
      'http://127.0.0.1:8080',
      'http://localhost:5173',
      'http://127.0.0.1:5173',
    ]));
  });

  it('accepts CORS_ORIGINS as an alias and normalizes trailing slashes', () => {
    const config = createConfig({
      DATABASE_URL: 'mysql://db',
      JWT_SECRET: 'this-is-a-long-production-jwt-secret-value',
      NODE_ENV: 'production',
      CORS_ORIGINS: 'https://open-survey-builder.vercel.app/',
      ALLOWED_ORIGINS: 'https://open-survey-builder.vercel.app',
    });

    expect(config.allowedOrigins).toEqual(['https://open-survey-builder.vercel.app']);
  });

  it('does not inject localhost defaults in production', () => {
    const config = createConfig({
      DATABASE_URL: 'mysql://db',
      JWT_SECRET: 'this-is-a-long-production-jwt-secret-value',
      NODE_ENV: 'production',
      ALLOWED_ORIGINS: 'https://open-survey-builder.vercel.app',
    });

    expect(config.allowedOrigins).toEqual(['https://open-survey-builder.vercel.app']);
    expect(config.allowedOrigins.some((origin) => origin.includes('localhost'))).toBe(false);
  });

  it('rejects weak placeholder jwt secrets in production', () => {
    expect(() => createConfig({
      PORT: '3001',
      DATABASE_URL: 'mysql://db',
      JWT_SECRET: 'your-super-secret-jwt-key-replace-in-production',
      NODE_ENV: 'production',
    })).toThrow('JWT_SECRET must be at least 32 characters long and not use a known placeholder in production');
  });

  it('prefers UPLOADS_DIR and accepts UPLOAD_DIR as an alias', () => {
    const fromAlias = createConfig({
      DATABASE_URL: 'mysql://db',
      JWT_SECRET: 'this-is-a-long-production-jwt-secret-value',
      UPLOAD_DIR: './uploads-from-alias',
    });
    expect(fromAlias.uploadsDir).toBe('./uploads-from-alias');

    const preferred = createConfig({
      DATABASE_URL: 'mysql://db',
      JWT_SECRET: 'this-is-a-long-production-jwt-secret-value',
      UPLOADS_DIR: './uploads-preferred',
      UPLOAD_DIR: './uploads-from-alias',
    });
    expect(preferred.uploadsDir).toBe('./uploads-preferred');
  });
});
