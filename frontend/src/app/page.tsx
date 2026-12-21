"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ApiError, type ClassView } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApiData } from "@/lib/useApiData";
import { dayKey, dayTitle, nextDays } from "@/lib/dates";
import { useToast } from "@/lib/useToast";
import { ClassCard } from "@/components/ClassCard";
import { ClientOnly } from "@/components/ClientOnly";
import { DayPicker } from "@/components/DayPicker";
import { Button, EmptyState, SkeletonList, Toast } from "@/components/ui";

const DAYS = 7;

export default function SchedulePage() {
  return (
    <div>
      <section className="mt-6 rounded-[2rem] bg-peony px-6 py-10 sm:px-12 sm:py-14 relative overflow-hidden">
        <div className="absolute -right-24 -top-24 h-44 w-44 sm:-right-16 sm:-top-16 sm:h-56 sm:w-56 rounded-full bg-pistachio" aria-hidden />
        <div className="hidden sm:block absolute right-24 -bottom-20 h-40 w-40 rounded-full bg-fuchsia/80" aria-hidden />
        <div className="relative max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-burgundy/80">Reservas del box</p>
          <h1 className="mt-3 font-display text-4xl sm:text-6xl font-extrabold leading-[0.95] text-burgundy">
            Tu lugar en la clase, en dos toques
          </h1>
          <p className="mt-4 text-burgundy/80">
            Mirá los horarios de la semana, cuántos lugares quedan y reservá. Podés cancelar hasta 2 horas antes.
          </p>
        </div>
      </section>
      <ClientOnly>
        <Schedule />
      </ClientOnly>
    </div>
  );
}

function Schedule() {
  const { session, call } = useAuth();
  const [days] = useState(() => nextDays(DAYS));
  const [now, setNow] = useState(() => Date.now());
  const [selected, setSelected] = useState(days[0]);
  const [busyId, setBusyId] = useState<number | null>(null);
  const { data: classes, error, reload } = useApiData<ClassView[]>(`/api/classes?from=${days[0]}&days=${DAYS}`);
  const { toast, show, close } = useToast();

  const counts = useMemo(() => {
    const result: Record<string, number> = {};
    classes?.forEach((c) => {
      const key = dayKey(c.startsAt);
      result[key] = (result[key] ?? 0) + 1;
    });
    return result;
  }, [classes]);

  const ofDay = classes?.filter((c) => dayKey(c.startsAt) === selected) ?? null;

  async function act(item: ClassView) {
    setBusyId(item.id);
    try {
      if (item.bookedByMe) {
        await call(`/api/classes/${item.id}/booking`, { method: "DELETE" });
        show("Cancelaste tu lugar");
      } else {
        await call(`/api/classes/${item.id}/booking`, { method: "POST" });
        show(`Listo, tenés tu lugar en ${item.name}`);
      }
    } catch (e) {
      show(e instanceof ApiError ? e.message : "Algo salió mal", "error");
    } finally {
      setBusyId(null);
      setNow(Date.now());
      reload();
    }
  }

  function actionFor(item: ClassView) {
    if (new Date(item.startsAt).getTime() <= now) {
      return <span className="text-sm text-muted">Ya empezó</span>;
    }
    if (!session) {
      return (
        <Link href="/ingresar" className="text-sm font-semibold text-fuchsia hover:underline underline-offset-4">
          Ingresá para reservar
        </Link>
      );
    }
    if (item.bookedByMe) {
      return (
        <Button variant="outline" busy={busyId === item.id} onClick={() => act(item)}>
          Cancelar
        </Button>
      );
    }
    return (
      <Button busy={busyId === item.id} disabled={item.spotsLeft === 0} onClick={() => act(item)}>
        {item.spotsLeft === 0 ? "Sin lugar" : "Reservar"}
      </Button>
    );
  }

  return (
    <section className="mt-10">
      <h2 className="mb-4 font-display text-2xl sm:text-3xl font-extrabold text-burgundy first-letter:uppercase">
        {dayTitle(selected)}
      </h2>
      <DayPicker days={days} selected={selected} onSelect={setSelected} counts={classes ? counts : undefined} />

      <div className="mt-6 space-y-4">
        {error ? (
          <EmptyState title="No pudimos cargar las clases" text={error}>
            <Button variant="outline" onClick={reload}>
              Reintentar
            </Button>
          </EmptyState>
        ) : ofDay === null ? (
          <SkeletonList />
        ) : ofDay.length === 0 ? (
          <EmptyState title="No hay clases este día" text="Elegí otro día de la semana." />
        ) : (
          ofDay.map((item) => (
            <ClassCard key={item.id} item={item} action={actionFor(item)} past={new Date(item.startsAt).getTime() <= now} />
          ))
        )}
      </div>

      {toast && <Toast {...toast} onClose={close} />}
    </section>
  );
}
