export const ALLOWED_EMAIL_DOMAIN = "digitecgalaxus.ch";
export const ALLOWED_TEST_EMAIL = "dmetozis@gmail.com";

export function isAllowedEmail(email: string): boolean {
  const normalizedEmail = email.trim().toLowerCase();
  return (
    normalizedEmail === ALLOWED_TEST_EMAIL ||
    normalizedEmail.endsWith(`@${ALLOWED_EMAIL_DOMAIN}`)
  );
}
