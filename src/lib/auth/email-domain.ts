export const ALLOWED_EMAIL_DOMAIN = "digitecgalaxus.ch";
export const ALLOWED_TEST_EMAIL = "dmetozis@gmail.com";

export function nameFromEmail(email: string): string {
  return email
    .split("@")[0]
    .split(".")
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(" ");
}

export function isAllowedEmail(email: string): boolean {
  const normalizedEmail = email.trim().toLowerCase();
  return (
    normalizedEmail === ALLOWED_TEST_EMAIL ||
    normalizedEmail.endsWith(`@${ALLOWED_EMAIL_DOMAIN}`)
  );
}
