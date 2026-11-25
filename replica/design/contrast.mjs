#!/usr/bin/env node
// Porta em Node do contrast.py da skill (mesma matemática WCAG 2.2).
// Usado porque Python não está instalado nesta máquina.
//   node contrast.mjs tokens.json
// Escreve contrast-report.txt ao lado do tokens.json e sai 1 se houver falha AA.

import fs from "node:fs";
import path from "node:path";

const HEX = /^#?([\da-fA-F]{3}|[\da-fA-F]{6})$/;
const NEEDS = { normal: [4.5, 7], large: [3, 4.5], ui: [3, 3] };

function parseHex(value) {
  const m = HEX.exec(String(value).trim());
  if (!m) throw new Error(`not a hex colour: ${value}`);
  const h = m[1].length === 3 ? m[1].split("").map((c) => c + c).join("") : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

function luminance(rgb) {
  const [r, g, b] = rgb.map((c) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(fg, bg) {
  const a = luminance(parseHex(fg));
  const b = luminance(parseHex(bg));
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function flatten(obj, prefix = "") {
  const out = {};
  if (Array.isArray(obj)) return out;
  if (typeof obj === "string" && HEX.test(obj.trim())) {
    out[prefix] = obj.trim();
    return out;
  }
  if (!obj || typeof obj !== "object") return out;
  if (typeof obj.value === "string" && HEX.test(obj.value.trim())) {
    out[prefix] = obj.value.trim();
    return out;
  }
  if (typeof obj.$value === "string" && HEX.test(obj.$value.trim())) {
    out[prefix] = obj.$value.trim();
    return out;
  }
  for (const [k, v] of Object.entries(obj)) {
    if (k.startsWith("$") || k.startsWith("_")) continue;
    Object.assign(out, flatten(v, prefix ? `${prefix}-${k}` : k));
  }
  return out;
}

function report(file, label, palette, pairs) {
  const cols = flatten(palette);
  const rows = pairs.map((p) => {
    const [fg, bg, sizeRaw = "normal"] = p;
    const size = NEEDS[sizeRaw] ? sizeRaw : "normal";
    if (!cols[fg] || !cols[bg]) {
      return { fg, bg, size, error: "unknown token" };
    }
    const r = ratio(cols[fg], cols[bg]);
    const [aaMin, aaaMin] = NEEDS[size];
    return {
      fg, bg, size,
      ratio: Math.round(r * 100) / 100,
      aa: r >= aaMin,
      aaa: r >= aaaMin,
      fg_hex: cols[fg],
      bg_hex: cols[bg],
    };
  });

  const lines = rows.map((r) => {
    if (r.error) return `  ??    ${r.fg.padEnd(24)} on ${r.bg.padEnd(20)} ${r.error}`.trimEnd();
    const grade = r.size === "ui" ? (r.aa ? "PASS" : "FAIL") : r.aaa ? "AAA" : r.aa ? "AA" : "FAIL";
    const suffix = r.size === "normal" ? "" : ` ${r.size}`;
    return `  ${grade.padEnd(5)} ${String(r.ratio).padStart(5)}:1  ${r.fg.padEnd(24)} on ${r.bg.padEnd(20)}${suffix}`.trimEnd();
  });
  const fails = rows.filter((r) => r.error || !r.aa).length;
  const title = label ? `${path.basename(file)} — ${label}` : path.basename(file);
  const text = [
    `Contrast report — ${title} (WCAG 2.2)`,
    ...lines,
    "",
    `  ${rows.length} pairs, ${fails} failing AA`,
    "",
  ].join("\n");

  const outFile = path.join(
    path.dirname(file),
    label ? `contrast-${label}-report.txt` : "contrast-report.txt",
  );
  fs.writeFileSync(outFile, text, "utf8");
  console.log(text);
  return fails;
}

function main() {
  const file = process.argv[2] || "tokens.json";
  const tokens = JSON.parse(fs.readFileSync(file, "utf8"));
  let fails = report(file, "", tokens.color || tokens.colors || tokens.colour || {}, tokens.pairs || []);
  if (tokens.colorDark) {
    fails += report(file, "dark", tokens.colorDark, tokens.pairsDark || tokens.pairs || []);
  }
  process.exit(fails ? 1 : 0);
}

main();
