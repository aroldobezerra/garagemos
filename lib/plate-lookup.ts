/**
 * Consulta de placa veicular com suporte a API externa e fallback para base local.
 *
 * Fluxo:
 * 1. Tenta API externa configurada via NEXT_PUBLIC_PLATE_API_PROVIDER
 * 2. Se falhar ou não encontrar, usa base local de demonstração
 *
 * Configure em .env.local:
 *   NEXT_PUBLIC_PLATE_API_PROVIDER=apiplacas|denatran|placasapp|consultarplaca|keplaca
 *   NEXT_PUBLIC_PLATE_API_KEY=sua_chave
 */

import { lookupVehicleByPlateRemote, remoteToFormValues, normalizePlate as normalizePlateRemote } from "@/lib/plate-api";

export interface PlateVehicle {
  brand: string;
  model: string;
  yearFactory: string;
  yearModel: string;
  version: string;
  fuel: string;
  color: string;
}

export function isValidPlate(value: string): boolean {
  const plate = normalizePlateRemote(value);
  return plate.length === 7 && /^[A-Z]{3}[0-9A-Z][0-9]{2}$/.test(plate);
}

const knownPlates: Record<string, PlateVehicle> = {
  ABC1D23: {
    brand: "Toyota",
    model: "Corolla XEi",
    yearFactory: "2021",
    yearModel: "2022",
    version: "XEi 2.0 Flex",
    fuel: "Flex",
    color: "Prata",
  },
  RIO2C24: {
    brand: "Mercedes-Benz",
    model: "Sprinter 415",
    yearFactory: "2020",
    yearModel: "2021",
    version: "415 CDI",
    fuel: "Diesel",
    color: "Branco",
  },
  XYZ9A10: {
    brand: "Honda",
    model: "Civic EX",
    yearFactory: "2018",
    yearModel: "2019",
    version: "EX 1.8",
    fuel: "Flex",
    color: "Preto",
  },
};

export function normalizePlate(value: string): string {
  return normalizePlateRemote(value);
}

/**
 * Consulta veículo por placa: tenta API externa primeiro, fallback para base local.
 */
export async function lookupVehicleByPlate(value: string): Promise<PlateVehicle | null> {
  const plate = normalizePlate(value);
  if (plate.length !== 7) return null;

  // 1. Tenta API externa se configurada
  const provider = (process.env.NEXT_PUBLIC_PLATE_API_PROVIDER as
    | "denatran"
    | "apiplacas"
    | "placasapp"
    | "consultarplaca"
    | "keplaca"
    | undefined) || "apiplacas";

  if (process.env.NEXT_PUBLIC_PLATE_API_KEY || provider !== "apiplacas") {
    const remote = await lookupVehicleByPlateRemote(plate, provider);
    if (remote) {
      return remoteToFormValues(remote) as unknown as PlateVehicle;
    }
  }

  // 2. Fallback para base local de demonstração
  return knownPlates[plate] ?? null;
}
