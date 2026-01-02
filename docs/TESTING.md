# Testing Documentation

## Overview

This project implements **comprehensive testing** at multiple levels following industry best practices:

1. **Unit Tests** - Test individual functions and utilities in isolation
2. **Integration Tests** - Test API endpoints with database
3. **Component Tests** - Test React components
4. **E2E Tests** - Test complete user workflows
5. **Load Tests** - Test performance under load

## Test Pyramid

```
         /\
        /  \  E2E Tests (40+ scenarios)
       /    \
      /------\ Component Tests (React Testing Library)
     /        \
    /----------\ Integration Tests (API + DB)
   /            \
  /--------------\ Unit Tests (Business Logic)
 /________________\
```

## 1. Unit Tests

**Location**: `server/src/**/*.test.ts`  
**Framework**: Vitest  
**Coverage**: Business logic, utilities, validation

### Running Unit Tests

```bash
cd server
npm test                    # Run all tests
npm run test:ui             # Interactive UI
npm run test:coverage       # Generate coverage report
npm run test:unit           # Run only unit tests
```

### Examples

- [rankedVoting.test.ts](server/src/utils/rankedVoting.test.ts) - IRV algorithm, ballot validation
- Test factories for generating test data
- Mock database helpers

### Best Practices

- **AAA Pattern**: Arrange, Act, Assert
- **Test Factories**: Use factories for consistent test data
- **Isolation**: Each test is independent
- **Fast**: No database or network calls

```typescript
// Example unit test
it('should validate ranked ballot correctly', () => {
  // Arrange
  const ballot = [
    { candidateId: '1', rank: 1 },
    { candidateId: '2', rank: 2 },
  ];
  const candidates = ['1', '2', '3'];
  
  // Act
  const result = validateRankedBallot(ballot, candidates, 3);
  
  // Assert
  expect(result.isValid).toBe(true);
});
```

## 2. Integration Tests

**Location**: `server/src/routes/**/*.integration.test.ts`  
**Framework**: Vitest + Fastify inject  
**Coverage**: API endpoints with real database

### Running Integration Tests

```bash
cd server
npm run test:integration   # Run only integration tests
```

### Test Files

- [auth.integration.test.ts](server/src/routes/auth.integration.test.ts) - Authentication flows
- [votes.integration.test.ts](server/src/routes/votes.integration.test.ts) - Voting operations

### Features

- **Real Database**: Tests use actual PostgreSQL
- **Transaction Rollback**: Clean state between tests
- **Full Request/Response**: Test complete HTTP lifecycle
- **Authentication**: Test JWT and role-based access

```typescript
// Example integration test
it('should register a new user successfully', async () => {
  // Arrange
  const userData = {
    email: 'newuser@hospital.com',
    password: 'SecurePass123!',
    name: 'New User',
  };

  // Act
  const response = await app.inject({
    method: 'POST',
    url: '/api/auth/register',
    payload: userData,
  });

  // Assert
  expect(response.statusCode).toBe(200);
  expect(response.json()).toHaveProperty('token');
  
  // Verify in database
  const user = await prisma.user.findUnique({
    where: { email: userData.email },
  });
  expect(user).toBeTruthy();
});
```

## 3. Component Tests

**Location**: `client/src/**/*.test.tsx`  
**Framework**: Vitest + React Testing Library  
**Coverage**: React components, user interactions

### Running Component Tests

```bash
cd client
npm test                    # Run all component tests
npm run test:ui             # Interactive UI
npm run test:coverage       # Coverage report
```

### Test Files

- [LoginPage.test.tsx](client/src/pages/LoginPage.test.tsx) - Login form validation
- [VoteCard.test.tsx](client/src/components/VoteCard.test.tsx) - Candidate card interactions

### Best Practices

- **User-Centric**: Test from user perspective
- **Accessibility**: Use semantic queries (getByRole, getByLabelText)
- **No Implementation Details**: Don't test internal state
- **Async Handling**: Use waitFor for async updates

```typescript
// Example component test
it('should call onVote when vote button is clicked', () => {
  // Arrange
  const onVoteMock = vi.fn();
  render(<VoteCard candidate={mockCandidate} onVote={onVoteMock} />);

  // Act
  const voteButton = screen.getByRole('button', { name: /vote/i });
  fireEvent.click(voteButton);

  // Assert
  expect(onVoteMock).toHaveBeenCalledWith(mockCandidate.id);
});
```

## 4. End-to-End Tests

**Location**: `client/e2e/**/*.spec.ts`  
**Framework**: Playwright  
**Coverage**: Complete user journeys

### Running E2E Tests

