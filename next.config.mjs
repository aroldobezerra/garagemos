/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  outputFileTracingRoot: process.cwd(),
  // Necessário para HMR/WebSocket quando o dev é exposto pelo Cloudflare Tunnel.
  allowedDevOrigins: ["*.trycloudflare.com", "*.cfargotunnel.com"],
};

// Em producao, o modo demo (localStorage) nao pode ser usado: nao ha autorizacao real.
if (process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_USE_API !== "true") {
  throw new Error("NEXT_PUBLIC_USE_API deve ser 'true' em producao para usar o backend real.");
}

export default nextConfig;
