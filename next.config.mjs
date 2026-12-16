/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  outputFileTracingRoot: process.cwd(),
  // Necessário para HMR/WebSocket quando o dev é exposto pelo Cloudflare Tunnel.
  allowedDevOrigins: ["*.trycloudflare.com", "*.cfargotunnel.com"],

  // Resolve path aliases (@/*) para webpack (build Vercel)
  webpack(config) {
    config.resolve.alias = {
      ...config.resolve.alias,
      '@': process.cwd(),
      '@/components': `${process.cwd()}/components`,
      '@/lib': `${process.cwd()}/lib`,
      '@/app': `${process.cwd()}/app`,
      '@/hooks': `${process.cwd()}/hooks`,
      '@/public': `${process.cwd()}/public`,
      '@/styles': `${process.cwd()}/styles`,
    };
    return config;
  },

  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          // CSP report-only para começar; ajustar após validar em staging
          {
            key: "Content-Security-Policy-Report-Only",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob:",
              "font-src 'self'",
              "connect-src 'self' https://*.supabase.co https://api.resend.com",
              "frame-ancestors 'none'",
              "base-uri 'self'",
              "form-action 'self'",
            ].join("; "),
          },
        ],
      },
    ];
  },
};

// Em producao, o modo demo (localStorage) nao pode ser usado: nao ha autorizacao real.
if (process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_USE_API !== "true") {
  throw new Error("NEXT_PUBLIC_USE_API deve ser 'true' em producao para usar o backend real.");
}

export default nextConfig;