/**
 * Base local de montadoras e modelos para sugestão no cadastro de veículos.
 * Dados factuais de domínio público; nenhuma API externa ou dado do sistema de origem.
 * A digitação livre continua válida para veículos fora da lista.
 */
export interface BrandCatalog {
  name: string;
  models: string[];
}

export const vehicleBrands: BrandCatalog[] = [
  { name: "Audi", models: ["A3", "A4", "A6", "Q3", "Q5", "Q7"] },
  { name: "BMW", models: ["Série 1", "Série 3", "Série 5", "X1", "X3", "X5"] },
  { name: "Chevrolet", models: ["Onix", "Corsa", "Astra", "Vectra", "Cruze", "S10", "Spin", "Tracker"] },
  { name: "Citroën", models: ["C3", "C4", "C4 Cactus", "Berlingo", "Jumpy"] },
  { name: "Fiat", models: ["Uno", "Palio", "Siena", "Strada", "Punto", "Argo", "Cronos", "Ducato"] },
  { name: "Ford", models: ["Fiesta", "Focus", "Ka", "Fusion", "Ranger", "Transit", "EcoSport"] },
  { name: "Honda", models: ["Civic", "Fit", "City", "CR-V", "HR-V", "Accord"] },
  { name: "Hyundai", models: ["HB20", "Creta", "Santa Fé", "Tucson", "Elantra", "HR"] },
  { name: "Jeep", models: ["Renegade", "Compass", "Commander", "Wrangler", "Grand Cherokee"] },
  { name: "Kia", models: ["Sportage", "Sorento", "Rio", "Cerato", "Carnival"] },
  { name: "Mercedes-Benz", models: ["Classe A", "Classe C", "Classe E", "Sprinter", "GLC", "Viano"] },
  { name: "Mitsubishi", models: ["Lancer", "Outlander", "Pajero", "ASX", "Triton"] },
  { name: "Nissan", models: ["March", "Versa", "Sentra", "X-Trail", "Frontier", "Leaf"] },
  { name: "Peugeot", models: ["206", "207", "308", "408", "2008", "3008", "Boxer"] },
  { name: "Renault", models: ["Clio", "Sandero", "Logan", "Duster", "Captur", "Master"] },
  { name: "Subaru", models: ["Impreza", "Forester", "Outback", "XV"] },
  { name: "Suzuki", models: ["Swift", "Vitara", "S-Cross", "Jimny"] },
  { name: "Toyota", models: ["Corolla", "Camry", "Yaris", "Etios", "Hilux", "RAV4", "SW4"] },
  { name: "Volkswagen", models: ["Golf", "Polo", "Virtus", "T-Cross", "Jetta", "Amarok", "Kombi", "Crafter"] },
  { name: "Volvo", models: ["XC40", "XC60", "XC90", "S60", "V60"] },
];

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLocaleLowerCase("pt-BR");
}

export function modelsForBrand(brand: string): string[] {
  const found = vehicleBrands.find((item) => normalize(item.name) === normalize(brand));
  return found?.models ?? [];
}

export function isKnownBrand(brand: string): boolean {
  return modelsForBrand(brand).length > 0;
}
