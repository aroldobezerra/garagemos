/** Base local de CEPs de demonstração — fallback quando API externa falha. */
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

export async function lookupAddressByCep(value: string): Promise<CepAddress | null> {
  const digits = normalizeCep(value);
  if (digits.length !== 8) return null;

  // 1. Tenta base local primeiro (rápido, offline)
  const local = knownAddresses[digits];
  if (local) return local;

  // 2. Tenta ViaCEP (gratuito, sem chave)
  try {
    const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(3000),
    });
    if (response.ok) {
      const data = await response.json();
      if (!data.erro) {
        return {
          street: data.logradouro ?? "",
          district: data.bairro ?? "",
          city: data.localidade ?? "",
          state: data.uf ?? "",
          ibge: data.ibge ?? "",
        };
      }
    }
  } catch {
    // Ignora erro de rede/timeout e tenta BrasilAPI
  }

  // 3. Fallback BrasilAPI
  try {
    const response = await fetch(`https://brasilapi.com.br/api/cep/v1/${digits}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(3000),
    });
    if (response.ok) {
      const data = await response.json();
      return {
        street: data.street ?? "",
        district: data.neighborhood ?? "",
        city: data.city ?? "",
        state: data.state ?? "",
        ibge: data.ibge ?? "",
      };
    }
  } catch {
    // Falhou tudo
  }

  return null;
}

// Versão síncrona para compatibilidade com código existente (usa apenas base local)
export function lookupAddressByCepSync(value: string): CepAddress | null {
  return knownAddresses[normalizeCep(value)] ?? null;
}
