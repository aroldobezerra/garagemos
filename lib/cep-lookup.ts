/** Base local de CEPs de demonstração — substituível por API pública oficial própria. */
export interface CepAddress {
  street: string;
  district: string;
  city: string;
  state: string;
  ibge: string;
}

const knownAddresses: Record<string, CepAddress> = {
  "01310100": { street: "Avenida Paulista", district: "Bela Vista", city: "São Paulo", state: "SP", ibge: "3550308" },
  "20040002": { street: "Avenida Rio Branco", district: "Centro", city: "Rio de Janeiro", state: "RJ", ibge: "3304557" },
  "30130000": { street: "Avenida Afonso Pena", district: "Centro", city: "Belo Horizonte", state: "MG", ibge: "3106200" },
  "80010000": { street: "Rua XV de Novembro", district: "Centro", city: "Curitiba", state: "PR", ibge: "4106902" },
  "90010000": { street: "Avenida Independência", district: "Centro Histórico", city: "Porto Alegre", state: "RS", ibge: "4314902" },
  "04001001": { street: "Rua Vergueiro", district: "Liberdade", city: "São Paulo", state: "SP", ibge: "3550308" },
  "13500000": { street: "Rua das Indústrias", district: "Distrito Industrial", city: "Rio Claro", state: "SP", ibge: "3543402" },
};

export function normalizeCep(value: string): string {
  return value.replace(/\D/g, "").slice(0, 8);
}

export function lookupAddressByCep(value: string): CepAddress | null {
  return knownAddresses[normalizeCep(value)] ?? null;
}
