"use client";

import { useEffect, useState } from "react";
import { useData } from "@/components/data-provider";
import { Badge } from "@/components/ui/badge";
import { EmptyState, PageHeader, Skeleton } from "@/components/ui/layout";
import { formatDateTime } from "@/lib/format";
import type { Appointment } from "@/lib/types";

const channelLabel = { sms: "SMS", email: "E-mail", none: "Sem aviso" } as const;

export default function AgendaPage() {
  const { store, revision } = useData();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [responsible, setResponsible] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    store.listAppointments().then((value) => {
      if (active) {
        setAppointments(value);
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [store, revision]);

  const people = Array.from(new Set(appointments.map((item) => item.responsible)));
  const visible = responsible ? appointments.filter((item) => item.responsible === responsible) : appointments;

  return (
    <>
      <PageHeader eyebrow="Operação" title="Agenda e alertas" description="Horários marcados com a oficina e o aviso combinado com cada cliente." />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <label htmlFor="filtro-responsavel" className="text-xs font-semibold text-text">Responsável</label>
        <select
          id="filtro-responsavel"
          value={responsible}
          onChange={(event) => setResponsible(event.target.value)}
          className="h-input-md rounded-sm border border-border-input bg-surface px-3 text-sm"
        >
          <option value="">Todos</option>
          {people.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="grid gap-2" aria-busy="true"><Skeleton /><Skeleton /><Skeleton /></div>
      ) : visible.length === 0 ? (
        <EmptyState title="Agenda livre" description="Quando houver compromissos, eles aparecem aqui." />
      ) : (
        <ul className="grid gap-2">
          {visible.map((item) => (
            <li key={item.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-border bg-surface p-4 shadow-card">
              <div className="grid gap-1">
                <p className="text-sm font-semibold text-text">{item.title}</p>
                <p className="text-xs text-muted">{formatDateTime(item.startsAt)} · {item.responsible}</p>
                <p className="text-xs text-muted">{item.plate}</p>
                {item.notes && <p className="mt-1 text-sm text-text">{item.notes}</p>}
              </div>
              <Badge tone={item.channel === "none" ? "muted" : "accent"} label={channelLabel[item.channel]}>{channelLabel[item.channel]}</Badge>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
