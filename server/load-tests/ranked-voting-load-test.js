import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

const errorRate = new Rate('errors');

// Ranked voting load test
export const options = {
  stages: [
    { duration: '30s', target: 30 },
    { duration: '1m', target: 60 },
    { duration: '2m', target: 60 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<800'],
    errors: ['rate<0.1'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export default function () {
  const email = `voter${Math.floor(Math.random() * 100)}@hospital.com`;

  // Login
  const loginRes = http.post(`${BASE_URL}/api/auth/login`, JSON.stringify({
    email,
    password: 'password123',
  }), {
    headers: { 'Content-Type': 'application/json' },
  });

  if (loginRes.status !== 200) {
    errorRate.add(1);
    sleep(1);
    return;
  }

  const token = loginRes.json('token');
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  };

  // Get ranked elections
  const electionsRes = http.get(
    `${BASE_URL}/api/elections?status=active&votingType=RANKED_CHOICE`,
    { headers }
  );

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
          const positionId = candidates[0].positionId;

          // Create ranked ballot (rank 3 random candidates)
          const shuffled = candidates
            .filter(c => c.positionId === positionId)
            .sort(() => Math.random() - 0.5)
            .slice(0, 3);

          const rankings = shuffled.map((c, index) => ({
            candidateId: c.id,
            rank: index + 1,
          }));

          // Submit ranked vote
          const voteRes = http.post(`${BASE_URL}/api/votes/ranked`, JSON.stringify({
            electionId,
            positionId,
            rankings,
          }), {
            headers,
          });

          check(voteRes, {
            'ranked vote accepted': (r) => r.status === 200 || r.status === 400,
          }) || errorRate.add(1);

          sleep(1);

          // Get ranked results
          const resultsRes = http.get(
            `${BASE_URL}/api/votes/ranked-results?electionId=${electionId}&positionId=${positionId}`,
            { headers }
          );

          check(resultsRes, {
            'ranked results fetched': (r) => r.status === 200,
          }) || errorRate.add(1);
        }
      }
    }
  }

  sleep(Math.random() * 2);
}
