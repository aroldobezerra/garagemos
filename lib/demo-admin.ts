/**
 * Conta administrativa do protótipo local. Apenas o hash é guardado no repositório;
 * a senha em claro não aparece em código, documentação ou variáveis de ambiente.
 * No backend real, a conta é criada pelo Supabase Auth com chaves próprias.
 */
export const DEMO_ADMIN_EMAIL = "aroldo.brodrigues@gmail.com";
export const DEMO_ADMIN_NAME = "Aroldo Brodrigues";

const PBKDF2_ITERATIONS = 120_000;
const SALT_HEX = "8d8672a035fe766b055c6665f71b0e77";
const HASH_HEX = "636f52c0c43be77a05ed8ff1a899eecd15b614f172f71b00d49a1406e642c8a3";

function bytesFromHex(hex: string): Uint8Array<ArrayBuffer> {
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

export async function checkDemoAdminPassword(email: string, password: string): Promise<boolean> {
  if (email.trim().toLowerCase() !== DEMO_ADMIN_EMAIL) return true;
  if (!globalThis.crypto?.subtle) {
    throw new Error("Não foi possível validar a senha neste navegador.");
  }
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: bytesFromHex(SALT_HEX), iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    key,
    256,
  );
  return toHex(bits) === HASH_HEX;
}
