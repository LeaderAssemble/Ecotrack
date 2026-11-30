export const PASSWORD_RESET_COOLDOWN_MS = 60_000;

export function isPasswordResetCooldownActive(
  createdAt: Date,
  now: Date
): boolean {
  return now.getTime() - createdAt.getTime() < PASSWORD_RESET_COOLDOWN_MS;
}
