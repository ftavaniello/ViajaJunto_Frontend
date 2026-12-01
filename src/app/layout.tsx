import type { Metadata } from "next";
import { Suspense } from "react";
import { SessionHeader, SessionHeaderFallback } from "@/components/layout/SessionHeader";
import styles from "./layout.module.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "ViajaJunto",
  description: "Planejamento colaborativo de viagens.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={styles.body}>
        <a href="#conteudo" className={styles.skipLink}>
          Pular para o conteúdo
        </a>
        {/* The session is read per request, so only the header waits for it. */}
        <Suspense fallback={<SessionHeaderFallback />}>
          <SessionHeader />
        </Suspense>
        <main id="conteudo" tabIndex={-1} className={styles.content}>
          {children}
        </main>
      </body>
    </html>
  );
}
