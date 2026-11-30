import { describe, expect, it } from "vitest";
import {
  isPasswordResetCooldownActive,
  PASSWORD_RESET_COOLDOWN_MS,
} from "./password-reset-rate-limit";

describe("password reset cooldown", () => {
  const now = new Date("2026-12-01T00:00:00.000Z");

  it("blocks another email request before one minute has elapsed", () => {
    const createdAt = new Date(now.getTime() - PASSWORD_RESET_COOLDOWN_MS + 1);
    expect(isPasswordResetCooldownActive(createdAt, now)).toBe(true);
  });

  it("allows another email request after one minute has elapsed", () => {
    const createdAt = new Date(now.getTime() - PASSWORD_RESET_COOLDOWN_MS);
    expect(isPasswordResetCooldownActive(createdAt, now)).toBe(false);
  });
});
