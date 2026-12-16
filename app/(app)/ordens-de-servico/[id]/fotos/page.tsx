"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { InputField } from "@/components/ui/field";
import { EmptyState, PageHeader, Skeleton } from "@/components/ui/layout";
import { useData } from "@/components/data-provider";
import { useOrderBasics } from "@/components/use-order-basics";
import { formatDateTime } from "@/lib/format";
import type { Photo } from "@/lib/types";

const MAX_BYTES = 700_000;

export default function FotosOrdemPage() {
  const { id, order, vehicle, loading: orderLoading } = useOrderBasics();
  const { store, revision, refresh } = useData();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [dataUrl, setDataUrl] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    store.listPhotos(id).then((value) => {
      if (active) {
        setPhotos(value);
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [store, revision, id]);

  function pickFile(file: File | undefined) {
    setError("");
    if (!file) {
      setDataUrl("");
      return;
    }
    if (!file.type.startsWith("image/")) {
      setError("Escolha um arquivo de imagem.");
      setDataUrl("");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("Imagem grande demais para a demonstração. Escolha um arquivo abaixo de 700 KB.");
      setDataUrl("");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setDataUrl(String(reader.result ?? ""));
    reader.onerror = () => setError("Não foi possível ler a imagem.");
    reader.readAsDataURL(file);
  }

  async function save() {
    if (!dataUrl) {
      setError("Selecione uma imagem antes de salvar.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await store.addPhoto(id, { title: title || "Foto do atendimento", caption, dataUrl });
      setTitle("");
      setCaption("");
      setDataUrl("");
      refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível salvar a foto.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(photoId: string) {
    await store.removePhoto(id, photoId);
    refresh();
  }

  if (orderLoading || loading) return <div className="grid gap-4" aria-busy="true"><Skeleton className="w-48" /><Skeleton /><Skeleton /></div>;
  if (!order) return null;

  return (
    <>
      <PageHeader
        eyebrow={`${order.number} · ${vehicle?.plate ?? "—"}`}
        title="Fotos do atendimento"
        description="Evidências ficam ligadas à ordem. O envio para armazenamento assinado entra com o backend."
        actions={<Link href={`/ordens-de-servico/${id}`} className="inline-flex h-input-sm items-center rounded-sm border border-border-input px-4 text-xs font-semibold text-text">Voltar ao painel</Link>}
      />

      <section className="grid gap-4 rounded-lg border border-border bg-surface p-4 shadow-card">
        <div className="grid gap-1">
          <label htmlFor="foto-arquivo" className="text-xs font-semibold text-text">Imagem</label>
          <input
            id="foto-arquivo"
            type="file"
            accept="image/*"
            onChange={(event) => pickFile(event.target.files?.[0])}
            className="text-sm text-muted"
          />
        </div>
        <InputField label="Título" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Ex.: desgaste da pastilha" />
        <InputField label="Legenda" value={caption} onChange={(event) => setCaption(event.target.value)} placeholder="O que aparece na imagem?" />
        {dataUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={dataUrl} alt="Prévia da imagem selecionada" className="max-h-dialog w-full rounded-sm object-contain" />
        )}
        {error && <p role="alert" className="rounded-sm border border-danger bg-danger-surface px-4 py-2 text-sm text-danger">{error}</p>}
        <div className="flex justify-end"><Button onClick={() => void save()} loading={saving} disabled={!dataUrl}>Adicionar foto</Button></div>
      </section>

      <section className="mt-4" aria-labelledby="galeria-titulo">
        <h2 id="galeria-titulo" className="mb-2 text-sm font-semibold text-text">Galeria ({photos.length})</h2>
        {photos.length === 0 ? (
          <EmptyState title="Sem fotos ainda" description="Registre a condição encontrada antes de começar o serviço." />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((photo) => (
              <li key={photo.id} className="grid gap-2 overflow-hidden rounded-lg border border-border bg-surface p-4 shadow-card">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.dataUrl} alt={photo.caption || photo.title} className="aspect-video w-full rounded-sm object-cover" />
                <div className="grid gap-1">
                  <p className="text-sm font-semibold text-text">{photo.title}</p>
                  <p className="text-xs text-muted">{photo.caption || "Sem legenda"}</p>
                  <p className="text-xs text-muted">{formatDateTime(photo.createdAt)}</p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => void remove(photo.id)}>Remover</Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
