import type { Metadata } from "next";
import { AppHeader } from "@/components/layout/AppHeader";
import { getSession } from "@/lib/auth/session";
import styles from "./layout.module.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "ViajaJunto",
  description: "Planejamento colaborativo de viagens.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getSession();

  return (
    <html lang="pt-BR">
      <body className={styles.body}>
        <a href="#conteudo" className={styles.skipLink}>
          Pular para o conteúdo
        </a>
        <AppHeader user={user} />
        <main id="conteudo" tabIndex={-1} className={styles.content}>
          {children}
        </main>
      </body>
    </html>
  );
}
