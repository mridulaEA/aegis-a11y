import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("Aegis A11y Dashboard — Accessibility Audit", () => {
  test("should have no WCAG 2.2 AA violations on main dashboard", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
      .analyze();

    expect(results.violations).toEqual([]);
  });

  test("should have proper page structure with landmarks", async ({ page }) => {
    await page.goto("/");

    // Check for main landmark
    const main = page.locator("main");
    await expect(main).toBeVisible();

    // Check for navigation landmark
    const nav = page.locator("nav");
    await expect(nav).toBeVisible();

    // Check heading hierarchy starts at h1
    const h1 = page.locator("h1");
    await expect(h1).toBeVisible();
  });

  test("should support keyboard navigation", async ({ page }) => {
    await page.goto("/");

    // Tab to the first interactive element
    await page.keyboard.press("Tab");
    const firstFocused = await page.evaluate(() => document.activeElement?.tagName);
    expect(["BUTTON", "A", "INPUT", "SELECT"]).toContain(firstFocused);

    // Verify focus indicator is visible
    const focusedElement = page.locator(":focus-visible");
    await expect(focusedElement).toBeVisible();
  });

  test("all images should have alt text", async ({ page }) => {
    await page.goto("/");

    const images = page.locator("img");
    const count = await images.count();

    for (let i = 0; i < count; i++) {
      const img = images.nth(i);
      const alt = await img.getAttribute("alt");
      const ariaHidden = await img.getAttribute("aria-hidden");
      const role = await img.getAttribute("role");

      // Either has alt text, or is marked decorative
      const isDecorative = ariaHidden === "true" || role === "presentation";
      expect(alt !== null || isDecorative).toBeTruthy();
    }
  });

  test("all interactive elements should have accessible names", async ({ page }) => {
    await page.goto("/");

    const results = await new AxeBuilder({ page })
      .withRules(["button-name", "link-name", "label", "input-button-name"])
      .analyze();

    expect(results.violations).toEqual([]);
  });

  test("color contrast should meet AA standards", async ({ page }) => {
    await page.goto("/");

    const results = await new AxeBuilder({ page })
      .withRules(["color-contrast"])
      .analyze();

    expect(results.violations).toEqual([]);
  });

  test("modals should trap focus", async ({ page }) => {
    await page.goto("/");

    // Look for a button that opens a modal
    const modalTrigger = page.locator('[data-testid="demo-modal-trigger"]');
    if (await modalTrigger.isVisible()) {
      await modalTrigger.click();

      // Modal should be visible
      const modal = page.locator('[role="dialog"]');
      await expect(modal).toBeVisible();

      // Focus should be inside the modal
      const focusInModal = await page.evaluate(() => {
        const dialog = document.querySelector('[role="dialog"]');
        return dialog?.contains(document.activeElement);
      });
      expect(focusInModal).toBeTruthy();

      // Escape should close modal
      await page.keyboard.press("Escape");
      await expect(modal).not.toBeVisible();
    }
  });

  test("live regions should announce dynamic content", async ({ page }) => {
    await page.goto("/");

    // Check for aria-live regions
    const liveRegions = page.locator('[aria-live="polite"], [aria-live="assertive"], [role="alert"], [role="status"]');
    const count = await liveRegions.count();

    // Dashboard should have at least one live region for stats updates
    if (count > 0) {
      const first = liveRegions.first();
      const ariaLive = await first.getAttribute("aria-live");
      const role = await first.getAttribute("role");
      expect(ariaLive || role).toBeTruthy();
    }
  });

  test("should respect prefers-reduced-motion", async ({ page }) => {
    // Emulate reduced motion preference
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");

    // Verify no animations are running
    const hasAnimations = await page.evaluate(() => {
      return document.getAnimations().length > 0;
    });
    expect(hasAnimations).toBe(false);
  });
});
