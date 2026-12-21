"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button, Field } from "@/components/ui";

const DEMO = {
  member: { email: "alumno@box.demo", password: "demo1234" },
  admin: { email: "coach@box.demo", password: "demo1234" },
};

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function signIn(mail: string, pass: string, which: string) {
    setBusy(which);
    setError(null);
    try {
      const session = await login(mail, pass);
      router.push(session.user.role === "ADMIN" ? "/admin" : "/");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No pudimos ingresar");
      setBusy(null);
    }
  }

  return (
    <div className="mt-8 grid gap-6 md:grid-cols-5">
      <form
        className="md:col-span-3 rounded-[2rem] border border-line bg-white p-6 sm:p-10"
        onSubmit={(e) => {
          e.preventDefault();
          void signIn(email, password, "form");
        }}
      >
        <h1 className="font-display text-4xl font-extrabold text-burgundy">Ingresar</h1>
        <p className="mt-2 text-muted">Entrá para reservar y ver tus turnos.</p>
        <div className="mt-8 space-y-5">
          <Field label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <Field label="Contraseña" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && <p className="mt-5 rounded-2xl bg-orange/10 px-4 py-3 text-sm font-medium text-orange">{error}</p>}
        <Button type="submit" className="mt-8 w-full py-3" busy={busy === "form"}>
          Ingresar
        </Button>
        <p className="mt-6 text-center text-sm text-muted">
          ¿No tenés cuenta?{" "}
          <Link href="/registro" className="font-semibold text-fuchsia hover:underline underline-offset-4">
            Creá una
          </Link>
        </p>
      </form>

      <aside className="md:col-span-2 rounded-[2rem] bg-pistachio p-6 sm:p-8 text-burgundy-deep">
        <p className="text-xs font-semibold uppercase tracking-[0.2em]">Probalo sin registrarte</p>
        <h2 className="mt-3 font-display text-2xl font-extrabold">Cuentas de demo</h2>
        <p className="mt-2 text-sm">Entrá como alumno para reservar, o como coach para armar la grilla de clases.</p>
        <div className="mt-6 space-y-3">
          <Button className="w-full py-3" busy={busy === "member"} onClick={() => void signIn(DEMO.member.email, DEMO.member.password, "member")}>
            Entrar como alumno
          </Button>
          <Button variant="outline" className="w-full py-3 bg-white/50" busy={busy === "admin"} onClick={() => void signIn(DEMO.admin.email, DEMO.admin.password, "admin")}>
            Entrar como coach
          </Button>
        </div>
      </aside>
    </div>
  );
}
