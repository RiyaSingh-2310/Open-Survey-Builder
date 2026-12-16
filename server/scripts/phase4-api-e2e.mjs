/**
 * Phase 4 live API E2E against real MySQL (no Prisma mocks).
 * Requires API at API_BASE (default http://127.0.0.1:3001).
 */
const API = (process.env.API_BASE || 'http://127.0.0.1:3001').replace(/\/$/, '');
const results = [];

const record = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};

const req = async (method, path, { token, body, headers } = {}) => {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { status: res.status, data };
};

const stamp = Date.now();
const adminEmail = `admin.phase4.${stamp}@example.test`;
const pendingEmail = `pending.phase4.${stamp}@example.test`;
const password = 'Phase4TestPass123!';

try {
  const health = await req('GET', '/health');
  record('GET /health', health.status === 200 && health.data?.status === 'ok', `status=${health.status}`);

  const regAdmin = await req('POST', '/api/auth/register', {
    body: { email: adminEmail, password, name: 'Phase4 Admin' },
  });
  record(
    'First-user registration',
    regAdmin.status === 201
      && regAdmin.data?.user?.role === 'admin'
      && regAdmin.data?.user?.status === 'approved',
    `status=${regAdmin.status} role=${regAdmin.data?.user?.role} userStatus=${regAdmin.data?.user?.status}`,
  );

  const loginAdmin = await req('POST', '/api/auth/login', {
    body: { email: adminEmail, password },
  });
  const adminToken = loginAdmin.data?.token;
  record('Admin login + JWT', loginAdmin.status === 200 && Boolean(adminToken), `status=${loginAdmin.status}`);

  const regPending = await req('POST', '/api/auth/register', {
    body: { email: pendingEmail, password, name: 'Phase4 Pending' },
  });
  record(
    'Second-user pending registration',
    regPending.status === 201
      && regPending.data?.user?.status === 'pending'
      && regPending.data?.user?.role === 'user',
    `status=${regPending.status} userStatus=${regPending.data?.user?.status}`,
  );

  const loginPending = await req('POST', '/api/auth/login', {
    body: { email: pendingEmail, password },
  });
  record('Pending user login rejected', loginPending.status === 403, `status=${loginPending.status}`);

  const pendingList = await req('GET', '/api/auth/admin/pending', { token: adminToken });
  const pendingId = pendingList.data?.find?.((u) => u.email === pendingEmail)?.id
    || pendingList.data?.[0]?.id;
  record('Admin list pending users', pendingList.status === 200 && Boolean(pendingId), `status=${pendingList.status}`);

  const approve = await req('PUT', `/api/auth/admin/profiles/${pendingId}`, {
    token: adminToken,
    body: { status: 'approved' },
  });
  record('Admin approve pending user', approve.status === 200 || approve.status === 204 || approve.data?.status === 'approved', `status=${approve.status}`);

  const loginApproved = await req('POST', '/api/auth/login', {
    body: { email: pendingEmail, password },
  });
  const userToken = loginApproved.data?.token;
  record('Approved user login', loginApproved.status === 200 && Boolean(userToken), `status=${loginApproved.status}`);

  const createSurvey = await req('POST', '/api/surveys', {
    token: adminToken,
    body: {
      name: 'Phase4 Survey',
      description: 'E2E survey',
      questions: [
        { id: 'q1', type: 'text', text: 'Your name?', required: true },
      ],
    },
  });
  const surveyId = createSurvey.data?.id;
  record('Create survey', createSurvey.status === 201 || createSurvey.status === 200 && Boolean(surveyId), `status=${createSurvey.status} id=${surveyId}`);

  const getSurvey = await req('GET', `/api/surveys/${surveyId}`, { token: adminToken });
  record('Read survey', getSurvey.status === 200 && getSurvey.data?.id === surveyId, `status=${getSurvey.status}`);

  const updateSurvey = await req('PUT', `/api/surveys/${surveyId}`, {
    token: adminToken,
    body: {
      name: 'Phase4 Survey Updated',
      questions: [
        { id: 'q1', type: 'text', text: 'Your name?', required: true },
        { id: 'q2', type: 'text', text: 'Feedback?', required: false },
      ],
    },
  });
  record('Update survey', updateSurvey.status === 200, `status=${updateSurvey.status}`);

  const publish = await req('PUT', `/api/surveys/${surveyId}`, {
    token: adminToken,
    body: { isPublished: true, publicCode: `p4${stamp}` },
  });
  const publicCode = publish.data?.publicCode || `p4${stamp}`;
  record('Publish survey', publish.status === 200 && Boolean(publicCode), `status=${publish.status} code=${publicCode}`);

  const publicGet = await req('GET', `/api/surveys/public/${publicCode}`);
  record('Public survey access', publicGet.status === 200 && publicGet.data?.isPublished !== false, `status=${publicGet.status}`);

  const respond = await req('POST', '/api/surveys/respond', {
    body: {
      surveyId,
      publicCode,
      answers: [{ questionId: 'q1', value: 'Tester' }],
    },
  });
  record('Public response submission', respond.status === 200 || respond.status === 201, `status=${respond.status}`);

  const responses = await req('GET', `/api/surveys/${surveyId}/responses`, { token: adminToken });
  const responseCount = Array.isArray(responses.data) ? responses.data.length : responses.data?.responses?.length;
  record('List responses (owner)', responses.status === 200 && Number(responseCount) >= 1, `status=${responses.status} count=${responseCount}`);

  const team = await req('POST', '/api/teams', {
    token: adminToken,
    body: { name: `Phase4 Team ${stamp}`, description: 'e2e' },
  });
  const teamId = team.data?.id || team.data?.team?.id;
  record('Create team', (team.status === 200 || team.status === 201) && Boolean(teamId), `status=${team.status} id=${teamId}`);

  const members = await req('GET', `/api/teams/${teamId}/members`, { token: adminToken });
  record('List team members', members.status === 200, `status=${members.status}`);

  const forbidden = await req('PUT', `/api/surveys/${surveyId}`, {
    token: userToken,
    body: { name: 'Hijack attempt' },
  });
  record(
    'Ownership restriction (non-owner update)',
    forbidden.status === 403 || forbidden.status === 401 || forbidden.status === 404,
    `status=${forbidden.status}`,
  );

  const del = await req('DELETE', `/api/surveys/${surveyId}`, { token: adminToken });
  record('Delete survey', del.status === 200 || del.status === 204, `status=${del.status}`);
} catch (error) {
  record('Unhandled E2E error', false, String(error));
}

const failed = results.filter((r) => !r.ok);
console.log('\n--- SUMMARY ---');
console.log(`Passed: ${results.filter((r) => r.ok).length}/${results.length}`);
if (failed.length) {
  console.log('Failures:');
  failed.forEach((f) => console.log(` - ${f.name}: ${f.detail}`));
  process.exitCode = 1;
} else {
  console.log('PHASE4_API_E2E_PASS');
}
