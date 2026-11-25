/**
 * Base local de demonstração para pré-preenchimento por placa.
 * Não consulta serviço externo: a consulta real depende de provedor público oficial próprio.
 */
export interface PlateVehicle {
  brand: string;
  model: string;
  yearFactory: string;
  yearModel: string;
  version: string;
  fuel: string;
  color: string;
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
  return value.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 7);
}

export function lookupVehicleByPlate(value: string): PlateVehicle | null {
  const plate = normalizePlate(value);
  if (plate.length !== 7) return null;
  return knownPlates[plate] ?? null;
}
