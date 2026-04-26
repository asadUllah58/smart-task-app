/**
 * Shared helpers for auth E2E tests.
 */

/** Generate a unique test user to avoid email collisions between test runs. */
export function generateTestUser() {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  return {
    name: `Test User ${id}`,
    email: `test-${id}@example.com`,
    password: "Test123456",
  };
}
