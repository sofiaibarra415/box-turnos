"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ApiError, type Attendee, type ClassInput, type ClassView } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApiData } from "@/lib/useApiData";
import { boxLocalToInstant, dayKey, dayTitle, nextDays, timeOf } from "@/lib/dates";
import { useToast } from "@/lib/useToast";
import { ClassCard } from "@/components/ClassCard";
import { ClientOnly } from "@/components/ClientOnly";
import { DayPicker } from "@/components/DayPicker";
import { Button, EmptyState, Field, SkeletonList, Toast } from "@/components/ui";

const DAYS = 14;

export default function AdminPage() {
  return (
    <div className="mt-8">
      <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-burgundy">Administrar clases</h1>
      <p className="mt-2 text-muted">Armá la grilla de las próximas dos semanas y mirá quién viene a cada clase.</p>
      <ClientOnly>
        <Admin />
      </ClientOnly>
    </div>
  );
}

function Admin() {
  const { session, call } = useAuth();
  const isAdmin = session?.user.role === "ADMIN";
  const [days] = useState(() => nextDays(DAYS));
  const [selected, setSelected] = useState(days[0]);
  const { data: classes, reload } = useApiData<ClassView[]>(isAdmin ? `/api/classes?from=${days[0]}&days=${DAYS}` : null);
  const [openId, setOpenId] = useState<number | null>(null);
  const attendees = useApiData<Attendee[]>(openId ? `/api/admin/classes/${openId}/attendees` : null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const { toast, show, close } = useToast();

  const counts = useMemo(() => {
    const result: Record<string, number> = {};
    classes?.forEach((c) => {
      const key = dayKey(c.startsAt);
      result[key] = (result[key] ?? 0) + 1;
    });
    return result;
  }, [classes]);

  async function remove(item: ClassView) {
    const warning = item.booked > 0 ? ` Hay ${item.booked} personas anotadas y van a perder su lugar.` : "";
    if (!window.confirm(`¿Borrar ${item.name} de las ${timeOf(item.startsAt)}?${warning}`)) {
      return;
    }
    setBusyId(item.id);
    try {
      await call(`/api/admin/classes/${item.id}`, { method: "DELETE" });
      show("Clase borrada");
    } catch (e) {
      show(e instanceof ApiError ? e.message : "No pudimos borrar la clase", "error");
    } finally {
      setBusyId(null);
      reload();
    }
  }

  if (!isAdmin) {
    return (
      <div className="mt-8">
        <EmptyState title="Esta sección es solo para coaches" text="Ingresá con una cuenta de coach para armar la grilla.">
          <Link href="/ingresar" className="rounded-full bg-burgundy px-6 py-3 text-sm font-semibold text-cream">
            Ingresar
          </Link>
        </EmptyState>
      </div>
    );
  }

  const ofDay = classes?.filter((c) => dayKey(c.startsAt) === selected) ?? null;

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px] items-start">
      <section className="min-w-0">
        <h2 className="mb-4 font-display text-2xl font-extrabold text-burgundy first-letter:uppercase">{dayTitle(selected)}</h2>
        <DayPicker days={days} selected={selected} onSelect={setSelected} counts={classes ? counts : undefined} />
        <div className="mt-6 space-y-4">
          {ofDay === null ? (
            <SkeletonList />
          ) : ofDay.length === 0 ? (
            <EmptyState title="No hay clases este día" text="Creá una con el formulario." />
          ) : (
            ofDay.map((item) => (
              <ClassCard
                key={item.id}
                item={item}
                action={
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setOpenId(openId === item.id ? null : item.id)}>
                      {openId === item.id ? "Ocultar" : "Anotados"}
                    </Button>
                    <Button variant="ghost" busy={busyId === item.id} onClick={() => remove(item)}>
                      Borrar
                    </Button>
                  </div>
                }
                footer={
                  openId === item.id && (
                    <div className="mt-5 border-t border-line pt-4">
                      {attendees.error ? (
                        <p className="text-sm text-orange">{attendees.error}</p>
                      ) : attendees.data === null ? (
                        <p className="text-sm text-muted">Cargando...</p>
                      ) : attendees.data.length === 0 ? (
                        <p className="text-sm text-muted">Todavía no se anotó nadie.</p>
                      ) : (
                        <ol className="grid gap-x-6 gap-y-2 sm:grid-cols-2 text-sm">
                          {attendees.data.map((a, i) => (
                            <li key={a.userId} className="flex gap-3">
                              <span className="w-5 text-right text-muted">{i + 1}</span>
                              <span className="font-medium">{a.name}</span>
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  )
                }
              />
            ))
          )}
        </div>
      </section>

      <NewClassForm
        defaultDate={selected}
        onCreated={(created) => {
          show(`${created.name} creada`);
          setSelected(dayKey(created.startsAt));
          reload();
        }}
        onError={(message) => show(message, "error")}
      />
      {toast && <Toast {...toast} onClose={close} />}
    </div>
  );
}

function NewClassForm({ defaultDate, onCreated, onError }: {
  defaultDate: string;
  onCreated: (created: ClassView) => void;
  onError: (message: string) => void;
}) {
  const { call } = useAuth();
  const [form, setForm] = useState({ name: "CrossFit", coach: "", date: "", time: "18:00", durationMinutes: "60", capacity: "12" });
  const [busy, setBusy] = useState(false);
  const date = form.date || defaultDate;

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [key]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const body: ClassInput = {
      name: form.name,
      coach: form.coach,
      startsAt: boxLocalToInstant(date, form.time),
      durationMinutes: Number(form.durationMinutes),
      capacity: Number(form.capacity),
    };
    try {
      const created = await call<ClassView>("/api/admin/classes", { method: "POST", body });
      onCreated(created);
    } catch (err) {
      onError(err instanceof ApiError ? err.message : "No pudimos crear la clase");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="rounded-[2rem] bg-peony p-6 lg:sticky lg:top-6">
      <h2 className="font-display text-2xl font-extrabold text-burgundy">Nueva clase</h2>
      <div className="mt-5 space-y-4">
        <Field label="Clase" required value={form.name} onChange={set("name")} />
        <Field label="Coach" required value={form.coach} onChange={set("coach")} placeholder="Nombre del coach" />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Día" type="date" required value={date} onChange={set("date")} />
          <Field label="Hora" type="time" required value={form.time} onChange={set("time")} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Minutos" type="number" min={15} max={240} required value={form.durationMinutes} onChange={set("durationMinutes")} />
          <Field label="Cupo" type="number" min={1} max={100} required value={form.capacity} onChange={set("capacity")} />
        </div>
      </div>
      <Button type="submit" className="mt-6 w-full py-3" busy={busy}>
        Crear clase
      </Button>
    </form>
  );
}
