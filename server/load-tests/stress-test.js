import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

const errorRate = new Rate('errors');

// Stress test configuration - high load
export const options = {
  stages: [
    { duration: '1m', target: 100 },  // Ramp to 100 users
    { duration: '3m', target: 200 },  // Ramp to 200 users
    { duration: '5m', target: 200 },  // Maintain 200 users
    { duration: '1m', target: 500 },  // Spike to 500 users
    { duration: '2m', target: 500 },  // Hold spike
    { duration: '1m', target: 0 },    // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<1000'], // 95% under 1s
    http_req_duration: ['p(99)<2000'], // 99% under 2s
    errors: ['rate<0.15'],             // Accept up to 15% errors under stress
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export default function () {
  // Simulate concurrent voting scenario
  const scenario = Math.random();

  if (scenario < 0.5) {
    // 50% - Read-heavy: Browse elections and results
    testReadOperations();
  } else if (scenario < 0.9) {
    // 40% - Write-heavy: Login and vote
    testVoting();
  } else {
    // 10% - Admin operations
    testAdminOperations();
  }

  sleep(Math.random() * 2);
}

function testReadOperations() {
  // Public endpoints - no auth needed
  const electionsRes = http.get(`${BASE_URL}/api/elections?status=active`);
  
  check(electionsRes, {
    'elections loaded': (r) => r.status === 200,
  }) || errorRate.add(1);

  if (electionsRes.status === 200) {
    const elections = electionsRes.json();
    
    if (elections.length > 0) {
      // Get results for first election
      const resultsRes = http.get(
        `${BASE_URL}/api/elections/${elections[0].id}/results`
      );

      check(resultsRes, {
        'results loaded': (r) => r.status === 200,
      }) || errorRate.add(1);
    }
  }
}

function testVoting() {
  const email = `voter${Math.floor(Math.random() * 1000)}@hospital.com`;

  // Login
  const loginRes = http.post(`${BASE_URL}/api/auth/login`, JSON.stringify({
    email,
    password: 'password123',
  }), {
    headers: { 'Content-Type': 'application/json' },
  });

  if (loginRes.status === 200) {
    const token = loginRes.json('token');
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    };

    // Get elections
    const electionsRes = http.get(`${BASE_URL}/api/elections?status=active`, {
      headers,
    });

    if (electionsRes.status === 200) {
      const elections = electionsRes.json();
      
      if (elections.length > 0) {
        const electionId = elections[0].id;

        // Get candidates
        const candidatesRes = http.get(
          `${BASE_URL}/api/elections/${electionId}/candidates`,
          { headers }
        );

        if (candidatesRes.status === 200) {
          const candidates = candidatesRes.json();
          
          if (candidates.length > 0) {
            // Cast vote
            const voteRes = http.post(`${BASE_URL}/api/votes`, JSON.stringify({
              electionId,
              positionId: candidates[0].positionId,
              candidateId: candidates[0].id,
            }), {
              headers,
            });

            check(voteRes, {
              'vote processed': (r) => r.status === 200 || r.status === 400,
            }) || errorRate.add(1);
          }
        }
      }
    }
  } else {
    errorRate.add(1);
  }
}

function testAdminOperations() {
  // Admin login
  const loginRes = http.post(`${BASE_URL}/api/auth/login`, JSON.stringify({
    email: 'admin@hospital.com',
    password: 'admin123',
  }), {
    headers: { 'Content-Type': 'application/json' },
  });

  if (loginRes.status === 200) {
    const token = loginRes.json('token');
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    };

    // Get analytics
    const analyticsRes = http.get(`${BASE_URL}/api/admin/analytics`, {
      headers,
    });

    check(analyticsRes, {
      'analytics loaded': (r) => r.status === 200,
    }) || errorRate.add(1);

    // Get audit logs
    const logsRes = http.get(`${BASE_URL}/api/admin/audit-logs`, {
      headers,
    });

    check(logsRes, {
      'logs loaded': (r) => r.status === 200,
    }) || errorRate.add(1);
  } else {
    errorRate.add(1);
  }
}
