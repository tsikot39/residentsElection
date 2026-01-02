# Load Testing Guide

This directory contains k6 load tests for the Residents Election application.

## Prerequisites

Install k6:
```bash
npm install -g k6
```

## Running Tests

### Basic Vote Load Test
Simulates normal voting load (20-100 concurrent users):
```bash
k6 run vote-load-test.js
```

### Stress Test
High-load stress test (100-500 concurrent users):
```bash
k6 run stress-test.js
```

### Ranked Voting Load Test
Tests ranked-choice voting specifically:
```bash
k6 run ranked-voting-load-test.js
```

## Custom Configuration

Set custom base URL:
```bash
k6 run -e BASE_URL=https://your-api.com vote-load-test.js
```

## Test Scenarios

### vote-load-test.js
- **Duration**: ~6 minutes
- **Users**: 20 → 50 → 100 concurrent
- **Tests**: Login, elections, voting, results
- **Thresholds**: 
  - 95% of requests < 500ms
  - Error rate < 10%

### stress-test.js
- **Duration**: ~13 minutes
- **Users**: 100 → 200 → 500 concurrent
- **Mix**: 50% reads, 40% voting, 10% admin
- **Thresholds**:
  - 95% of requests < 1s
  - 99% of requests < 2s
  - Error rate < 15%

### ranked-voting-load-test.js
- **Duration**: ~4 minutes
- **Users**: 30 → 60 concurrent
- **Tests**: Ranked ballot submission, IRV results
- **Thresholds**:
  - 95% of requests < 800ms
  - Error rate < 10%

## Interpreting Results

k6 provides detailed metrics:
- **http_req_duration**: Request response time (p95, p99)
- **http_reqs**: Total requests per second
- **errors**: Custom error rate
- **vus**: Virtual users (concurrent)

### Good Performance Indicators
✅ p95 < 500ms for normal load
✅ p95 < 1s for stress load
✅ Error rate < 5%
✅ No significant memory leaks

### Warning Signs
⚠️ p95 > 1s consistently
⚠️ Error rate > 10%
⚠️ Increasing response times over duration
⚠️ Database connection pool exhaustion

## Optimization Tips

If tests show performance issues:

1. **Database**:
   - Add indexes on frequently queried columns
   - Optimize N+1 queries
   - Use connection pooling
   - Consider read replicas

2. **API**:
   - Enable response caching
   - Implement rate limiting
   - Use CDN for static assets
   - Optimize database queries

3. **Infrastructure**:
   - Scale horizontally (multiple server instances)
   - Use load balancer
   - Increase database resources
   - Consider Redis for session storage

## Sample Output

```
scenarios: (100.00%) 1 scenario, 100 max VUs, 6m30s max duration
default: Up to 100 looping VUs for 6m0s over 5 stages

✓ login successful
✓ elections fetched
✓ vote cast or already voted
✓ results fetched

checks.........................: 98.45% ✓ 12345  ✗ 195
data_received..................: 4.5 MB 750 KB/s
data_sent......................: 2.1 MB 350 KB/s
errors.........................: 1.55%  ✓ 195    ✗ 12345
http_req_duration..............: avg=245ms min=45ms med=210ms max=890ms p(95)=420ms p(99)=650ms
http_reqs......................: 12540  209/s
```

## CI/CD Integration

Add to GitHub Actions:
```yaml
- name: Load Test
  run: |
    npm install -g k6
    k6 run --quiet server/load-tests/vote-load-test.js
```
