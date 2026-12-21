"use client";

import Link from "next/link";
import { useState } from "react";
import { ApiError, type ClassView } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApiData } from "@/lib/useApiData";
import { longDay } from "@/lib/dates";
import { useToast } from "@/lib/useToast";
import { ClassCard } from "@/components/ClassCard";
import { ClientOnly } from "@/components/ClientOnly";
import { Button, EmptyState, SkeletonList, Toast } from "@/components/ui";

const CANCEL_LIMIT_MS = 2 * 60 * 60 * 1000;

export default function MyBookingsPage() {
  return (
    <div className="mt-8">
      <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-burgundy">Mis turnos</h1>
      <p className="mt-2 text-muted">Tus próximas clases. Podés cancelar hasta 2 horas antes.</p>
      <ClientOnly>
        <MyBookings />
      </ClientOnly>
    </div>
  );
}

function MyBookings() {
  const { session, call } = useAuth();
  const { data: items, error, reload } = useApiData<ClassView[]>(session ? "/api/me/bookings" : null);
  const [now, setNow] = useState(() => Date.now());
  const [busyId, setBusyId] = useState<number | null>(null);
  const { toast, show, close } = useToast();

  async function cancel(item: ClassView) {
    setBusyId(item.id);
    try {
      await call(`/api/classes/${item.id}/booking`, { method: "DELETE" });
      show("Cancelaste tu lugar");
    } catch (e) {
      show(e instanceof ApiError ? e.message : "Algo salió mal", "error");
    } finally {
      setBusyId(null);
      setNow(Date.now());
      reload();
    }
  }

  if (!session) {
    return (
      <div className="mt-8">
        <EmptyState title="Ingresá para ver tus turnos">
          <Link href="/ingresar" className="rounded-full bg-burgundy px-6 py-3 text-sm font-semibold text-cream">
            Ingresar
          </Link>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="mt-8 space-y-4">
      {error ? (
        <EmptyState title="No pudimos cargar tus turnos" text={error}>
          <Button variant="outline" onClick={reload}>
            Reintentar
          </Button>
        </EmptyState>
      ) : items === null ? (
        <SkeletonList />
      ) : items.length === 0 ? (
        <EmptyState title="Todavía no reservaste ninguna clase">
          <Link href="/" className="rounded-full bg-burgundy px-6 py-3 text-sm font-semibold text-cream">
            Ver clases
          </Link>
        </EmptyState>
      ) : (
        items.map((item) => {
          const canCancel = new Date(item.startsAt).getTime() - now > CANCEL_LIMIT_MS;
          return (
            <ClassCard
              key={item.id}
              item={item}
              showDate={longDay(item.startsAt)}
              action={
                canCancel ? (
                  <Button variant="outline" busy={busyId === item.id} onClick={() => cancel(item)}>
                    Cancelar
                  </Button>
                ) : (
                  <span className="text-sm text-muted">Ya no se puede cancelar</span>
                )
              }
            />
          );
        })
      )}
      {toast && <Toast {...toast} onClose={close} />}
    </div>
  );
}
