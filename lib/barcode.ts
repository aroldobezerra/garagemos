import type { CatalogItem } from "./types";

export function normalizeBarcode(value: string): string {
  return value.replace(/[\r\n\t]/g, "").trim();
}

export function findProductByBarcode(catalog: CatalogItem[], value: string): CatalogItem | undefined {
  const code = normalizeBarcode(value).toLowerCase();
  if (!code) return undefined;

  return catalog.find((item) => {
    if (item.kind !== "product" || !item.active || !item.barcode) return false;
    return normalizeBarcode(item.barcode).toLowerCase() === code;
  });
}
