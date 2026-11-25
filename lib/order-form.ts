import { z } from "zod";
import { toDateTimeLocal } from "@/lib/format";
import type { ServiceOrder } from "@/lib/types";

export const orderFormSchema = z.object({
  clientId: z.string().min(1, "Escolha o cliente."),
  vehicleId: z.string().min(1, "Escolha o veículo."),
  responsibleId: z.string().min(1, "Escolha o responsável."),
  situation: z.string().min(1, "Escolha a situação."),
  location: z.string().min(1, "Escolha a localização."),
  km: z.string(),
  entryAt: z.string().min(1, "Informe a entrada."),
  forecastAt: z.string().min(1, "Informe a previsão de entrega."),
  tow: z.boolean(),
  reservice: z.boolean(),
  internalNotes: z.string(),
  customerDescription: z.string(),
});

export type OrderFormValues = z.infer<typeof orderFormSchema>;

export const emptyOrderForm: OrderFormValues = {
  clientId: "",
  vehicleId: "",
  responsibleId: "",
  situation: "",
  location: "",
  km: "",
  entryAt: "",
  forecastAt: "",
  tow: false,
  reservice: false,
  internalNotes: "",
  customerDescription: "",
};

/** Converte a ordem persistida em valores do formulário, sem devolver NaN em km. */
export function orderFormValues(order: ServiceOrder): OrderFormValues {
  return {
    clientId: order.clientId,
    vehicleId: order.vehicleId,
    responsibleId: order.responsibleId,
    situation: order.situation,
    location: order.location,
    km: order.km,
    entryAt: toDateTimeLocal(order.entryAt),
    forecastAt: toDateTimeLocal(order.forecastAt),
    tow: order.tow,
    reservice: order.reservice,
    internalNotes: order.internalNotes,
    customerDescription: order.customerDescription,
  };
}
