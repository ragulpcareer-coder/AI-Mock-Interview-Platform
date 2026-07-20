/**
 * Simulate a short network login and validate the demo credentials.
 * @param {string} email
 * @param {string} password
 * @returns {Promise<{success: boolean, token: string}>}
 */
export async function mockLogin(email, password) {
  await new Promise((r) => setTimeout(r, 1500));

  if (email.trim().toLowerCase() === "demo@signalhire.ai" && password === "password123") {
    return { success: true, token: "mock-jwt-token-xyz" };
  }

  throw new Error("Invalid email or password. Please try again.");
}

/**
 * Build a local mock session for the signed-in user.
 * @param {string} email
 * @param {boolean} rememberMe
 * @returns {{accessToken: string, expiresAt: string, rememberMe: boolean, user: object}}
 */
export function buildMockSession(email, rememberMe = true) {
  return {
    accessToken: "mock-jwt-token-xyz",
    expiresAt: new Date(
      Date.now() + (rememberMe ? 30 : 8) * 24 * 60 * 60 * 1000,
    ).toISOString(),
    rememberMe,
    user: {
      id: "demo-id",
      name: "Demo User",
      email: email.trim().toLowerCase(),
      preferredRole: "Full Stack",
      experienceLevel: "Intermediate",
      isDemo: true,
    },
  };
}
