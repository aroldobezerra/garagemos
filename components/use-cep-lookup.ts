"use client";

import { useEffect, useRef, useState } from "react";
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

/** Preenche endereço quando o CEP atinge 8 dígitos — usa base local + ViaCEP + BrasilAPI. */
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
  const [isLoading, setIsLoading] = useState(false);
  const callbacks = useRef({ onFound, onMissing });

  useEffect(() => {
    callbacks.current = { onFound, onMissing };
  }, [onFound, onMissing]);

  useEffect(() => {
    const digits = normalizeCep(String(cep ?? ""));
    if (digits.length < 8) {
      appliedCep.current = "";
      return;
    }
    if (digits === appliedCep.current) return;
    appliedCep.current = digits;

    let cancelled = false;
    setIsLoading(true);

    function applyMissing() {
      for (const field of ["street", "district", "city", "state", "ibge"] as const) {
        setValue(`${addressPrefix}.${field}` as Path<T>, "" as never, {
          shouldDirty: true,
          shouldValidate: false,
        });
      }
      appliedCep.current = "";
      callbacks.current.onMissing?.(digits);
    }

    lookupAddressByCep(digits).then((address) => {
      if (cancelled) return;
      setIsLoading(false);
      if (!address) {
        applyMissing();
        return;
      }
      for (const [field, value] of Object.entries(address)) {
        setValue(`${addressPrefix}.${field}` as Path<T>, value as never, {
          shouldDirty: true,
          shouldValidate: false,
        });
      }
      callbacks.current.onFound?.();
    }).catch(() => {
      if (!cancelled) {
        setIsLoading(false);
        applyMissing();
      }
    });

    return () => {
      cancelled = true;
    };
  }, [addressPrefix, cep, cepPath, control, setValue]);
}