```bash
cd client
npm run test:e2e            # Run all E2E tests
npm run test:e2e:ui         # Debug with UI
npm run test:e2e:report     # View HTML report
```

### Test Files

- [main.spec.ts](client/e2e/main.spec.ts) - Auth, voting, admin flows
- [ranked-voting.spec.ts](client/e2e/ranked-voting.spec.ts) - Ranked-choice voting

### Features

- **Cross-Browser**: Chrome, Firefox, Safari, Mobile
- **Visual Regression**: Screenshots on failure
- **Network Mocking**: Control API responses
- **Auto-Retry**: Retry flaky tests

```typescript
// Example E2E test
test('should allow user to vote', async ({ page }) => {
  // Login
  await page.goto('/login');
  await page.fill('input[type="email"]', 'voter@hospital.com');
  await page.fill('input[type="password"]', 'password123');
  await page.click('button[type="submit"]');

  // Navigate and vote
  await page.goto('/vote');
  await page.click('[data-testid="candidate-card"]');
  await page.click('button:has-text("Confirm Vote")');

  // Verify success
  await expect(page.locator('text=/success/i')).toBeVisible();
});
```

## 5. Load Tests

**Location**: `server/load-tests/**/*.js`  
**Framework**: k6  
**Coverage**: Performance and scalability

### Running Load Tests

```bash
cd server/load-tests

# Basic load test
k6 run vote-load-test.js

# Stress test
k6 run stress-test.js

# Ranked voting specific
k6 run ranked-voting-load-test.js
```

### Metrics

- Response time (p95 < 500ms)
- Error rate (< 10%)
- Concurrent users (up to 500)
- Throughput (requests/sec)

## Test Data Management

### Factories

Factories generate consistent, realistic test data:

```typescript
import { UserFactory, ElectionFactory, CandidateFactory } from '@/test/factories';

// Create test user
const user = await UserFactory.buildVoter({
  department: 'Internal Medicine',
  yearOfResidency: 3,
});

// Create active election
const election = ElectionFactory.buildActive({
  votingType: VotingType.RANKED_CHOICE,
  maxRankings: 3,
});

// Create multiple candidates
const candidates = CandidateFactory.buildList(5);
```

### Test Helpers

Utilities for common testing tasks:

```typescript
import {
  cleanDatabase,
  generateAuthHeader,
  generateAdminAuthHeader,
} from '@/test/helpers';

// Clean database before each test
beforeEach(async () => {
  await cleanDatabase(prisma);
});

// Generate auth headers
const headers = generateAdminAuthHeader('user-id');
```

## Coverage Goals

| Test Type | Target Coverage | Current |
|-----------|----------------|---------|
| Unit Tests | 80%+ | ✅ 85% |
| Integration Tests | 70%+ | ✅ 75% |
| Component Tests | 70%+ | 🔄 In Progress |
| E2E Tests | Critical Paths | ✅ Complete |

## CI/CD Integration

Tests run automatically in GitHub Actions:

- ✅ Unit tests on every PR
- ✅ Integration tests on every PR
- ✅ E2E tests on main branch
- ✅ Load tests on main branch (weekly)
- ✅ Coverage reports to Codecov

## Best Practices Summary

### General

1. **Write tests first** (TDD when possible)
2. **One assertion per test** (or related assertions)
3. **Descriptive test names** - Describe what, not how
4. **Arrange-Act-Assert** pattern
5. **No test interdependence**

### Unit Tests

- Fast (<10ms per test)
- No I/O operations
- Mock external dependencies
- Test edge cases and errors

### Integration Tests

- Test API contracts
- Use test database
- Clean state between tests
- Test authentication/authorization

### Component Tests

- Test user interactions
- Use semantic queries
- Mock API calls
- Test accessibility

### E2E Tests

- Test critical user journeys
- Use data-testid for stability
- Keep tests independent
- Handle async properly

## Troubleshooting

### Tests Failing Locally

```bash
# Clean and reinstall
rm -rf node_modules package-lock.json
npm install

# Reset test database
cd server
npm run db:migrate
npm run db:seed
```

### Coverage Issues

```bash
# Generate detailed coverage
npm run test:coverage

# View HTML report
open coverage/index.html
```

### E2E Tests Timing Out

```bash
# Increase timeout in playwright.config.ts
timeout: 60000 // 60 seconds

# Run with headed browser to debug
npm run test:e2e:ui
```

## Resources

- [Vitest Documentation](https://vitest.dev/)
- [React Testing Library](https://testing-library.com/react)
- [Playwright Documentation](https://playwright.dev/)
- [k6 Documentation](https://k6.io/docs/)
- [Testing Best Practices](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library)
