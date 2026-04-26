import { test, expect } from "@playwright/test";
import { generateTestUser } from "./helpers";

test.describe("Signup Flow", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/signup");
  });

  test("should display the signup form with all fields", async ({ page }) => {
    await expect(page.getByTestId("signup-page")).toBeVisible();
    await expect(page.locator("#name")).toBeVisible();
    await expect(page.locator("#email")).toBeVisible();
    await expect(page.locator("#password")).toBeVisible();
    await expect(page.locator("#confirmPassword")).toBeVisible();
    await expect(page.getByTestId("signup-submit")).toBeVisible();
  });

  test("should show validation errors on empty form submission", async ({
    page,
  }) => {
    await page.getByTestId("signup-submit").click();

    await expect(page.getByTestId("name-error")).toBeVisible();
    await expect(page.getByTestId("email-error")).toBeVisible();
    await expect(page.getByTestId("password-error")).toBeVisible();
    await expect(page.getByTestId("confirmPassword-error")).toBeVisible();
  });

  test("should show error when passwords do not match", async ({ page }) => {
    const user = generateTestUser();

    await page.locator("#name").fill(user.name);
    await page.locator("#email").fill(user.email);
    await page.locator("#password").fill(user.password);
    await page.locator("#confirmPassword").fill("DifferentPassword123");

    await page.getByTestId("signup-submit").click();

    await expect(page.getByTestId("confirmPassword-error")).toHaveText(
      "Passwords must match"
    );
  });

  test("should show error for short password", async ({ page }) => {
    const user = generateTestUser();

    await page.locator("#name").fill(user.name);
    await page.locator("#email").fill(user.email);
    await page.locator("#password").fill("12345");
    await page.locator("#confirmPassword").fill("12345");

    await page.getByTestId("signup-submit").click();

    await expect(page.getByTestId("password-error")).toHaveText(
      "Password must be at least 6 characters"
    );
  });

  test("should show error for invalid email format", async ({ page }) => {
    const user = generateTestUser();

    await page.locator("#name").fill(user.name);
    await page.locator("#email").fill("not-an-email");
    await page.locator("#password").fill(user.password);
    await page.locator("#confirmPassword").fill(user.password);

    await page.getByTestId("signup-submit").click();

    await expect(page.getByTestId("email-error")).toHaveText(
      "Please enter a valid email"
    );
  });

  test("should signup successfully and redirect to dashboard", async ({
    page,
  }) => {
    const user = generateTestUser();

    await page.locator("#name").fill(user.name);
    await page.locator("#email").fill(user.email);
    await page.locator("#password").fill(user.password);
    await page.locator("#confirmPassword").fill(user.password);

    await page.getByTestId("signup-submit").click();

    // Should redirect to dashboard and show user's name in the nav
    await expect(page).toHaveURL("/");
    await expect(page.getByTestId("user-display-name")).toHaveText(user.name);
  });

  test("should show error when signing up with an existing email", async ({
    page,
  }) => {
    const user = generateTestUser();

    // First signup — create the account
    await page.locator("#name").fill(user.name);
    await page.locator("#email").fill(user.email);
    await page.locator("#password").fill(user.password);
    await page.locator("#confirmPassword").fill(user.password);
    await page.getByTestId("signup-submit").click();

    // Wait for redirect to dashboard, confirming first signup worked
    await expect(page).toHaveURL("/");

    // Go back to signup page to try the same email again
    await page.goto("/signup");

    await page.locator("#name").fill("Another User");
    await page.locator("#email").fill(user.email);
    await page.locator("#password").fill(user.password);
    await page.locator("#confirmPassword").fill(user.password);
    await page.getByTestId("signup-submit").click();

    // Backend returns "Email already in use"
    await expect(page.getByTestId("signup-error")).toContainText(
      "Email already in use"
    );
  });

  test("should navigate to login page via link", async ({ page }) => {
    await page.getByTestId("signup-login-link").click();
    await expect(page).toHaveURL("/login");
    await expect(page.getByTestId("login-page")).toBeVisible();
  });
});
