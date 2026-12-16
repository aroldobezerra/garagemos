"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ScanLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { normalizeBarcode } from "@/lib/barcode";
import { cn } from "@/lib/format";

type Detector = { detect(source: HTMLVideoElement): Promise<Array<{ rawValue: string }>> };
type DetectorCtor = new () => Detector;
type BarcodeWindow = Window & { BarcodeDetector?: DetectorCtor };

function focusNextField(input: HTMLInputElement | null) {
  const form = input?.form;
  if (!input || !form) return;

  const fields = Array.from(
    form.querySelectorAll<HTMLElement>(
      'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])',
    ),
  );
  const index = fields.indexOf(input);
  if (index === -1) return;
  fields.slice(index + 1).find((field) => field.offsetParent !== null)?.focus();
}

export function BarcodeField({
  id,
  value,
  error,
  onChange,
  onScan,
  advanceFocus = true,
  hint = "Digite, cole ou leia com a câmera. Enter confirma.",
}: {
  id: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  onScan?: (value: string) => void;
  advanceFocus?: boolean;
  hint?: string;
}) {
  const [open, setOpen] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const onChangeRef = useRef(onChange);
  const onScanRef = useRef(onScan);

  useEffect(() => {
    onChangeRef.current = onChange;
    onScanRef.current = onScan;
  }, [onChange, onScan]);

  const commit = useCallback((raw: string) => {
    const code = normalizeBarcode(raw);
    onChangeRef.current(code);
    onScanRef.current?.(code);

    window.requestAnimationFrame(() => {
      if (advanceFocus) focusNextField(inputRef.current);
      else inputRef.current?.focus();
    });
  }, [advanceFocus]);

  const commitRef = useRef(commit);
  useEffect(() => {
    commitRef.current = commit;
  }, [commit]);

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const isEnter = event.key === "Enter" || event.key === "NumpadEnter";
    const isTab = event.key === "Tab" && !event.shiftKey;
    if (!isEnter && !isTab) return;

    const code = normalizeBarcode(value);
    if (!code && !isEnter) return;

    event.preventDefault();
    if (!code) return;
    commit(code);
  }

  useEffect(() => {
    if (!open) return;
    let active = true;
    let timer: number | undefined;
    let stream: MediaStream | null = null;
    setCameraError("");

    async function start() {
      const DetectorClass = (window as BarcodeWindow).BarcodeDetector;
      if (!DetectorClass) {
        setCameraError("Este navegador não lê códigos por câmera. Digite o código manualmente.");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        const video = videoRef.current;
        if (!active || !video) return;
        video.srcObject = stream;
        await video.play();
        const detector = new DetectorClass();
        const tick = async () => {
          if (!active) return;
          try {
            const raw = (await detector.detect(video))[0]?.rawValue?.trim();
            if (raw) {
              commitRef.current(raw);
              setOpen(false);
              return;
            }
          } catch {
            // Quadro sem leitura: tenta novamente.
          }
          timer = window.setTimeout(tick, 250);
        };
        void tick();
      } catch {
        setCameraError("Não foi possível abrir a câmera. Verifique a permissão ou digite o código.");
      }
    }
    void start();

    return () => {
      active = false;
      if (timer !== undefined) window.clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [open]);

  return (
    <>
      <div className="form-group">
        <label htmlFor={id} className="form-label">Código de barras</label>
        <div className="flex gap-2">
          <input
            ref={inputRef}
            id={id}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={handleKeyDown}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-invalid={error ? true : undefined}
            className={cn(
              "input-field block w-full rounded-lg border border-border-input bg-surface px-4 py-3 text-base text-text focus:border-accent focus:outline-none",
              error && "border-danger",
            )}
          />
          <Button type="button" variant="outline" onClick={() => setOpen(true)} aria-label="Ler código de barras com a câmera">
            <ScanLine className="h-4 w-4" /> Ler
          </Button>
        </div>
        <span className="mt-1 block text-xs text-text-muted">{hint}</span>
        {error && <span role="alert" className="mt-1 block text-xs text-danger">{error}</span>}
      </div>

      <Dialog open={open} onClose={() => setOpen(false)} title="Ler código de barras" description="Aponte a câmera para o código.">
        <video
          ref={videoRef}
          muted
          playsInline
          aria-label="Imagem da câmera"
          className="max-h-[50vh] w-full rounded-lg bg-black object-contain"
        />
        {cameraError && <p role="alert" className="mt-3 text-sm text-danger">{cameraError}</p>}
      </Dialog>
    </>
  );
}

export function DuplicateBarcodeDialog({ open, productName, canDelete, loading, onReplace, onClose }: {
  open: boolean;
  productName: string;
  canDelete: boolean;
  loading: boolean;
  onReplace: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Código de barras repetido"
      description={`O código já está no produto "${productName}".`}
    >
      <p className="text-sm text-text-muted">Escolha outro código{canDelete ? " ou remova o produto duplicado." : "."}</p>
      <div className="mt-4 flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onClose}>Voltar</Button>
        {canDelete && (
          <Button type="button" variant="danger" loading={loading} onClick={onReplace}>Excluir duplicado e salvar</Button>
        )}
      </div>
    </Dialog>
  );
}
