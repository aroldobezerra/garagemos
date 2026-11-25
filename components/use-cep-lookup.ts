"use client";

import { useEffect, useRef } from "react";
import { useWatch, type Control, type FieldValues, type Path, type UseFormSetValue } from "react-hook-form";
import { lookupAddressByCep, normalizeCep } from "@/lib/cep-lookup";

interface CepLookupArgs<T extends FieldValues> {
  control: Control<T>;
  setValue: UseFormSetValue<T>;
  cepPath: Path<T>;
  addressPrefix: string;
  onFound?: () => void;
  onMissing?: (cep: string) => void;
}

/** Preenche endereço quando o CEP atinge 8 dígitos e existe na base local. */
export function useCepLookup<T extends FieldValues>({
  control,
  setValue,
  cepPath,
  addressPrefix,
  onFound,
  onMissing,
}: CepLookupArgs<T>): void {
  const cep = useWatch({ control, name: cepPath });
  const appliedCep = useRef("");

  useEffect(() => {
    const digits = normalizeCep(String(cep ?? ""));
    if (digits.length < 8) {
      appliedCep.current = "";
      return;
    }
    if (digits === appliedCep.current) return;
    appliedCep.current = digits;
    const address = lookupAddressByCep(digits);
    if (!address) {
      onMissing?.(digits);
      return;
    }
    for (const [field, value] of Object.entries(address)) {
      setValue(`${addressPrefix}.${field}` as Path<T>, value as never, {
        shouldDirty: true,
        shouldValidate: false,
      });
    }
    onFound?.();
  }, [addressPrefix, cep, control, onFound, onMissing, setValue]);
}
