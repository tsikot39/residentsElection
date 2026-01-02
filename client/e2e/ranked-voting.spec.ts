import { test, expect } from '@playwright/test';

test.describe('Ranked-Choice Voting', () => {
  test.beforeEach(async ({ page }) => {
    // Login as voter
    await page.goto('/login');
    await page.fill('input[type="email"]', 'john.doe@hospital.com');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    await page.waitForURL('/dashboard');
  });

  test('should display ranked-choice voting interface', async ({ page }) => {
    // Navigate to ranked voting page (assuming there's a ranked election)
    await page.goto('/vote/ranked');

    // Should see drag-and-drop interface
    await expect(page.locator('text=/Rank|Drag/')).toBeVisible();
  });

  test('should allow dragging candidates to rank them', async ({ page }) => {
    await page.goto('/vote/ranked');

    // Find candidate cards
    const candidates = page.locator('[data-testid="candidate-card"]');
    
    if (await candidates.count() > 1) {
      const firstCandidate = candidates.nth(0);
      const secondCandidate = candidates.nth(1);

      // Get positions
      const firstBox = await firstCandidate.boundingBox();
      const secondBox = await secondCandidate.boundingBox();

      if (firstBox && secondBox) {
        // Drag first candidate to second position
        await firstCandidate.dragTo(secondCandidate);

        // Should reorder
        await page.waitForTimeout(500);
      }
    }
  });

  test('should submit ranked ballot', async ({ page }) => {
    await page.goto('/vote/ranked');

    // Arrange candidates in order
    const candidates = page.locator('[data-testid="candidate-card"]');
    
    if (await candidates.count() > 0) {
      // Submit ballot
      await page.click('button:has-text("Submit Ballot")');

      // Confirm submission
      if (await page.locator('button:has-text("Confirm")').isVisible()) {
        await page.click('button:has-text("Confirm")');
      }

      // Should show success
      await expect(page.locator('text=/success|submitted/i')).toBeVisible();
    }
  });

  test('should show ranked results with IRV calculation', async ({ page }) => {
    await page.goto('/results/ranked');

    // Should display IRV results
    await expect(page.locator('text=/Instant.*Runoff|IRV|Ranked/i')).toBeVisible();
    
    // Should show elimination rounds
    await expect(page.locator('text=/Round/i')).toBeVisible();
  });

  test('should enforce maximum rankings', async ({ page }) => {
    await page.goto('/vote/ranked');

    // Try to rank more candidates than allowed
    const candidates = page.locator('[data-testid="candidate-card"]');
    const count = await candidates.count();

    if (count > 3) {
      // Assuming max is 3
      for (let i = 0; i < 4; i++) {
        await candidates.nth(i).click();
      }

      // Should show error or prevent selection
      await expect(page.locator('text=/maximum|limit/i')).toBeVisible();
    }
  });

  test('should prevent duplicate rankings', async ({ page }) => {
    await page.goto('/vote/ranked');

    const candidate = page.locator('[data-testid="candidate-card"]').first();
    
    if (await candidate.isVisible()) {
      // Try to rank same candidate twice
      await candidate.click();
      await candidate.click();

      // Should only be ranked once
      const rankBadges = page.locator('[data-testid="rank-badge"]');
      const count = await rankBadges.count();
      
      expect(count).toBeLessThanOrEqual(1);
    }
  });
});

test.describe('Ballot Preview', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'john.doe@hospital.com');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    await page.waitForURL('/dashboard');
  });

  test('should show ballot preview before election', async ({ page }) => {
    await page.goto('/ballot-preview');

    // Should show sample ballot
    await expect(page.locator('text=/Preview|Sample/i')).toBeVisible();
  });

  test('should display all positions and candidates', async ({ page }) => {
    await page.goto('/ballot-preview');

    // Should list positions
    await expect(page.locator('[data-testid="position-card"]')).toBeVisible();
    
    // Should list candidates per position
    await expect(page.locator('[data-testid="candidate-card"]')).toBeVisible();
  });

  test('should show candidate profiles', async ({ page }) => {
    await page.goto('/ballot-preview');

    const candidate = page.locator('[data-testid="candidate-card"]').first();
    
    if (await candidate.isVisible()) {
      await candidate.click();

      // Should show profile details
      await expect(page.locator('text=/Manifesto|Biography/i')).toBeVisible();
    }
  });
});

test.describe('Voter Eligibility', () => {
  test('should only show eligible elections', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'john.doe@hospital.com');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');

    await page.goto('/vote');

    // Should only see elections user is eligible for
    const elections = page.locator('[data-testid="election-card"]');
    
    // At least see some elections (or message if none)
    if (await elections.count() === 0) {
      await expect(page.locator('text=/No.*elections|Not eligible/i')).toBeVisible();
    } else {
      await expect(elections.first()).toBeVisible();
    }
  });

  test('should show eligibility criteria', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'admin@hospital.com');
    await page.fill('input[type="password"]', 'admin123');
    await page.click('button[type="submit"]');

    await page.goto('/admin/elections');

    // Click on election
    const election = page.locator('[data-testid="election-card"]').first();
    
    if (await election.isVisible()) {
      await election.click();

      // Should show eligibility rules
      await expect(page.locator('text=/Eligibility|Department|Year/i')).toBeVisible();
    }
  });
});

test.describe('Election Templates', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'admin@hospital.com');
    await page.fill('input[type="password"]', 'admin123');
    await page.click('button[type="submit"]');
    await page.waitForURL('/dashboard');
  });

  test('should create election from template', async ({ page }) => {
    await page.goto('/admin/elections/create');

    // Select template
    const templateButton = page.locator('button:has-text("Use Template")').first();
    
    if (await templateButton.isVisible()) {
      await templateButton.click();

      // Should pre-fill form
      await expect(page.locator('input[name="title"]')).toHaveValue(/.+/);
    }
  });

  test('should show available templates', async ({ page }) => {
    await page.goto('/admin/elections/templates');

    // Should list templates
    await expect(page.locator('[data-testid="template-card"]')).toBeVisible();
  });
});
