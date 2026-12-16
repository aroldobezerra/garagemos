/**
 * Integração com APIs externas de consulta de placa veicular (Brasil).
 * Suporta múltiplos provedores via variáveis de ambiente.
 *
 * Configure em .env.local:
 *   NEXT_PUBLIC_PLATE_API_PROVIDER=denatran|apiplacas|placasapp|consultarplaca|keplaca
 *   NEXT_PUBLIC_PLATE_API_KEY=sua_chave_aqui
 *   NEXT_PUBLIC_PLATE_API_URL=https://api.provedor.com (opcional, sobrescreve URL padrão)
 */

export interface PlateVehicleRemote {
  brand: string;
  model: string;
  yearFactory: string;
  yearModel: string;
  version: string;
  fuel: string;
  color: string;
  chassis?: string;
}

type PlateApiProvider = "denatran" | "apiplacas" | "placasapp" | "consultarplaca" | "keplaca";

interface ProviderConfig {
  baseUrl: string;
  headers: Record<string, string>;
  timeout: number;
}

const PROVIDER_CONFIGS: Record<PlateApiProvider, ProviderConfig> = {
  denatran: {
    baseUrl: process.env.NEXT_PUBLIC_PLATE_API_URL || "https://wsdenatran.serpro.gov.br/v1",
    headers: {
      "Content-Type": "application/json",
      ...(process.env.NEXT_PUBLIC_PLATE_API_KEY
        ? { Authorization: `Bearer ${process.env.NEXT_PUBLIC_PLATE_API_KEY}` }
        : {}),
    },
    timeout: 10000,
  },
  apiplacas: {
    baseUrl: process.env.NEXT_PUBLIC_PLATE_API_URL || "https://apiplacas.com.br/api/v1",
    headers: {
      "Content-Type": "application/json",
      ...(process.env.NEXT_PUBLIC_PLATE_API_KEY
        ? { Authorization: `Bearer ${process.env.NEXT_PUBLIC_PLATE_API_KEY}` }
        : {}),
    },
    timeout: 10000,
  },
  placasapp: {
    baseUrl: process.env.NEXT_PUBLIC_PLATE_API_URL || "https://www.placas.app.br/api/v1",
    headers: {
      "Content-Type": "application/json",
      ...(process.env.NEXT_PUBLIC_PLATE_API_KEY
        ? { Authorization: `Bearer ${process.env.NEXT_PUBLIC_PLATE_API_KEY}` }
        : {}),
    },
    timeout: 10000,
  },
  consultarplaca: {
    baseUrl: process.env.NEXT_PUBLIC_PLATE_API_URL || "https://api.consultarplaca.com.br/v1",
    headers: {
      "Content-Type": "application/json",
      ...(process.env.NEXT_PUBLIC_PLATE_API_KEY
        ? { Authorization: `Bearer ${process.env.NEXT_PUBLIC_PLATE_API_KEY}` }
        : {}),
    },
    timeout: 10000,
  },
  keplaca: {
    baseUrl: process.env.NEXT_PUBLIC_PLATE_API_URL || "https://www.keplaca.com/api/v1",
    headers: {
      "Content-Type": "application/json",
      ...(process.env.NEXT_PUBLIC_PLATE_API_KEY
        ? { Authorization: `Bearer ${process.env.NEXT_PUBLIC_PLATE_API_KEY}` }
        : {}),
    },
    timeout: 10000,
  },
};

/**
 * Normaliza a placa removendo caracteres não alfanuméricos e convertendo para maiúsculo.
 */
export function normalizePlate(value: string): string {
  return value.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 7);
}

/**
 * Valida se a placa tem 7 caracteres (formato brasileiro).
 */
export function isValidPlate(value: string): boolean {
  const plate = normalizePlate(value);
  return plate.length === 7 && /^[A-Z]{3}[0-9A-Z][0-9]{2}$/.test(plate);
}

/**
 * Consulta veículo por placa usando API externa.
 * Retorna null se não encontrar ou se houver erro.
 */
