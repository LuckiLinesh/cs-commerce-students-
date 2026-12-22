import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

// 32 unambiguous characters: no 0/O, no 1/I. Twelve characters in three groups of four.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateRecoveryCode(): string {
  const pick = () => ALPHABET[randomInt(0, ALPHABET.length)];
  const groups: string[] = [];
  for (let g = 0; g < 3; g += 1) {
    let group = "";
    for (let i = 0; i < 4; i += 1) group += pick();
    groups.push(group);
  }
  return groups.join("-");
}

export function normaliseRecoveryCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/** Only the SHA-256 hash of a recovery code is stored. The plain code is shown once. */
export function hashRecoveryCode(code: string): string {
  return createHash("sha256").update(`cs-recovery:${normaliseRecoveryCode(code)}`).digest("hex");
}

export function recoveryCodeMatches(code: string, storedHash: string): boolean {
  if (!/^[a-f0-9]{64}$/i.test(storedHash)) return false;
  const candidate = Buffer.from(hashRecoveryCode(code), "hex");
  const stored = Buffer.from(storedHash, "hex");
  return candidate.length === stored.length && timingSafeEqual(candidate, stored);
}

/** Stores (or replaces) the recovery code hash for a user. Returns true when saved. */
export async function saveRecoveryCode(admin: SupabaseClient, userId: string, email: string, code: string): Promise<boolean> {
  const { error } = await admin.from("recovery_codes").upsert(
    {
      user_id: userId,
      email: email.trim().toLowerCase(),
      code_hash: hashRecoveryCode(code),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  return !error;
}
