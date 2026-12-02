import { AppHeader } from "@/components/layout/AppHeader";
import type { SessionUser } from "@/lib/auth/session";
import styles from "./page.module.css";

// Illustrative user for this isolated demo only; not data from the API.
const exampleUser: SessionUser = { id: "exemplo", name: "Pessoa Exemplo", email: "exemplo@exemplo.com" };

export default function NavegacaoPage() {
  return (
    <div className={styles.page}>
      <header>
        <p className={styles.eyebrow}>ViajaJunto · Componentes</p>
        <h1>Cabeçalho e navegação</h1>
        <p>
          Opções do cabeçalho para visitantes e para pessoas autenticadas. Reduza a largura da
          janela para ver o menu de celular.
        </p>
      </header>

      <section className={styles.section} aria-labelledby="visitor">
        <h2 id="visitor">Visitante</h2>
        <div className={styles.frame}>
          <AppHeader user={null} />
        </div>
      </section>

      <section className={styles.section} aria-labelledby="signed-in">
        <h2 id="signed-in">Usuário autenticado</h2>
        <p>Exemplo ilustrativo; não representa dados da API.</p>
        <div className={styles.frame}>
          <AppHeader user={exampleUser} preview />
        </div>
      </section>
    </div>
  );
}
