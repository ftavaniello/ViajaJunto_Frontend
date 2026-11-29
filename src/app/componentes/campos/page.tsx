import { FormField } from "@/components/ui/FormField";
import styles from "./page.module.css";

export default function CamposPage() {
  return (
    <main className={styles.page}>
      <header>
        <p className={styles.eyebrow}>ViajaJunto · Componentes</p>
        <h1>Campos de formulário</h1>
        <p>Exemplos isolados de campos e seus estados.</p>
      </header>
      <section className={styles.section} aria-labelledby="fields-title">
        <h2 id="fields-title">Tipos de campo</h2>
        <div className={styles.fields}>
          <FormField label="Nome" name="nome" autoComplete="name" required helpText="Informe seu nome completo." />
          <FormField label="Senha" name="senha" type="password" autoComplete="new-password" helpText="Use uma senha segura." />
          <FormField label="Data de início" name="inicio" type="date" />
        </div>
      </section>
      <section className={styles.section} aria-labelledby="states-title">
        <h2 id="states-title">Estados</h2>
        <div className={styles.fields}>
          <FormField label="E-mail" name="email-exemplo" type="email" error="Informe um e-mail válido." />
          <FormField label="Campo desabilitado" name="indisponivel" disabled helpText="Este campo está indisponível neste exemplo." />
          <FormField label="Senha desabilitada" name="senha-indisponivel" type="password" disabled />
        </div>
        <p>Use Tab para percorrer os campos e o controle de senha.</p>
      </section>
    </main>
  );
}
