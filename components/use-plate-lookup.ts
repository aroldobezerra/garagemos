"use client";

import { useEffect, useRef } from "react";
import {
  useWatch,
  type Control,
  type FieldValues,
  type Path,
  type UseFormGetValues,
  type UseFormSetValue,
} from "react-hook-form";
import { lookupVehicleByPlate, normalizePlate } from "@/lib/plate-lookup";

interface PlateLookupArgs<T extends FieldValues> {
  control: Control<T>;
  setValue: UseFormSetValue<T>;
  getValues: UseFormGetValues<T>;
  platePath: Path<T>;
  onFound?: () => void;
  onError?: (message: string) => void;
}

/** Pré-preenche campos vazios quando a placa é encontrada na API externa ou base local. */
export function usePlateLookup<T extends FieldValues>({
  control,
  setValue,
  getValues,
  platePath,
  onFound,
  onError,
}: PlateLookupArgs<T>): void {
  const plate = useWatch({ control, name: platePath });
  const appliedPlate = useRef("");

  useEffect(() => {
    let cancelled = false;
    const value = normalizePlate(String(plate ?? ""));
    if (value.length < 7) {
      appliedPlate.current = "";
      return;
    }
    if (value === appliedPlate.current) return;

    (async () => {
      try {
        const vehicle = await lookupVehicleByPlate(value);
        if (cancelled) return;
        if (!vehicle) {
          onError?.("Placa não encontrada na base de dados. Preencha os campos manualmente.");
          return;
        }
        appliedPlate.current = value;
        for (const [field, fieldValue] of Object.entries(vehicle)) {
          const path = field as Path<T>;
          if (String(getValues(path) ?? "").trim()) continue;
          setValue(path, fieldValue as never, { shouldDirty: true, shouldValidate: false });
        }
        onFound?.();
      } catch (error) {
        if (cancelled) return;
        onError?.("Erro ao consultar placa. Preencha os campos manualmente.");
        console.error("Plate lookup error:", error);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [control, getValues, onError, onFound, plate, setValue]);
}
