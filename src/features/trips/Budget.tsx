"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { ErrorState, LoadingState } from "@/components/ui/Feedback";
import { getBudget, saveBudget, type BudgetSummary } from "./budget-actions";
import { Expenses } from "./Expenses";
import styles from "./budget.module.css";

type LoadResult = { key: string; data?: BudgetSummary; error?: string };
const categories: Record<string, string> = {
  NATURE: "Natureza", BEACH: "Praias", PARK: "Parques", MUSEUM: "Museus",
  MONUMENT: "Monumentos", HISTORICAL: "Históricos", ENTERTAINMENT: "Entretenimento", OTHER: "Outros",
};

export function Budget({ tripId, creatorId, canEdit }: { tripId: string; creatorId: string; canEdit: boolean }) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<LoadResult | null>(null);
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const key = JSON.stringify([tripId, revision]);
  const current = result?.key === key ? result : null;

  useEffect(() => {
    let active = true;
    getBudget(tripId).then((response) => { if (active) setResult({ key, ...response }); })
      .catch(() => { if (active) setResult({ key, error: "Não foi possível conectar. Tente novamente." }); });
    return () => { active = false; };
  }, [tripId, key]);

  function showDialog() {
    setAmount(current?.data?.totalValue != null ? String(current.data.totalValue) : "");
    setError(""); setOpen(true);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !current?.data) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await saveBudget(tripId, amount, current.data.totalValue != null);
      if (response.error) setError(response.error);
      else { setOpen(false); setRevision((value) => value + 1); setNotice("Orçamento atualizado."); }
    } catch { setError("Não foi possível salvar. Tente novamente."); }
    finally { setBusy(false); }
  }

  const summary = current?.data;
  const money = (value: number) => value.toLocaleString("pt-BR", { style: "currency", currency: summary?.currency ?? "BRL" });
  const percentage = summary && summary.totalValue != null && summary.totalValue > 0 ? (summary.planned / summary.totalValue) * 100 : null;
  const visibleCategories = summary?.byCategory.filter((category) => category.count > 0 || category.spent !== 0);

  return <div className={styles.root}>
    {notice && <p role="status" className={styles.notice}>{notice}</p>}
    {!current && <LoadingState message="Carregando orçamento..." />}
    {current?.error && <ErrorState title="Não foi possível carregar o orçamento" description={current.error} action={<Button variant="text" onClick={() => setRevision((value) => value + 1)}>Tentar novamente</Button>} />}
    {summary && <>
      <div className={styles.heading}>
        <p>Os custos previstos vêm das atividades do roteiro.</p>
        {canEdit && <Button variant="text" onClick={showDialog}>{summary.totalValue == null ? "+ Definir orçamento" : "Editar orçamento total"}</Button>}
      </div>
      {summary.totalValue == null && <p className={styles.empty}>Nenhum orçamento total definido para esta viagem.</p>}
      <dl className={styles.summary}>
        <div data-kind="total"><dt>Orçamento total</dt><dd>{summary.totalValue == null ? "Não definido" : money(summary.totalValue)}</dd></div>
        <div><dt>Custos previstos</dt><dd>{money(summary.planned)}</dd></div>
        <div data-kind="remaining" data-negative={summary.remaining != null && summary.remaining < 0 ? "true" : undefined}><dt>Saldo previsto</dt><dd>{summary.remaining == null ? "Não disponível" : money(summary.remaining)}</dd></div>
        <div><dt>Despesas registradas</dt><dd>{money(summary.spent)}</dd></div>
      </dl>
      {summary.totalValue != null && <div className={styles.progress} data-over={summary.overBudget ? "true" : undefined}>
        <div className={styles.progressHeading}><h3>Uso previsto do orçamento</h3><span>{percentage == null ? (summary.planned > 0 ? "Acima do orçamento" : "Orçamento de valor zero") : `${percentage.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`}</span></div>
        <progress max={100} value={percentage == null ? (summary.planned > 0 ? 100 : 0) : Math.min(percentage, 100)} aria-label="Proporção do orçamento destinada às atividades planejadas" />
        {summary.overBudget && <p className={styles.warning}>O custo previsto ultrapassa o orçamento.</p>}
      </div>}
      {summary.unpricedActivities > 0 && <p className={styles.hint}>{summary.unpricedActivities} {summary.unpricedActivities === 1 ? "atividade ainda não tem custo previsto" : "atividades ainda não têm custo previsto"} e não {summary.unpricedActivities === 1 ? "entra" : "entram"} no total previsto.</p>}
      <section className={styles.categories} aria-labelledby="budget-categories-title">
        <h3 id="budget-categories-title">Por categoria</h3>
        {visibleCategories && visibleCategories.length > 0 ? <ul>{visibleCategories.map((item) => <li key={item.category}>
          <strong>{categories[item.category] ?? item.category}</strong>
          <dl><div><dt>Previsto</dt><dd>{money(item.planned)}</dd></div><div><dt>Registrado</dt><dd>{money(item.spent)}</dd></div></dl>
        </li>)}</ul> : <p>Nenhuma atividade ou despesa registrada por categoria.</p>}
      </section>
      <Expenses tripId={tripId} creatorId={creatorId} currency={summary.currency} canEdit={canEdit} onChanged={() => setRevision((value) => value + 1)} />
    </>}
    <Dialog open={open} title={summary?.totalValue == null ? "Definir orçamento" : "Editar orçamento"} dismissible={!busy} onClose={() => { if (!busy) setOpen(false); }}
      actions={<><Button variant="secondary" disabled={busy} onClick={() => setOpen(false)}>Cancelar</Button><Button type="submit" form="budget-form" loading={busy}>Salvar</Button></>}>
      <form id="budget-form" className={styles.form} onSubmit={submit}>
        <label htmlFor="budget-total">Valor total ({summary?.currency})</label>
        <input id="budget-total" type="text" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} required aria-describedby="budget-help" />
        <p id="budget-help">Informe o valor disponível para a viagem, por exemplo 1500,00.</p>
        {error && <p role="alert" className={styles.error}>{error}</p>}
      </form>
    </Dialog>
  </div>;
}
