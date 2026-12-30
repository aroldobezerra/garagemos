import type { MetadataRoute } from "next";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://garagemos.vercel.app").replace(/\/$/, "");

const PUBLIC_PATHS = ["/", "/precos", "/ajuda", "/termos", "/privacidade", "/comecar"];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return PUBLIC_PATHS.map((path, index) => ({
    url: `${SITE_URL}${path === "/" ? "" : path}`,
    lastModified,
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : path === "/precos" || path === "/comecar" ? 0.9 : 0.6,
  }));
}
