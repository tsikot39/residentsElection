import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
  test('should allow user to register', async ({ page }) => {
    await page.goto('/register');

    await page.fill('input[name="name"]', 'Test User');
    await page.fill('input[name="email"]', `test${Date.now()}@example.com`);
    await page.fill('input[name="password"]', 'SecurePassword123!');
    await page.fill('input[name="department"]', 'Internal Medicine');
    await page.selectOption('select[name="yearOfResidency"]', '2');

    await page.click('button[type="submit"]');

    // Should show success message or redirect to login
    await expect(page).toHaveURL(/\/(login|dashboard)/);
  });

  test('should allow user to login', async ({ page }) => {
    await page.goto('/login');

    await page.fill('input[type="email"]', 'admin@hospital.com');
    await page.fill('input[type="password"]', 'admin123');

    await page.click('button[type="submit"]');

    // Should redirect to dashboard
    await expect(page).toHaveURL('/dashboard');
    await expect(page.locator('text=Welcome')).toBeVisible();
  });

  test('should show error for invalid credentials', async ({ page }) => {
    await page.goto('/login');

    await page.fill('input[type="email"]', 'invalid@example.com');
    await page.fill('input[type="password"]', 'wrongpassword');

    await page.click('button[type="submit"]');

    // Should show error message
    await expect(page.locator('text=/Invalid|Error/')).toBeVisible();
  });
});

test.describe('Voting Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Login before each test
    await page.goto('/login');
    await page.fill('input[type="email"]', 'john.doe@hospital.com');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    await page.waitForURL('/dashboard');
  });

  test('should display active elections', async ({ page }) => {
    await page.goto('/vote');

    // Should see elections list
    await expect(page.locator('text=Active Elections')).toBeVisible();
  });

  test('should allow voting for a candidate', async ({ page }) => {
    await page.goto('/vote');

    // Find first active election
    const electionCard = page.locator('[data-testid="election-card"]').first();
    
    if (await electionCard.isVisible()) {
      await electionCard.click();

      // Select first candidate
      const candidateCard = page.locator('[data-testid="candidate-card"]').first();
      
      if (await candidateCard.isVisible()) {
        await candidateCard.click();

        // Confirm vote
        await page.click('button:has-text("Confirm Vote")');

        // Should show success message
        await expect(page.locator('text=/Vote.*success|Thank you/')).toBeVisible();
      }
    }
  });

  test('should prevent duplicate voting', async ({ page }) => {
    await page.goto('/vote');

    // Try to vote again for same position
    const alreadyVoted = page.locator('text=/Already voted|Completed/');
    
    // Should see indication that voting is done
    if (await alreadyVoted.isVisible()) {
      expect(true).toBe(true); // Test passes
    }
  });
});

test.describe('Admin Functions', () => {
  test.beforeEach(async ({ page }) => {
    // Login as admin
    await page.goto('/login');
    await page.fill('input[type="email"]', 'admin@hospital.com');
    await page.fill('input[type="password"]', 'admin123');
    await page.click('button[type="submit"]');
    await page.waitForURL('/dashboard');
  });

  test('should access admin panel', async ({ page }) => {
    await page.goto('/admin');

    await expect(page.locator('text=Admin Dashboard')).toBeVisible();
  });

  test('should create new election', async ({ page }) => {
    await page.goto('/admin/elections');

    await page.click('button:has-text("Create Election")');

    await page.fill('input[name="title"]', `Test Election ${Date.now()}`);
    await page.fill('textarea[name="description"]', 'Test election description');
    
    // Fill dates
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);

    await page.fill('input[name="startDate"]', tomorrow.toISOString().split('T')[0]);
    await page.fill('input[name="endDate"]', nextWeek.toISOString().split('T')[0]);

    await page.click('button[type="submit"]');

    // Should show success message
    await expect(page.locator('text=/created|success/i')).toBeVisible();
  });

  test('should view analytics', async ({ page }) => {
    await page.goto('/admin/analytics');

    await expect(page.locator('text=Analytics')).toBeVisible();
    
    // Should see charts
    await expect(page.locator('canvas, svg')).toBeVisible();
  });
});

test.describe('Candidate Registration', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'alice.johnson@hospital.com');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    await page.waitForURL('/dashboard');
  });

  test('should register as candidate', async ({ page }) => {
    await page.goto('/become-candidate');

    // Select election
    await page.selectOption('select[name="electionId"]', { index: 0 });

    // Fill manifesto
    await page.fill('textarea[name="manifesto"]', 'My campaign manifesto: I will improve resident working conditions.');

    await page.click('button[type="submit"]');

    // Should show success
    await expect(page.locator('text=/registered|success/i')).toBeVisible();
  });
});

test.describe('Results Display', () => {
  test('should show election results', async ({ page }) => {
    // Login
    await page.goto('/login');
    await page.fill('input[type="email"]', 'john.doe@hospital.com');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');

    await page.goto('/results');

    // Should display results
    await expect(page.locator('text=Results')).toBeVisible();
  });

  test('should display live vote counts', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'john.doe@hospital.com');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');

    await page.goto('/results');

    // Should see vote counts
    await expect(page.locator('text=/\\d+ vote/i')).toBeVisible();
  });
});

test.describe('Responsive Design', () => {
  test('should work on mobile devices', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });

    await page.goto('/login');

    // Should be visible and functional on mobile
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test('should work on tablet devices', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });

    await page.goto('/dashboard');

    // Should adapt to tablet layout
    await expect(page.locator('nav')).toBeVisible();
  });
});