export async function lookupVehicleByPlateRemote(
  plate: string,
  provider: PlateApiProvider = (process.env.NEXT_PUBLIC_PLATE_API_PROVIDER as PlateApiProvider) || "apiplacas"
): Promise<PlateVehicleRemote | null> {
  const normalized = normalizePlate(plate);

  if (!isValidPlate(normalized)) {
    return null;
  }

  const config = PROVIDER_CONFIGS[provider];
  if (!config) {
    console.warn(`Provedor de placa desconhecido: ${provider}`);
    return null;
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), config.timeout);

    // Monta a URL de acordo com o provedor
    let url: string;
    let init: RequestInit = {
      method: "GET",
      headers: config.headers,
      signal: controller.signal,
      cache: "no-store",
    };

    switch (provider) {
      case "denatran":
        // WSDenatran usa caminho diferente por placa
        url = `${config.baseUrl}/veiculos/placa/${normalized}`;
        break;
      case "apiplacas":
        url = `${config.baseUrl}/placas/${normalized}`;
        break;
      case "placasapp":
        url = `${config.baseUrl}/consulta?placa=${normalized}`;
        break;
      case "consultarplaca":
        url = `${config.baseUrl}/veiculo?placa=${normalized}`;
        break;
      case "keplaca":
        url = `${config.baseUrl}/placa/${normalized}`;
        break;
      default:
        url = `${config.baseUrl}/placas/${normalized}`;
    }

    const response = await fetch(url, init);
    clearTimeout(timeoutId);

    if (!response.ok) {
      if (response.status === 404) return null;
      throw new Error(`API retornou status ${response.status}`);
    }

    const data = (await response.json()) as any;

    // Mapeia resposta do provedor para formato padrão
    // Cada provedor tem estrutura diferente - ajuste conforme necessário
    return mapProviderResponse(data, provider);
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      console.warn(`Timeout ao consultar placa ${normalized} via ${provider}`);
    } else {
      console.warn(`Erro ao consultar placa ${normalized} via ${provider}:`, error);
    }
    return null;
  }
}

/**
 * Mapeia resposta de diferentes provedores para o formato padrão PlateVehicleRemote.
 */
function mapProviderResponse(data: any, provider: PlateApiProvider): PlateVehicleRemote | null {
  if (!data) return null;

  try {
    switch (provider) {
      case "denatran":
        return {
          brand: data.marca ?? data.brand ?? "",
          model: data.modelo ?? data.model ?? "",
          yearFactory: String(data.anoFabricacao ?? data.yearFactory ?? ""),
          yearModel: String(data.anoModelo ?? data.yearModel ?? ""),
          version: data.versao ?? data.version ?? "",
          fuel: data.combustivel ?? data.fuel ?? "",
          color: data.cor ?? data.color ?? "",
          chassis: data.chassi ?? data.chassis,
        };
      case "apiplacas":
        return {
          brand: data.marca ?? data.brand ?? "",
          model: data.modelo ?? data.model ?? "",
          yearFactory: String(data.anoFabricacao ?? data.yearFactory ?? ""),
          yearModel: String(data.anoModelo ?? data.yearModel ?? ""),
          version: data.versao ?? data.version ?? "",
          fuel: data.combustivel ?? data.fuel ?? "",
          color: data.cor ?? data.color ?? "",
          chassis: data.chassi ?? data.chassis,
        };
      case "placasapp":
      case "consultarplaca":
      case "keplaca":
      default:
        return {
          brand: data.marca ?? data.brand ?? "",
          model: data.modelo ?? data.model ?? "",
          yearFactory: String(data.anoFabricacao ?? data.yearFactory ?? ""),
          yearModel: String(data.anoModelo ?? data.yearModel ?? ""),
          version: data.versao ?? data.version ?? "",
          fuel: data.combustivel ?? data.fuel ?? "",
          color: data.cor ?? data.color ?? "",
          chassis: data.chassi ?? data.chassis,
        };
    }
  } catch {
    return null;
  }
}

/**
 * Converte PlateVehicleRemote para o formato usado pelo formulário (PlateVehicle).
 */
export function remoteToFormValues(remote: PlateVehicleRemote): Record<string, string> {
  return {
    brand: remote.brand,
    model: remote.model,
    yearFactory: remote.yearFactory,
    yearModel: remote.yearModel,
    version: remote.version,
    fuel: remote.fuel,
    color: remote.color,
    ...(remote.chassis ? { chassis: remote.chassis } : {}),
  };
}
