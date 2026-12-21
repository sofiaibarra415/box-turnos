"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";

export function Header() {
  const { ready, session, logout } = useAuth();
  const pathname = usePathname();

  const links = [
    { href: "/", label: "Clases" },
    ...(session ? [{ href: "/mis-turnos", label: "Mis turnos" }] : []),
    ...(session?.user.role === "ADMIN" ? [{ href: "/admin", label: "Administrar" }] : []),
  ];

  return (
    <header className="w-full max-w-5xl mx-auto px-5 sm:px-8 pt-6 pb-4">
      <div className="flex items-center justify-between gap-4">
        <Link href="/" className="font-display font-extrabold text-2xl tracking-tight text-burgundy">
          Box Turnos
        </Link>
        <div className="flex items-center gap-3 text-sm">
          {ready && session ? (
            <>
              <span className="hidden sm:inline text-muted">Hola, {session.user.name.split(" ")[0]}</span>
              <button onClick={logout} className="rounded-full border border-burgundy/20 px-4 py-2 font-medium text-burgundy hover:bg-peony-soft transition">
                Salir
              </button>
            </>
          ) : ready ? (
            <Link href="/ingresar" className="rounded-full bg-burgundy px-5 py-2 font-medium text-cream hover:bg-burgundy-deep transition">
              Ingresar
            </Link>
          ) : null}
        </div>
      </div>
      <nav className="mt-5 flex gap-2 overflow-x-auto">
        {links.map((link) => {
          const active = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition ${
                active ? "bg-burgundy text-cream" : "bg-peony-soft text-burgundy hover:bg-peony"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
