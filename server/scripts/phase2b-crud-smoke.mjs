/**
 * Phase 2B isolated MySQL CRUD smoke test.
 * Requires DATABASE_URL pointing at an empty/test MySQL database.
 * Does not hardcode credentials.
 */
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import PrismaPkg from '@prisma/client';
import { parseMysqlDatabaseUrl } from './mysql-url.mjs';

const { PrismaClient } = PrismaPkg;

const databaseUrl = process.env.DATABASE_URL?.trim();
if (!databaseUrl) {
  throw new Error('DATABASE_URL is required');
}

const adapter = new PrismaMariaDb(parseMysqlDatabaseUrl(databaseUrl));
const prisma = new PrismaClient({ adapter });

const assert = (condition, message) => {
  if (!condition) {
    throw new Error(message);
  }
};

try {
  const email = `phase2b-${Date.now()}@example.test`;

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash: 'hash',
      name: 'Phase2B User',
      status: 'approved',
      role: 'user',
    },
  });
  assert(user.id && user.createdAt && user.updatedAt, 'User timestamps/id missing');

  const team = await prisma.team.create({
    data: {
      name: 'Phase2B Team',
      description: null,
      members: {
        create: { userId: user.id, role: 'owner' },
      },
    },
    include: { members: true },
  });
  assert(team.members.length === 1, 'Team member relation failed');

  const folder = await prisma.folder.create({
    data: {
      name: 'Phase2B Folder',
      userId: user.id,
      teamId: team.id,
      order: 1,
    },
  });

  const survey = await prisma.survey.create({
    data: {
      name: 'Phase2B Survey',
      description: 'desc',
      questions: [{ id: 'q1', type: 'text', text: 'Hello' }],
      appearance: { theme: 'light' },
      settings: null,
      publicCode: `p2b${Date.now()}`,
      isPublished: true,
      userId: user.id,
      teamId: team.id,
      folderId: folder.id,
      welcomeMessage: 'Welcome long text',
    },
  });
  assert(Array.isArray(survey.questions), 'Survey questions JSON not array');
  assert(survey.appearance?.theme === 'light', 'Survey appearance JSON failed');
  assert(survey.settings === null, 'Nullable settings should be null');

  const response = await prisma.surveyResponse.create({
    data: {
      surveyId: survey.id,
      participantId: user.id,
      participantEmail: email,
      answers: [{ questionId: 'q1', value: 'ok' }],
      metadata: { source: 'phase2b' },
      status: 'submitted',
    },
  });
  assert(Array.isArray(response.answers), 'Response answers JSON failed');
  assert(response.metadata?.source === 'phase2b', 'Response metadata JSON failed');

  const withRelations = await prisma.survey.findUnique({
    where: { id: survey.id },
    include: {
      folder: true,
      team: true,
      user: true,
      responses: true,
    },
  });
  assert(withRelations?.folder?.id === folder.id, 'Survey→Folder relation failed');
  assert(withRelations?.team?.id === team.id, 'Survey→Team relation failed');
  assert(withRelations?.user?.id === user.id, 'Survey→User relation failed');
  assert(withRelations?.responses?.length === 1, 'Survey→Responses relation failed');

  let uniqueHit = false;
  try {
    await prisma.user.create({
      data: { email, passwordHash: 'x', status: 'pending', role: 'user' },
    });
  } catch {
    uniqueHit = true;
  }
  assert(uniqueHit, 'Unique email constraint did not fire');

  await prisma.surveyResponse.delete({ where: { id: response.id } });
  await prisma.survey.delete({ where: { id: survey.id } });
  await prisma.folder.delete({ where: { id: folder.id } });
  await prisma.team.delete({ where: { id: team.id } });
  await prisma.user.delete({ where: { id: user.id } });

  console.log('PHASE2B_CRUD_SMOKE_PASS');
} catch (error) {
  console.error('PHASE2B_CRUD_SMOKE_FAIL', error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
