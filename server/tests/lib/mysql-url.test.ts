import { describe, expect, it } from 'vitest';
import { parseMysqlDatabaseUrl } from '../../src/lib/mysql-url.js';

describe('parseMysqlDatabaseUrl', () => {
  it('parses a standard mysql connection string', () => {
    const config = parseMysqlDatabaseUrl(
      'mysql://survey:secret@db.example.com:3307/open_survey?connection_limit=10',
    );

    expect(config).toEqual({
      host: 'db.example.com',
      port: 3307,
      user: 'survey',
      password: 'secret',
      database: 'open_survey',
      connectionLimit: 10,
    });
  });

  it('defaults port and connection limit', () => {
    const config = parseMysqlDatabaseUrl('mysql://user:pass@localhost/app');

    expect(config.port).toBe(3306);
    expect(config.connectionLimit).toBe(5);
  });

  it('rejects non-mysql protocols', () => {
    expect(() => parseMysqlDatabaseUrl('postgresql://user:pass@localhost:5432/db')).toThrow(
      'DATABASE_URL must use the mysql:// protocol',
    );
  });
});
