import bcrypt from 'bcryptjs';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '@prisma/client';

function parseMysqlDatabaseUrl(databaseUrl) {
  const url = new URL(databaseUrl);
  return {
    host: url.hostname,
    port: url.port ? Number(url.port) : 3306,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.replace(/^\//, ''),
    connectionLimit: 2,
  };
}

const email = process.env.ADMIN_BOOTSTRAP_EMAIL || 'local.admin@example.com';
const password = process.env.ADMIN_BOOTSTRAP_PASSWORD;

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is required');
  process.exit(1);
}

if (!password) {
  console.error('ADMIN_BOOTSTRAP_PASSWORD is required');
  process.exit(1);
}

const adapter = new PrismaMariaDb(parseMysqlDatabaseUrl(process.env.DATABASE_URL));
const prisma = new PrismaClient({ adapter });

const passwordHash = await bcrypt.hash(password, 10);
const existing = await prisma.user.findUnique({ where: { email } });

const user = existing
  ? await prisma.user.update({
      where: { email },
      data: {
        passwordHash,
        role: 'admin',
        status: 'approved',
        name: existing.name || 'Local Admin',
      },
      select: { id: true, email: true, role: true, status: true, name: true, passwordHash: true },
    })
  : await prisma.user.create({
      data: {
        email,
        passwordHash,
        name: 'Local Admin',
        role: 'admin',
        status: 'approved',
      },
      select: { id: true, email: true, role: true, status: true, name: true, passwordHash: true },
    });

const bcryptCompareOk = await bcrypt.compare(password, user.passwordHash);

console.log(
  JSON.stringify({
    action: existing ? 'updated' : 'created',
    id: user.id,
    email: user.email,
    role: user.role,
    status: user.status,
    name: user.name,
    passwordHashed: user.passwordHash.startsWith('$2'),
    hashPrefix: user.passwordHash.slice(0, 7),
    bcryptCompareOk,
  }),
);

await prisma.$disconnect();
