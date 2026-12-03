"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/Feedback";
import { FormField } from "@/components/ui/FormField";
import { deleteExpense, getExpenseBalance, getExpensePeople, getExpenses, saveExpense, type Balance, type Expense, type Person } from "./expense-actions";
import { Avatar } from "./Avatar";
import styles from "./expenses.module.css";

const categories: Record<string, string> = { NATURE: "Natureza", BEACH: "Praias", PARK: "Parques", MUSEUM: "Museus", MONUMENT: "Monumentos", HISTORICAL: "Históricos", ENTERTAINMENT: "Entretenimento", OTHER: "Outros" };
type List = { data: Expense[]; meta: { page: number; totalPages: number; hasNext: boolean; hasPrevious: boolean } };
type Load<T> = { key: string; data?: T; error?: string };
type Props = { tripId: string; creatorId: string; currency: string; canEdit: boolean; onChanged: () => void };

function parseMoney(value: string): number {
  const input = value.trim().replace(",", ".");
  return /^\d+(?:\.\d{1,2})?$/.test(input) ? Number(input) : NaN;
}
function displayDate(date: string) { const [y, m, d] = date.slice(0, 10).split("-"); return `${d}/${m}/${y}`; }

export function Expenses({ tripId, creatorId, currency, canEdit, onChanged }: Props) {
  const [revision, setRevision] = useState(0);
  const [page, setPage] = useState(1);
  const [list, setList] = useState<Load<List> | null>(null);
  const [balance, setBalance] = useState<Load<Balance> | null>(null);
  const [people, setPeople] = useState<Load<Person[]> | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [removing, setRemoving] = useState<Expense | null>(null);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [payerId, setPayerId] = useState("");
  const [category, setCategory] = useState("");
  const [spentOn, setSpentOn] = useState("");
  const [splitType, setSplitType] = useState<"EQUAL" | "EXACT">("EQUAL");
  const [selected, setSelected] = useState<string[]>([]);
  const [shares, setShares] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const listKey = JSON.stringify([tripId, page, revision]);
  const baseKey = JSON.stringify([tripId, revision]);
  const currentList = list?.key === listKey ? list : null;
  const currentBalance = balance?.key === baseKey ? balance : null;
  const currentPeople = people?.key === baseKey ? people : null;
  const money = (value: number) => Number(value).toLocaleString("pt-BR", { style: "currency", currency });
  const name = (id: string) => currentPeople?.data?.find((person) => person.id === id)?.name ?? currentBalance?.data?.balances.find((person) => person.userId === id)?.name ?? "Nome indisponível";

  useEffect(() => {
    let active = true;
    getExpenses(tripId, page).then((result) => { if (active) setList({ key: listKey, ...result }); }).catch(() => { if (active) setList({ key: listKey, error: "Não foi possível conectar." }); });
    return () => { active = false; };
  }, [tripId, page, listKey]);
  useEffect(() => {
    let active = true;
    getExpenseBalance(tripId).then((result) => { if (active) setBalance({ key: baseKey, ...result }); }).catch(() => { if (active) setBalance({ key: baseKey, error: "Não foi possível conectar." }); });
    getExpensePeople(tripId, creatorId).then((result) => { if (active) setPeople({ key: baseKey, ...result }); }).catch(() => { if (active) setPeople({ key: baseKey, error: "Não foi possível conectar." }); });
    return () => { active = false; };
  }, [tripId, creatorId, baseKey]);

  function showForm(expense?: Expense) {
    if (!currentPeople?.data) return;
    setEditing(expense ?? null);
    setDescription(expense?.description ?? ""); setAmount(expense ? String(expense.amount).replace(".", ",") : "");
    setPayerId(expense?.payerId ?? currentPeople.data[0]?.id ?? "");
    setCategory(expense?.category ?? ""); setSpentOn(expense?.spentOn?.slice(0, 10) ?? "");
    setSplitType(expense?.splitType ?? "EQUAL");
    setSelected(expense ? expense.shares.map((share) => share.userId) : currentPeople.data.map((person) => person.id));
    setShares(Object.fromEntries((expense?.shares ?? []).map((share) => [share.userId, String(share.amount).replace(".", ",")])));
    setError(""); setNotice(""); setOpen(true);
  }
  function refresh() { setPage(1); setRevision((value) => value + 1); onChanged(); }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    if (editing && ((editing.category && !category) || (editing.spentOn && !spentOn))) { setError("O backend ainda não permite limpar a categoria ou a data de uma despesa existente."); return; }
    const missingPerson = selected.some((id) => !currentPeople?.data?.some((person) => person.id === id));
    if (missingPerson) { setError("Esta despesa inclui uma pessoa que não participa mais da viagem. Revise a divisão antes de salvar."); return; }
    if (splitType === "EXACT" && selected.some((id) => !shares[id]?.trim())) { setError("Informe o valor de cada pessoa selecionada."); return; }
    setBusy(true); setError("");
    try {
      const response = await saveExpense({ tripId, payerId, amount: parseMoney(amount), description, category, spentOn, splitType, participantIds: selected, shares: selected.map((id) => ({ userId: id, amount: parseMoney(shares[id] ?? "") })) }, editing?.id);
      if (response.error) setError(response.error);
      else { setOpen(false); setNotice(editing ? "Despesa atualizada." : "Despesa adicionada."); refresh(); }
    } catch { setError("Não foi possível salvar a despesa. Tente novamente."); }
    finally { setBusy(false); }
  }
  async function remove() {
    if (!removing || busy) return;
    setBusy(true); setError("");
    try {
      const response = await deleteExpense(removing.id);
      if (response.error) setError(response.error);
      else { setRemoving(null); setNotice("Despesa removida."); refresh(); }
    } catch { setError("Não foi possível remover a despesa. Tente novamente."); }
    finally { setBusy(false); }
  }
  function toggle(id: string) { setSelected((values) => values.includes(id) ? values.filter((value) => value !== id) : [...values, id]); }

  return <div className={styles.root}>
    <section aria-labelledby="expenses-title">
      <div className={styles.heading}><h3 id="expenses-title">Despesas</h3>{canEdit && <Button variant="text" disabled={!currentPeople?.data} onClick={() => showForm()}>+ Adicionar despesa</Button>}</div>
      {notice && <p role="status" className={styles.notice}>{notice}</p>}
      {currentPeople?.error && canEdit && <ErrorState title="Não foi possível carregar os participantes" description={currentPeople.error} action={<Button variant="text" onClick={() => setRevision((value) => value + 1)}>Tentar novamente</Button>} />}
      {!currentList && <LoadingState message="Carregando despesas..." />}
      {currentList?.error && <ErrorState title="Não foi possível carregar as despesas" description={currentList.error} action={<Button variant="text" onClick={() => setRevision((value) => value + 1)}>Tentar novamente</Button>} />}
      {currentList?.data?.data.length === 0 && <EmptyState title="Nenhuma despesa registrada" description={canEdit ? "Adicione as despesas realizadas durante a viagem." : "As despesas aparecerão aqui quando forem registradas."} />}
      {currentList?.data && currentList.data.data.length > 0 && <><ul className={styles.list}>{currentList.data.data.map((expense) => <li key={expense.id} className={styles.expense}>
        <Avatar name={name(expense.payerId)} tone="primary" />
        <div className={styles.expenseBody}>
          <strong className={styles.expenseTitle}>{expense.description}</strong>
          <div className={styles.expenseMeta}><p>Pago por {name(expense.payerId)}{expense.spentOn && ` · ${displayDate(expense.spentOn)}`}</p>{expense.category && <span className={styles.tag}>{categories[expense.category] ?? expense.category}</span>}</div>
          <div className={styles.split}><span className={styles.splitLabel}>{expense.splitType === "EQUAL" ? "Divisão igual" : "Divisão por valores"}</span><ul className={styles.shares}>{expense.shares.map((share) => <li key={share.userId} className={styles.share}>{name(share.userId)} <strong>{money(share.amount)}</strong></li>)}</ul></div>
        </div>
        <div className={styles.expenseSide}><strong className={styles.amount}>{money(expense.amount)}</strong>{canEdit && <div className={styles.rowActions}><Button variant="text" disabled={!currentPeople?.data || busy} onClick={() => showForm(expense)}>Editar</Button><Button variant="text" disabled={busy} onClick={() => { setError(""); setRemoving(expense); }}>Excluir</Button></div>}</div>
      </li>)}</ul>{currentList.data.meta.totalPages > 1 && <div className={styles.pagination}><Button variant="secondary" disabled={!currentList.data.meta.hasPrevious} onClick={() => setPage((value) => value - 1)}>Anterior</Button><span>Página {currentList.data.meta.page} de {currentList.data.meta.totalPages}</span><Button variant="secondary" disabled={!currentList.data.meta.hasNext} onClick={() => setPage((value) => value + 1)}>Próxima</Button></div>}</>}
    </section>
    <section className={styles.settlement} aria-labelledby="settlement-title">
      <h3 id="settlement-title">Acerto entre participantes</h3>
      {!currentBalance && <LoadingState message="Calculando acerto..." />}
      {currentBalance?.error && <ErrorState title="Não foi possível carregar o acerto" description={currentBalance.error} action={<Button variant="text" onClick={() => setRevision((value) => value + 1)}>Tentar novamente</Button>} />}
      {currentBalance?.data && <><p>Os valores abaixo são sugestões de acerto; o pagamento não é registrado aqui.</p>
        <ul className={styles.balances}>{currentBalance.data.balances.map((person) => {
          const state = person.net < 0 ? "owes" : person.net > 0 ? "receives" : "even";
          return <li key={person.userId} className={styles.balance} data-state={state}>
            <div className={styles.balanceHead}><Avatar name={person.name} size="sm" /><strong>{person.name || "Nome indisponível"}</strong></div>
            <p className={styles.net} data-state={state}>{state === "owes" ? "Deve" : state === "receives" ? "A receber" : "Saldo"} <strong>{money(Math.abs(person.net))}</strong></p>
            <dl className={styles.balanceValues}><div><dt>Pagou</dt><dd>{money(person.paid)}</dd></div><div><dt>Parte</dt><dd>{money(person.owed)}</dd></div></dl>
          </li>;
        })}</ul>
        <h4>Transferências sugeridas</h4>
        {currentBalance.data.settlements.length ? <ul className={styles.transfers}>{currentBalance.data.settlements.map((transfer, index) => <li key={`${transfer.from}-${transfer.to}-${index}`} className={styles.transfer}>
          <span className={styles.transferAvatars}><Avatar name={transfer.fromName} size="sm" /><Avatar name={transfer.toName} size="sm" tone="primary" /></span>
          <span className={styles.transferNames}>{transfer.fromName || "Nome indisponível"} → {transfer.toName || "Nome indisponível"}</span>
          <strong className={styles.transferAmount}>{money(transfer.amount)}</strong>
        </li>)}</ul> : <p className={styles.settled}>Nenhum acerto pendente no cálculo atual.</p>}
      </>}
    </section>
    <Dialog open={open} title={editing ? "Editar despesa" : "Adicionar despesa"} dismissible={!busy} onClose={() => { if (!busy) setOpen(false); }} actions={<><Button variant="secondary" disabled={busy} onClick={() => setOpen(false)}>Cancelar</Button><Button type="submit" form="expense-form" loading={busy}>Salvar</Button></>}>
      <form id="expense-form" className={styles.form} onSubmit={submit}>
        <FormField label="Descrição" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={200} required />
        <FormField label={`Valor (${currency})`} value={amount} onChange={(event) => setAmount(event.target.value)} inputMode="decimal" required placeholder="0,00" />
        <div className={styles.field}><label htmlFor="expense-payer">Quem pagou</label><select id="expense-payer" value={payerId} onChange={(event) => setPayerId(event.target.value)} required><option value="">Selecione</option>{currentPeople?.data?.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></div>
        <div className={styles.field}><label htmlFor="expense-category">Categoria</label><select id="expense-category" value={category} onChange={(event) => setCategory(event.target.value)}><option value="">Sem categoria</option>{Object.entries(categories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
        <FormField type="date" label="Data da despesa" value={spentOn} onChange={(event) => setSpentOn(event.target.value)} />
        <div className={styles.field}><label htmlFor="expense-split">Divisão</label><select id="expense-split" value={splitType} onChange={(event) => setSplitType(event.target.value as "EQUAL" | "EXACT")}><option value="EQUAL">Igualmente</option><option value="EXACT">Valores por pessoa</option></select></div>
        <fieldset className={styles.people}><legend>Pessoas na divisão</legend>{currentPeople?.data?.map((person) => <div key={person.id} className={styles.person}><label><input type="checkbox" checked={selected.includes(person.id)} onChange={() => toggle(person.id)} /> {person.name}</label>{splitType === "EXACT" && selected.includes(person.id) && <FormField label={`Valor de ${person.name}`} value={shares[person.id] ?? ""} onChange={(event) => setShares((values) => ({ ...values, [person.id]: event.target.value }))} inputMode="decimal" required placeholder="0,00" />}</div>)}</fieldset>
        {editing && selected.some((id) => !currentPeople?.data?.some((person) => person.id === id)) && <p className={styles.error}>Esta despesa inclui uma pessoa que não participa mais da viagem. Para alterar a divisão, atualize a seleção abaixo.</p>}
        {editing && selected.filter((id) => !currentPeople?.data?.some((person) => person.id === id)).map((id) => <label key={id}><input type="checkbox" checked onChange={() => toggle(id)} /> {name(id)} (não participa mais)</label>)}
        {error && <p className={styles.error} role="alert">{error}</p>}
      </form>
    </Dialog>
    <Dialog open={removing !== null} title="Excluir despesa" dismissible={!busy} onClose={() => { if (!busy) setRemoving(null); }} actions={<><Button variant="secondary" disabled={busy} onClick={() => setRemoving(null)}>Cancelar</Button><Button loading={busy} onClick={remove}>Excluir despesa</Button></>}><p>Excluir {removing?.description}? Os valores do orçamento e do acerto serão recalculados.</p>{error && <p className={styles.error} role="alert">{error}</p>}</Dialog>
  </div>;
}
