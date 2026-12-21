import json, sys, urllib.request, urllib.error

import os
BASE = os.environ.get('PROBE_BASE', 'http://localhost:3011/api')
CODE = '0kG4QaGRMVs'


def call(method, path, body=None, headers=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(BASE + path, data=data, method=method)
    req.add_header('Content-Type', 'application/json')
    for k, v in (headers or {}).items():
        req.add_header(k, v)
    try:
        with urllib.request.urlopen(req) as r:
            raw = r.read().decode()
            return r.status, (json.loads(raw) if raw else {})
    except urllib.error.HTTPError as e:
        raw = e.read().decode()
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, {'raw': raw[:120]}


pub = call('GET', '/surveys/public/' + CODE)[1]
SID = pub['id']
Q = {q['text'].split(':')[0].split(' ')[0]: q for q in pub['questions'] if q.get('type') != 'content'}
opt = lambda q, t: next(o['id'] for o in q['options'] if o['text'] == t)
ROUTE, NUM, MULTI, HID, TARGET = Q['ROUTE'], Q['NUM'], Q['MULTI'], Q['HIDDEN-REQUIRED'] if 'HIDDEN-REQUIRED' in Q else Q['HIDDEN-REQUIRED:'], Q['TARGET']
FINAL = Q['FINAL']
NORMAL, SKIP, OUT = opt(ROUTE, 'Normal'), opt(ROUTE, 'Skip to the final questions'), opt(ROUTE, 'Screen me out')
BUS, WALK = opt(MULTI, 'Bus'), opt(MULTI, 'Walk')


def session():
    st, j = call('POST', '/surveys/%s/response-session' % SID, {})
    return j['responseId'], j['sessionToken']


def submit(label, answers, **extra):
    rid, tok = session()
    body = {'surveyId': SID, 'responseId': rid, 'sessionToken': tok, 'answers': answers, 'metadata': {}}
    body.update(extra)
    st, j = call('POST', '/surveys/respond', body, {'x-response-session-token': tok})
    stored = None
    if st in (200, 201):
        g, gj = call('GET', '/surveys/respond/session/' + rid, None, {'x-response-session-token': tok})
        ans = (gj.get('response') or gj).get('answers') if isinstance(gj, dict) else None
        if isinstance(ans, list):
            stored = [a.get('questionId', '')[:8] for a in ans]
    return {'case': label, 'stored': stored, 'status': st, 'code': j.get('code'), 'message': (j.get('message') or '')[:70], 'rid': rid[:8], 'issues': [i.get('questionId', '')[:8] + ':' + i.get('message', '') for i in (j.get('issues') or [])][:4]}


cases = []
A = lambda qid, v: {'questionId': qid, 'value': v}
run = lambda *a, **k: cases.append(submit(*a, **k))

def run(*a, **k):
    cases.append(submit(*a, **k))

def g1():
    run('V01 valid normal path', [A(ROUTE['id'], NORMAL), A(NUM['id'], '20'), A(MULTI['id'], [BUS])])
    run('V02 valid skip path (NUM/MULTI/HIDDEN skipped)', [A(ROUTE['id'], SKIP), A(TARGET['id'], 'reached')])
    run('V03 valid walk path with hidden-required shown', [A(ROUTE['id'], NORMAL), A(NUM['id'], '20'), A(MULTI['id'], [WALK]), A(HID['id'], 'walking'), A(TARGET['id'], 'walked')])
    run('R01 required NUM missing', [A(ROUTE['id'], NORMAL)])
    run('R02 required ROUTE missing', [A(NUM['id'], '20')])
    run('R03 empty answers []', [])
    run('R04 required NUM blank string', [A(ROUTE['id'], NORMAL), A(NUM['id'], '   ')])
    run('R05 hidden-required shown (walk) but missing', [A(ROUTE['id'], NORMAL), A(NUM['id'], '20'), A(MULTI['id'], [WALK])])
    pass
def g2():
    run('H01 hidden question answered (HIDDEN-REQUIRED with bus)', [A(ROUTE['id'], NORMAL), A(NUM['id'], '20'), A(MULTI['id'], [BUS]), A(HID['id'], 'smuggled')])
    run('S01 skipped-page answers injected (skip path + NUM)', [A(ROUTE['id'], SKIP), A(TARGET['id'], 'reached'), A(NUM['id'], '33'), A(MULTI['id'], [BUS])])
    run('S02 skip path but target missing (required)', [A(ROUTE['id'], SKIP)])
    run('F01 number format invalid', [A(ROUTE['id'], NORMAL), A(NUM['id'], 'abc')])
    run('F02 unknown question id', [A(ROUTE['id'], NORMAL), A(NUM['id'], '20'), A(MULTI['id'], [BUS]), A('does-not-exist', 'x')])
    run('F03 answers is a string', 'not-an-array')
    run('F04 entry without questionId', [{'value': 'x'}])
    run('F05 object value of unknown shape', [A(ROUTE['id'], NORMAL), A(NUM['id'], '20'), A(FINAL['id'], {'evil': {'a': 1}})])
    run('F06 duplicate answers for one question (last wins)', [A(ROUTE['id'], NORMAL), A(NUM['id'], '10'), A(NUM['id'], '20'), A(MULTI['id'], [BUS])])
    pass
def g3():
    run('T01 normal submit with answers that must terminate', [A(ROUTE['id'], OUT)])
    run('T02 claim terminated without matching rule', [A(ROUTE['id'], NORMAL), A(NUM['id'], '20')], submissionMode='terminated')

    # malformed envelope (no session needed)
    st, j = call('POST', '/surveys/respond', {'surveyId': 12345, 'answers': []})
    cases.append({'case': 'E01 surveyId is a number', 'status': st, 'code': j.get('code'), 'message': (j.get('message') or '')[:70]})
    st, j = call('POST', '/surveys/respond', {'surveyId': SID, 'responseId': {'$ne': ''}, 'answers': []})
    cases.append({'case': 'E02 responseId is an object', 'status': st, 'code': j.get('code'), 'message': (j.get('message') or '')[:70]})
    st, j = call('POST', '/surveys/respond', {'surveyId': 'nope', 'answers': []})
    cases.append({'case': 'E03 unknown survey', 'status': st, 'code': j.get('code'), 'message': (j.get('message') or '')[:70]})

    # cross-session: token of response A used on response B
    ridA, tokA = session()
    ridB, tokB = session()
    st, j = call('POST', '/surveys/respond', {'surveyId': SID, 'responseId': ridB, 'sessionToken': tokA, 'answers': [A(ROUTE['id'], NORMAL), A(NUM['id'], '20')]}, {'x-response-session-token': tokA})
    cases.append({'case': 'A01 session token of another response', 'status': st, 'code': j.get('code'), 'message': (j.get('message') or '')[:70]})
    st, j = call('GET', '/surveys/respond/session/' + ridB, None, {'x-response-session-token': tokA})
    cases.append({'case': 'A02 read another response session', 'status': st, 'message': (j.get('message') or '')[:70]})
    st, j = call('GET', '/surveys/respond/session/' + ridB)
    cases.append({'case': 'A03 read response session without token', 'status': st, 'message': (j.get('message') or '')[:70]})
    st, j = call('POST', '/surveys/respond', {'surveyId': SID, 'responseId': ridB, 'answers': [A(ROUTE['id'], NORMAL), A(NUM['id'], '20')]})
    cases.append({'case': 'A04 submit someone else response without token', 'status': st, 'code': j.get('code'), 'message': (j.get('message') or '')[:70]})

    # unauthenticated owner endpoints
    for ep, m in [('/surveys', 'GET'), ('/surveys/' + SID, 'GET'), ('/surveys/' + SID + '/responses', 'GET'), ('/surveys/' + SID + '/insights', 'GET'), ('/surveys/' + SID + '/responses', 'DELETE'), ('/auth/export', 'GET')]:
        st, j = call(m, ep)
        cases.append({'case': 'U %s %s (no token)' % (m, ep.replace(SID, '<id>')), 'status': st})
    # token of a response session used as a user token
    st, j = call('GET', '/auth/profile', None, {'Authorization': 'Bearer ' + tokA})
    cases.append({'case': 'U response-session token used as Bearer (profile)', 'status': st, 'message': (j.get('message') or '')[:50]})
    st, j = call('GET', '/surveys/' + SID + '/responses', None, {'Authorization': 'Bearer ' + tokA})
    cases.append({'case': 'U response-session token used as Bearer (responses)', 'status': st})


    pass
G = sys.argv[2]
{'1': g1, '2': g2, '3': g3}[G]()
json.dump(cases, open(sys.argv[1], 'w'), indent=1)
for c in cases:
    print(c['status'], c.get('code') or '', '|', c['case'], '|', c.get('message', ''), c.get('issues') or '', ('stored=%s' % c['stored']) if c.get('stored') is not None else '')
