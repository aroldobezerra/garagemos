/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  outputFileTracingRoot: process.cwd(),
  // Necessário para HMR/WebSocket quando o dev é exposto pelo Cloudflare Tunnel.
  allowedDevOrigins: ["*.trycloudflare.com", "*.cfargotunnel.com"],
};

export default nextConfig;
