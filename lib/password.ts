import { z } from "zod";

export const PASSWORD_MIN_LENGTH = 8;

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Use uma senha com pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`)
  .regex(/[A-Za-z]/, "Inclua pelo menos uma letra.")
  .regex(/\d/, "Inclua pelo menos um número.");

export type PasswordDigest = { salt: string; hash: string };

const ITERATIONS = 120_000;
const UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const LOWER = "abcdefghijkmnopqrstuvwxyz";
const DIGITS = "23456789";
const SYMBOLS = "!@#$%&*";
const ALPHABET = `${UPPER}${LOWER}${DIGITS}${SYMBOLS}`;

function randomIndex(length: number): number {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return values[0]! % length;
}

function pick(chars: string): string {
  return chars[randomIndex(chars.length)]!;
}

/** Senha inicial com letra, número e símbolo, sem caracteres ambíguos. */
export function generateInitialPassword(): string {
  const chars = [
    pick(UPPER),
    pick(LOWER),
    pick(DIGITS),
    ...Array.from({ length: 5 }, () => pick(ALPHABET)),
  ];
  for (let index = chars.length - 1; index > 0; index -= 1) {
    const swap = randomIndex(index + 1);
    [chars[index], chars[swap]] = [chars[swap]!, chars[index]!];
  }
  return chars.join("");
}

export function bytesFromHex(hex: string): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(new ArrayBuffer(hex.length / 2));
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16);
  }
  return bytes;
}

function toHex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function derive(password: string, salt: Uint8Array<ArrayBuffer>): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new Error("Não foi possível proteger a senha neste navegador.");
  }
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: ITERATIONS, hash: "SHA-256" },
    key,
    256,
  );
  return toHex(bits);
}

export async function hashPassword(password: string): Promise<PasswordDigest> {
  const buffer = new ArrayBuffer(16);
  const salt = new Uint8Array(buffer);
  crypto.getRandomValues(salt);
  return { salt: toHex(buffer), hash: await derive(password, salt) };
}

export async function verifyPassword(password: string, digest: PasswordDigest): Promise<boolean> {
  return (await derive(password, bytesFromHex(digest.salt))) === digest.hash;
}
