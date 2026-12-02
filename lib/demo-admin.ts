/**
 * Conta administrativa do protótipo local. Apenas o hash é guardado no repositório;
 * a senha em claro não aparece em código, documentação ou variáveis de ambiente.
 * No backend real, a conta é criada pelo Supabase Auth com chaves próprias.
 */
import { bytesFromHex, verifyPassword } from "./password";

export const DEMO_ADMIN_EMAIL = "aroldo.brodrigues@gmail.com";
export const DEMO_ADMIN_NAME = "Aroldo Brodrigues";

const SALT_HEX = "8d8672a035fe766b055c6665f71b0e77";
const HASH_HEX = "636f52c0c43be77a05ed8ff1a899eecd15b614f172f71b00d49a1406e642c8a3";

export async function checkDemoAdminPassword(email: string, password: string): Promise<boolean> {
  if (email.trim().toLowerCase() !== DEMO_ADMIN_EMAIL) return true;
  return verifyPassword(password, { salt: SALT_HEX, hash: HASH_HEX });
}
