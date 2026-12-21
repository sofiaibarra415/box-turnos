"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button, Field } from "@/components/ui";

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await register(form.name, form.email, form.password);
      router.push("/");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No pudimos crear la cuenta");
      setBusy(false);
    }
  }

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [key]: e.target.value });

  return (
    <form onSubmit={submit} className="mt-8 mx-auto max-w-lg rounded-[2rem] border border-line bg-white p-6 sm:p-10">
      <h1 className="font-display text-4xl font-extrabold text-burgundy">Crear cuenta</h1>
      <p className="mt-2 text-muted">Con tu cuenta reservás tu lugar en las clases del box.</p>
      <div className="mt-8 space-y-5">
        <Field label="Nombre y apellido" autoComplete="name" required value={form.name} onChange={set("name")} />
        <Field label="Email" type="email" autoComplete="email" required value={form.email} onChange={set("email")} />
        <Field label="Contraseña" type="password" autoComplete="new-password" required minLength={8} value={form.password} onChange={set("password")} />
        <p className="text-xs text-muted">Al menos 8 caracteres.</p>
      </div>
      {error && <p className="mt-5 rounded-2xl bg-orange/10 px-4 py-3 text-sm font-medium text-orange">{error}</p>}
      <Button type="submit" className="mt-8 w-full py-3" busy={busy}>
        Crear cuenta
      </Button>
      <p className="mt-6 text-center text-sm text-muted">
        ¿Ya tenés cuenta?{" "}
        <Link href="/ingresar" className="font-semibold text-fuchsia hover:underline underline-offset-4">
          Ingresá
        </Link>
      </p>
    </form>
  );
}
