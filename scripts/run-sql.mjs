import postgres from "postgres";
import fs from "node:fs";
import path from "node:path";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Defina DATABASE_URL no .env.local antes de rodar este script.");
  process.exit(1);
}

const kind = process.argv[2];
const directory = path.join(process.cwd(), "supabase", kind === "seed" ? "." : "migrations");
const pattern = kind === "seed" ? ["seed.sql"] : fs.readdirSync(directory).filter((file) => file.endsWith(".sql")).sort();
const sql = postgres(url, {
  max: 1,
  ssl: process.env.DATABASE_SSL === "false" ? false : "require",
});

try {
  for (const file of pattern) {
    const contents = fs.readFileSync(path.join(directory, file), "utf8");
    await sql.unsafe(contents);
    console.log(`aplicado: ${file}`);
  }
} catch (error) {
  console.error("Falha ao aplicar SQL:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await sql.end();
}
