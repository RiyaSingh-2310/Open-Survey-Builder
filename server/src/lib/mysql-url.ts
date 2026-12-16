export type MysqlConnectionConfig = {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  connectionLimit: number;
  ssl?: boolean | { rejectUnauthorized: boolean };
};

/**
 * Parse a mysql:// DATABASE_URL into options for @prisma/adapter-mariadb.
 * Supports query params: connection_limit, sslaccept=strict|accept_invalid_certs
 * Keep in sync with server/scripts/mysql-url.mjs
 */
export const parseMysqlDatabaseUrl = (
  databaseUrl: string,
  connectionLimit = 5,
): MysqlConnectionConfig => {
  let parsed: URL;

  try {
    parsed = new URL(databaseUrl);
  } catch {
    throw new Error('DATABASE_URL must be a valid mysql:// connection string');
  }

  if (parsed.protocol !== 'mysql:' && parsed.protocol !== 'mysql2:') {
    throw new Error('DATABASE_URL must use the mysql:// protocol');
  }

  const database = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
  if (!database) {
    throw new Error('DATABASE_URL must include a database name');
  }

  const limitParam = parsed.searchParams.get('connection_limit');
  const parsedLimit = limitParam ? Number.parseInt(limitParam, 10) : connectionLimit;
  const sslaccept = parsed.searchParams.get('sslaccept');

  const config: MysqlConnectionConfig = {
    host: parsed.hostname || 'localhost',
    port: parsed.port ? Number.parseInt(parsed.port, 10) : 3306,
    user: decodeURIComponent(parsed.username || ''),
    password: decodeURIComponent(parsed.password || ''),
    database,
    connectionLimit: Number.isFinite(parsedLimit) && parsedLimit > 0 ? parsedLimit : connectionLimit,
  };

  if (sslaccept === 'strict') {
    config.ssl = { rejectUnauthorized: true };
  } else if (sslaccept === 'accept_invalid_certs') {
    config.ssl = { rejectUnauthorized: false };
  } else if (parsed.searchParams.get('ssl') === 'true') {
    config.ssl = true;
  }

  return config;
};
