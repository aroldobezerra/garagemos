#!/usr/bin/env node
// Dev com Turbo e aquecimento das rotas: evita a espera de 5-11s por rota
// na primeira visita (compilação sob demanda do Next.js).
import { spawn } from "node:child_process";
import { resolve } from "node:path";

const portArg = process.argv.indexOf("-p");
const port = portArg >= 0 ? process.argv[portArg + 1] : "3000";
const base = `http://localhost:${port}`;
const warmPaths = [
  "/entrar",
  "/esqueci-senha",
  "/redefinir-senha",
  "/comecar",
  "/dashboard",
  "/clientes",
  "/clientes/novo",
  "/veiculos",
  "/veiculos/novo",
  "/ordens-de-servico",
  "/ordens-de-servico/novo",
  "/agenda",
  "/kanban",
  "/catalogo/servicos",
  "/catalogo/produtos",
  "/financeiro/contas",
  "/relatorios",
  "/configuracoes",
  "/admin",
];

// Executa o binário local com o próprio Node: spawn de `.cmd` falha com EINVAL no Windows.
const nextBin = resolve(process.cwd(), "node_modules", "next", "dist", "bin", "next");
const child = spawn(process.execPath, [nextBin, "dev", "--turbo", "-p", port], {
  cwd: process.cwd(),
  stdio: ["inherit", "pipe", "pipe"],
  env: process.env,
});

for (const stream of [child.stdout, child.stderr]) {
  stream?.on("data", (chunk) => process.stdout.write(chunk));
}

async function waitForServer() {
  for (let attempt = 0; attempt < 180; attempt += 1) {
    if (child.exitCode !== null) return false;
    try {
      const response = await fetch(`${base}/entrar`, { signal: AbortSignal.timeout(2000) });
      if (response.ok) return true;
    } catch {
      // Servidor ainda subindo.
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  return false;
}

async function warmRoutes() {
  console.log("[dev-fast] aquecendo rotas em segundo plano...");
  await Promise.all(
    warmPaths.map(async (path) => {
      try {
        await fetch(`${base}${path}`, { signal: AbortSignal.timeout(60000) });
      } catch {
        // Rota aquecida parcialmente; a próxima visita completa a compilação.
      }
    }),
  );
  console.log("[dev-fast] rotas aquecidas. A navegação deve estar imediata.");
}

waitForServer().then((ready) => {
  if (ready) void warmRoutes();
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}
child.on("exit", (code) => process.exit(code ?? 0));
