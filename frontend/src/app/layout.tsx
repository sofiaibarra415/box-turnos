import type { Metadata } from "next";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import { AuthProvider } from "@/lib/auth";
import { Header } from "@/components/Header";
import { ServerWaking } from "@/components/ServerWaking";
import "./globals.css";

const heading = Bricolage_Grotesque({ variable: "--font-heading", subsets: ["latin"], weight: ["600", "800"] });
const body = Inter({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Box Turnos",
  description: "Reservá tu lugar en las clases del box: horarios, cupos y tus turnos en un solo lugar.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${heading.variable} ${body.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        <AuthProvider>
          <Header />
          <ServerWaking />
          <main className="flex-1 w-full max-w-5xl mx-auto px-5 sm:px-8 pb-20">{children}</main>
          <footer className="border-t border-line py-8 text-center text-sm text-muted">
            Box Turnos · Proyecto de portfolio de Sofía Ibarra
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
