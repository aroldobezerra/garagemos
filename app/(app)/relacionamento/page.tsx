"use client";

import { useEffect, useState } from "react";
import { useData } from "@/components/data-provider";
import { Button } from "@/components/ui/button";
import { Card, EmptyState, PageHeader, Skeleton, Tabs } from "@/components/ui/layout";
import { InputField, SelectField, TextareaField } from "@/components/ui/field";
import { formatCents, formatDate } from "@/lib/format";
import { Heart, Users, Star, ClipboardList, Cake, Mail } from "lucide-react";
import type { Client, NPS, NPSInput } from "@/lib/types";

const npsCategories: Record<string, { label: string; tone: string }> = {
  promotor: { label: "Promotores (9-10)", tone: "success" },
  neutro: { label: "Neutros (7-8)", tone: "warning" },
  detrator: { label: "Detratores (0-6)", tone: "danger" },
};

export default function RelacionamentoPage() {
  const { store, revision, session } = useData();
  const [clients, setClients] = useState<Client[]>([]);
  const [npsList, setNpsList] = useState<NPS[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"nps" | "aniversariantes" | "visitas">("nps");
  const [npsScore, setNpsScore] = useState<NPSInput["score"] | null>(null);
  const [npsComment, setNpsComment] = useState("");
  const [selectedClientId, setSelectedClientId] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([store.listClients(), store.listNPS()]).then(([cs, ns]) => {
      if (!active) return;
      setClients(cs);
      setNpsList(ns);
      setLoading(false);
    });
    return () => { active = false; };
  }, [store, revision]);

  const today = new Date();
  const currentMonth = today.getMonth();
  const aniversariantes = clients.filter((c) => {
    if (!c.birthDate) return false;
    const d = new Date(c.birthDate);
    return d.getMonth() === currentMonth;
  });

  const totalNPS = npsList.length;
  const promoters = npsList.filter((n) => n.score >= 9).length;
  const detractors = npsList.filter((n) => n.score <= 6).length;
  const npsIndex = totalNPS > 0 ? Math.round(((promoters - detractors) / totalNPS) * 100) : 0;

  const clientVisits = clients.map((c) => {
    return { client: c, visits: 0 };
  });

  async function saveNPS() {
    if (!selectedClientId || npsScore === null) return;
    setMessage("");
    try {
      await store.saveNPS({ clientId: selectedClientId, score: npsScore, comment: npsComment || undefined });
      setNpsScore(null);
      setNpsComment("");
      setSelectedClientId("");
      const ns = await store.listNPS();
      setNpsList(ns);
      setMessage("Avaliação NPS registrada com sucesso!");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível salvar a avaliação.");
    }
  }

  if (loading) {
    return <div className="grid gap-4" aria-busy="true"><Skeleton /><Skeleton /><Skeleton /></div>;
  }

  return (
    <>
      <PageHeader
        eyebrow="Relacionamento"
        title="Relacionamento com o Cliente"
        description="Pesquisa de satisfação (NPS), aniversariantes e histórico de visitas."
        actions={
          <div className="flex items-center gap-3">
            <Button variant="secondary" onClick={() => window.location.assign("/clientes")}>
              Todos os Clientes
            </Button>
          </div>
        }
      />

      {message && (
        <p role="status" className="mb-4 rounded-md border border-success bg-success-surface px-3 py-2 text-sm text-success">
          {message}
        </p>
      )}

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "nps" | "aniversariantes" | "visitas")} items={[
        { id: "nps", label: "Pesquisa NPS" },
        { id: "aniversariantes", label: "Aniversariantes" },
        { id: "visitas", label: "Histórico de Visitas" },
      ]} className="mb-6" />

      {/* TAB: NPS */}
      {activeTab === "nps" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-text">Nova Avaliação NPS</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                label="Cliente"
                error={!selectedClientId ? "Selecione um cliente" : undefined}
                onChange={(e) => setSelectedClientId(e.target.value)}
              >
                <option value="">Selecione o cliente</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </SelectField>
              <div className="sm:col-span-2">
                <p className="text-xs font-semibold text-text-subtle mb-2">Quão provavelmente você recomendaria nossa oficina?</p>
                <div className="grid grid-cols-10 gap-1">
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setNpsScore(s as NPSInput["score"])}
                      className={`aspect-square rounded-lg border flex items-center justify-center text-xs font-semibold transition-colors ${
                        npsScore === s
                          ? "bg-accent text-on-accent border-accent shadow-[0_0_12px_rgba(217,119,6,0.4)]"
                          : "bg-white/5 border-white/10 text-white/60 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <TextareaField
                label="Comentário (opcional)"
                rows={3}
                value={npsComment}
                onChange={(e) => setNpsComment(e.target.value)}
                className="sm:col-span-2"
              />
            </div>
            <div className="flex items-end pt-4 sm:col-span-2">
              <Button
                type="button"
                onClick={saveNPS}
                disabled={!selectedClientId || npsScore === null}
                className="w-full bg-accent text-on-accent"
              >
                Registrar Avaliação
              </Button>
            </div>
          </Card>

          <Card className="lg:col-span-1">
            <h2 className="text-sm font-semibold text-text mb-4">Índice NPS</h2>
            <div className="text-4xl font-bold text-text mb-1">{npsIndex}</div>
            <div className="text-xs text-text-muted mb-6">
              {totalNPS} avaliação{totalNPS !== 1 ? "s" : ""}
            </div>
            <div className="grid gap-2 mb-6">
              {Object.entries(npsCategories).map(([key, cat]) => {
                const count = key === "promotor" ? promoters : key === "neutro" ? npsList.filter((n) => n.score >= 7 && n.score <= 8).length : detractors;
                const pct = totalNPS > 0 ? Math.round((count / totalNPS) * 100) : 0;
                return (
                  <div key={key} className="flex items-center gap-2">
                    <Badge tone={cat.tone} label={cat.label}>
                      {cat.label}
                    </Badge>
                    <span className="text-xs text-text-muted">{count} ({pct}%)</span>
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-text-muted">
              NPS = % Promotores - % Detratores. Escala de 0 a 10.
            </p>
          </Card>
        </div>
      )}

      {/* TAB: ANIVERSARIANTES */}
      {activeTab === "aniversariantes" && (
        <Card>
          <h2 className="text-sm font-semibold text-text mb-4">Aniversariantes do Mês</h2>
          {aniversariantes.length === 0 ? (
            <EmptyState title="Sem aniversariantes" description="Não há clientes aniversariantes neste mês." />
          ) : (
            <div className="grid gap-2">
              {aniversariantes.map((c) => {
                const d = new Date(c.birthDate!);
                return (
                  <div key={c.id} className="flex items-center justify-between p-3 rounded-lg border border-border bg-surface">
                    <div className="flex items-center gap-3">
                      <Cake className="w-5 h-5 text-warning" aria-hidden="true" />
                      <div>
                        <p className="text-sm font-semibold text-text">{c.name}</p>
                        <p className="text-xs text-text-muted">{c.email || c.phones[0] || "—"}</p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-accent">{d.getDate().toString().padStart(2, "0")}/{String(d.getMonth() + 1).padStart(2, "0")}</span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {/* TAB: VISITAS */}
      {activeTab === "visitas" && (
        <Card>
          <h2 className="text-sm font-semibold text-text mb-4">Histórico de Visitas</h2>
          <p className="text-xs text-text-muted mb-4">Últimas ordens de serviço por cliente.</p>
          <div className="w-full min-w-0 overflow-hidden rounded-lg border border-card-border bg-card shadow-card">
            {clients.length === 0 ? (
              <div className="px-6 py-12 text-center"><EmptyState title="Nenhum cliente" description="Cadastre clientes para ver o histórico de visitas." /></div>
            ) : (
              <>
                <div className="grid gap-3 p-3 md:hidden">
                  {clients.map((c) => (
                    <article key={c.id} className="grid gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm">
                      <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Cliente</p><p className="font-semibold text-text">{c.name}</p></div><Badge tone="neutral">Sem visitas</Badge></div>
                      <dl className="grid grid-cols-2 gap-3 text-sm"><div><dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Veículo / Placa</dt><dd className="text-text-muted">—</dd></div><div><dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Última OS</dt><dd className="text-text-muted">—</dd></div></dl>
                    </article>
                  ))}
                </div>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="bg-surface-muted text-xs uppercase tracking-wider text-text-subtle"><tr><th scope="col" className="px-6 py-3">Cliente</th><th scope="col" className="px-6 py-3">Veículo / Placa</th><th scope="col" className="px-6 py-3">Última OS</th><th scope="col" className="px-6 py-3 text-right">Situação</th></tr></thead>
                    <tbody className="divide-y border-border/50">
                      {clients.map((c) => (
                        <tr key={c.id} className="hover:bg-surface-muted"><td className="px-6 py-3 font-semibold text-text">{c.name}</td><td className="px-6 py-3 text-sm text-text-muted">—</td><td className="px-6 py-3 text-sm text-text-muted">—</td><td className="px-6 py-3 text-right"><Badge tone="neutral">Sem visitas</Badge></td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </Card>
      )}
    </>
  );
}

function Badge({ tone = "neutral", children, label }: { tone?: string; children: React.ReactNode; label?: string }) {
  const tones: Record<string, string> = {
    success: "bg-success-surface text-success",
    warning: "bg-warning-surface text-warning",
    danger: "bg-danger-surface text-danger",
    info: "bg-info-surface text-info",
    neutral: "bg-surface-muted text-text-muted",
    accent: "bg-accent-surface text-accent",
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`} aria-label={label}>
      {children}
    </span>
  );
}