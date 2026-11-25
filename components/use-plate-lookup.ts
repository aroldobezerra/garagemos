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
}

/** Pré-preenche campos vazios quando a placa está na base local; nunca substitui digitação. */
export function usePlateLookup<T extends FieldValues>({
  control,
  setValue,
  getValues,
  platePath,
  onFound,
}: PlateLookupArgs<T>): void {
  const plate = useWatch({ control, name: platePath });
  const appliedPlate = useRef("");

  useEffect(() => {
    const value = normalizePlate(String(plate ?? ""));
    if (value.length < 7) {
      appliedPlate.current = "";
      return;
    }
    if (value === appliedPlate.current) return;
    const vehicle = lookupVehicleByPlate(value);
    if (!vehicle) return;
    appliedPlate.current = value;
    for (const [field, fieldValue] of Object.entries(vehicle)) {
      const path = field as Path<T>;
      if (String(getValues(path) ?? "").trim()) continue;
      setValue(path, fieldValue as never, { shouldDirty: true, shouldValidate: false });
    }
    onFound?.();
  }, [control, getValues, onFound, plate, setValue]);
}
