import { z } from "zod";

/**
 * Passwords that show up first in every breach list and password-spraying attack. Checked case-insensitively,
 * after stripping a trailing run of digits and punctuation ("Password123!" counts as "password").
 */
const COMMON = new Set([
  "password", "passw0rd", "p@ssword", "p@ssw0rd", "qwerty", "qwertyuiop", "asdfgh", "asdfghjkl", "zxcvbnm",
  "abc", "abcd", "abcdef", "abcdefgh", "iloveyou", "letmein", "welcome", "admin", "administrator", "login",
  "monkey", "dragon", "football", "baseball", "cricket", "master", "sunshine", "princess", "shadow", "superman",
  "batman", "trustno", "starwars", "whatever", "freedom", "secret", "changeme", "default", "test", "guest",
  "india", "bharat", "hindustan", "jaihind", "krishna", "ganesh", "shiva", "sairam", "omsairam", "jaishriram",
  "1stopdesi", "onestopdesi", "desi", "desiconnect",
]);

const SEQUENCES = ["0123456789", "1234567890", "9876543210", "abcdefghijklmnopqrstuvwxyz", "qwertyuiop", "asdfghjkl"];

/** Why a password is too easy to guess, or null when it's fine. */
export function weakPasswordReason(password: string): string | null {
  const lower = password.toLowerCase();
  const core = lower.replace(/[\d\W_]+$/, "");
  if (COMMON.has(lower) || (core.length >= 3 && COMMON.has(core))) return "This password is too common. Pick something harder to guess.";
  if (/^(.)\1+$/.test(password)) return "Don't use the same character over and over.";
  if (/^\d+$/.test(password)) return "Use letters too, not only numbers.";
  if (SEQUENCES.some((s) => s.includes(lower))) return "Don't use a simple sequence like 12345678 or abcdefgh.";
  if (new Set(lower).size < 4) return "Use a few more different characters.";
  return null;
}

export const strongPasswordSchema = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(128)
  .superRefine((value, ctx) => {
    const reason = weakPasswordReason(value);
    if (reason) ctx.addIssue({ code: "custom", message: reason });
  });
