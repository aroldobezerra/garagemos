import { Metadata } from "next";
import PricingPage from "@/components/pricing/PricingPage";

export const metadata: Metadata = {
  title: "Preços - GaragemOS | Planos para Oficinas Mecânicas",
  description: "Planos transparentes para oficinas mecânicas. Essential R$ 199/mês, Growth R$ 399/mês, Scale personalizado. 14 dias grátis, sem cartão, cancelamento 1 clique.",
  keywords: ["preços oficina mecânica", "sistema gestão oficina preço", "software oficina mecânica planos", "ERP oficina mecânica valor"],
  openGraph: {
    title: "Preços - GaragemOS",
    description: "Planos transparentes para oficinas. Essential R$ 199, Growth R$ 399, Scale personalizado. 14 dias grátis.",
    type: "website",
  },
};

export default function PricingRoutePage() {
  return <PricingPage />;
}
