import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import PrismaPkg from '@prisma/client';
import { config } from './config.js';
import { parseMysqlDatabaseUrl } from './lib/mysql-url.js';

const { PrismaClient } = PrismaPkg;

const adapter = new PrismaMariaDb(parseMysqlDatabaseUrl(config.databaseUrl));

export const prisma = new PrismaClient({ adapter });
