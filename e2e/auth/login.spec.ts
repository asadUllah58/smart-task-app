import { test, expect } from "@playwright/test";
import { generateTestUser } from "./helpers";

test.describe("Login Flow", () => {
  /**
   * Several login tests need a real account to exist in the DB.
   * We create one via the signup page before those tests run.
   */
  const seededUser = generateTestUser();

  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    await page.goto("/signup");
    await page.locator("#name").fill(seededUser.name);
    await page.locator("#email").fill(seededUser.email);
    await page.locator("#password").fill(seededUser.password);
    await page.locator("#confirmPassword").fill(seededUser.password);
    await page.getByTestId("signup-submit").click();
    await expect(page).toHaveURL("/");
    await page.close();
  });

  test.beforeEach(async ({ page }) => {
    // Clear any existing auth state so each test starts logged out
    await page.goto("/login");
    await page.evaluate(() => localStorage.clear());
    await page.goto("/login");
  });

  test("should display the login form with all fields", async ({ page }) => {
    await expect(page.getByTestId("login-page")).toBeVisible();
    await expect(page.locator("#email")).toBeVisible();
    await expect(page.locator("#password")).toBeVisible();
    await expect(page.getByTestId("login-submit")).toBeVisible();
  });

  test("should show validation errors on empty form submission", async ({
    page,
  }) => {
    await page.getByTestId("login-submit").click();

    await expect(page.getByTestId("email-error")).toBeVisible();
    await expect(page.getByTestId("password-error")).toBeVisible();
  });

  test("should show error for invalid email format", async ({ page }) => {
    await page.locator("#email").fill("not-an-email");
    await page.locator("#password").fill("somepassword");
    await page.getByTestId("login-submit").click();

    await expect(page.getByTestId("email-error")).toHaveText(
      "Please enter a valid email"
    );
  });

  test("should show error for short password", async ({ page }) => {
    await page.locator("#email").fill("user@example.com");
    await page.locator("#password").fill("123");
    await page.getByTestId("login-submit").click();

    await expect(page.getByTestId("password-error")).toHaveText(
      "Password must be at least 6 characters"
    );
  });

  test("should show error for non-existent email", async ({ page }) => {
    await page.locator("#email").fill("nobody@example.com");
    await page.locator("#password").fill("Test123456");
    await page.getByTestId("login-submit").click();

    // Backend returns the same message for wrong email and wrong password
    await expect(page.getByTestId("login-error")).toContainText(
      "Invalid email or password"
    );
  });

  test("should show error for wrong password", async ({ page }) => {
    await page.locator("#email").fill(seededUser.email);
    await page.locator("#password").fill("WrongPassword123");
    await page.getByTestId("login-submit").click();

    await expect(page.getByTestId("login-error")).toContainText(
      "Invalid email or password"
    );
  });

  test("should login successfully and redirect to dashboard", async ({
    page,
  }) => {
    await page.locator("#email").fill(seededUser.email);
    await page.locator("#password").fill(seededUser.password);
    await page.getByTestId("login-submit").click();

    await expect(page).toHaveURL("/");
    await expect(page.getByTestId("user-display-name")).toHaveText(
      seededUser.name
    );
  });

  test("should persist session after page reload", async ({ page }) => {
    // Login first
    await page.locator("#email").fill(seededUser.email);
    await page.locator("#password").fill(seededUser.password);
    await page.getByTestId("login-submit").click();
    await expect(page).toHaveURL("/");

    // Reload — should stay on dashboard, not redirect to login
    await page.reload();
    await expect(page).toHaveURL("/");
    await expect(page.getByTestId("user-display-name")).toHaveText(
      seededUser.name
    );
  });

  test("should logout and redirect to login page", async ({ page }) => {
    // Login first
    await page.locator("#email").fill(seededUser.email);
    await page.locator("#password").fill(seededUser.password);
    await page.getByTestId("login-submit").click();
    await expect(page).toHaveURL("/");

    // Click logout
    await page.getByTestId("logout-button").click();

    await expect(page).toHaveURL("/login");
    await expect(page.getByTestId("login-page")).toBeVisible();
  });

  test("should redirect to login when accessing dashboard without auth", async ({
    page,
  }) => {
    await page.evaluate(() => localStorage.clear());
    await page.goto("/");
    await expect(page).toHaveURL("/login");
  });

  test("should navigate to signup page via link", async ({ page }) => {
    await page.getByTestId("login-signup-link").click();
    await expect(page).toHaveURL("/signup");
    await expect(page.getByTestId("signup-page")).toBeVisible();
  });
});
