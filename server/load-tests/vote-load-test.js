import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

const errorRate = new Rate('errors');

// Test configuration
export const options = {
  stages: [
    { duration: '30s', target: 20 },  // Ramp up to 20 users over 30s
    { duration: '1m', target: 50 },   // Ramp up to 50 users over 1m
    { duration: '2m', target: 50 },   // Stay at 50 users for 2m
    { duration: '30s', target: 100 }, // Spike to 100 users
    { duration: '1m', target: 100 },  // Hold at 100 users
    { duration: '30s', target: 0 },   // Ramp down to 0
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests must complete below 500ms
    errors: ['rate<0.1'],             // Error rate must be below 10%
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

// Test data
const users = [
  { email: 'john.doe@hospital.com', password: 'password123' },
  { email: 'jane.smith@hospital.com', password: 'password123' },
  { email: 'bob.wilson@hospital.com', password: 'password123' },
];

export default function () {
  // Select random user
  const user = users[Math.floor(Math.random() * users.length)];

  // Login
  const loginRes = http.post(`${BASE_URL}/api/auth/login`, JSON.stringify({
    email: user.email,
    password: user.password,
  }), {
    headers: { 'Content-Type': 'application/json' },
  });

  const loginSuccess = check(loginRes, {
    'login successful': (r) => r.status === 200,
    'got token': (r) => r.json('token') !== undefined,
  });

  if (!loginSuccess) {
    errorRate.add(1);
    sleep(1);
    return;
  }

  const token = loginRes.json('token');
  const authHeaders = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  };

  // Get active elections
  const electionsRes = http.get(`${BASE_URL}/api/elections?status=active`, {
    headers: authHeaders,
  });

  check(electionsRes, {
    'elections fetched': (r) => r.status === 200,
  }) || errorRate.add(1);

  sleep(1);

  // Get election details
  if (electionsRes.status === 200) {
    const elections = electionsRes.json();
    
    if (elections.length > 0) {
      const electionId = elections[0].id;

      // Get positions for election
      const positionsRes = http.get(
        `${BASE_URL}/api/elections/${electionId}/positions`,
        { headers: authHeaders }
      );

      check(positionsRes, {
        'positions fetched': (r) => r.status === 200,
      }) || errorRate.add(1);

      sleep(1);

      // Get candidates
      const candidatesRes = http.get(
        `${BASE_URL}/api/elections/${electionId}/candidates`,
        { headers: authHeaders }
      );

      check(candidatesRes, {
        'candidates fetched': (r) => r.status === 200,
      }) || errorRate.add(1);

      sleep(1);

      // Cast vote (if user hasn't voted already)
      if (positionsRes.status === 200 && candidatesRes.status === 200) {
        const positions = positionsRes.json();
        const candidates = candidatesRes.json();

        if (positions.length > 0 && candidates.length > 0) {
          const position = positions[0];
          const candidate = candidates.find(c => c.positionId === position.id);

          if (candidate) {
            const voteRes = http.post(`${BASE_URL}/api/votes`, JSON.stringify({
              electionId,
              positionId: position.id,
              candidateId: candidate.id,
            }), {
              headers: authHeaders,
            });

            check(voteRes, {
              'vote cast or already voted': (r) => r.status === 200 || r.status === 400,
            }) || errorRate.add(1);
          }
        }
      }

      sleep(1);

      // Get results
      const resultsRes = http.get(
        `${BASE_URL}/api/elections/${electionId}/results`,
        { headers: authHeaders }
      );

      check(resultsRes, {
        'results fetched': (r) => r.status === 200,
      }) || errorRate.add(1);
    }
  }

  sleep(Math.random() * 3); // Random wait 0-3s between iterations
}
