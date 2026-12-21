#!/usr/bin/env python3
"""Real-HTTP probe of the Phase 5 public rate limits against a LOCAL API (default http://localhost:3011).

Uses a non-existent public code so the handler answers 404 and nothing is written to the database;
only the limiter is exercised. Never point this at production.
Usage: python3 rate_limit_probe.py [base_url]
"""
import json, sys, urllib.request, urllib.error, collections

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3011').rstrip('/')
if 'vercel.app' in BASE or 'railway.app' in BASE:
    sys.exit('refusing to probe a hosted environment')

def post(path, body, xff):
    req = urllib.request.Request(BASE + path, data=json.dumps(body).encode(), method='POST',
                                 headers={'Content-Type': 'application/json', 'X-Forwarded-For': xff})
    try:
        with urllib.request.urlopen(req) as r:
            return r.status, dict(r.headers)
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers)

def insight(sess, xff, code='zzzzzzzzzzz'):
    return post(f'/api/surveys/public/{code}/insights', {'sessionId': sess, 'eventType': 'form_view'}, xff)

out = {}
c = collections.Counter()
# 1. Shared network: 50 respondents behind ONE address, 10 insight events each (=500 requests).
for r in range(50):
    for _ in range(10):
        c[insight(f'class-{r}', '203.0.113.50')[0]] += 1
out['shared_network_50_respondents_x_10_events'] = dict(c)

# 2. One session flooding: 125 events from the same session id.
c = collections.Counter(insight('flood-session', '203.0.113.51')[0] for _ in range(125))
out['single_session_flood_125'] = dict(c)
st, h = insight('another-session', '203.0.113.51')
out['other_session_same_ip_after_flood'] = st

# 3. Spoofing: a client sending extra leading X-Forwarded-For entries must not change its bucket.
# (IP-keyed endpoint: if the leading entries chose the bucket, 'remaining' would not count down.)
rem = [post('/api/surveys/public/spoofcheck1/access', {'password': 'x'}, f'{lead}, 203.0.113.60')[1].get('RateLimit-Remaining')
       for lead in ('1.1.1.1', '9.9.9.9', '5.5.5.5')]
out['spoof_unlock_remaining_counts_down_for_same_real_ip'] = rem

# 4. Brute force: the password-unlock endpoint stays strict (10 / 15 min per IP + form).
c = collections.Counter(post('/api/surveys/public/zzzzzzzzzzz/access', {'password': 'x'}, '203.0.113.70')[0] for _ in range(12))
out['unlock_12_attempts_same_form'] = dict(c)
out['unlock_other_form'] = post('/api/surveys/public/yyyyyyyyyyy/access', {'password': 'x'}, '203.0.113.70')[0]
print(json.dumps(out, indent=2, sort_keys=True))
