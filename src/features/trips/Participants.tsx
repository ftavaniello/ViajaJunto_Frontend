"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { ErrorState, LoadingState } from "@/components/ui/Feedback";
import { changePermission, getInviteCode, getParticipants, removeParticipant, type Participant, type ParticipantsPage } from "./participant-actions";
import styles from "./participants.module.css";

type LoadResult = { key: string; data?: ParticipantsPage; error?: string };

export function Participants({ tripId, creatorId, isOwner }: { tripId: string; creatorId: string; isOwner: boolean }) {
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<LoadResult | null>(null);
  const [invite, setInvite] = useState<string | null>(null);
  const [inviteError, setInviteError] = useState("");
  const [inviteBusy, setInviteBusy] = useState(false);
  const [copyMessage, setCopyMessage] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [removing, setRemoving] = useState<Participant | null>(null);
  const key = JSON.stringify([tripId, creatorId, page, revision]);
  const current = result?.key === key ? result : null;

  useEffect(() => {
    let active = true;
    getParticipants(tripId, creatorId, page).then((response) => {
      if (active) setResult({ key, ...response });
    }).catch(() => { if (active) setResult({ key, error: "Não foi possível conectar. Tente novamente." }); });
    return () => { active = false; };
  }, [tripId, creatorId, page, key]);

  async function loadInvite() {
    setInviteBusy(true); setInviteError(""); setCopyMessage("");
    try {
      const response = await getInviteCode(tripId);
      if (response.data !== undefined) setInvite(response.data);
      else setInviteError(response.error);
    } catch { setInviteError("Não foi possível carregar o código. Tente novamente."); }
    finally { setInviteBusy(false); }
  }

  async function copyInvite() {
    if (!invite) return;
    try { await navigator.clipboard.writeText(invite); setCopyMessage("Código copiado."); }
    catch { setCopyMessage("Não foi possível copiar automaticamente. Selecione e copie o código acima."); }
  }

  async function update(member: Participant, permission: "EDITOR" | "VIEWER") {
    setBusy(member.id); setActionError(""); setNotice("");
    try {
      const response = await changePermission(member.id, permission);
      if (response.error) setActionError(response.error);
      else { setNotice("Permissão atualizada."); setRevision((value) => value + 1); }
    } catch { setActionError("Não foi possível alterar a permissão. Tente novamente."); }
    finally { setBusy(null); }
  }

  async function confirmRemoval() {
    if (!removing) return;
    setBusy(removing.id); setActionError(""); setNotice("");
    try {
      const response = await removeParticipant(removing.id);
      if (response.error) setActionError(response.error);
      else { setNotice("Participante removido."); setPage(1); setRevision((value) => value + 1); }
      setRemoving(null);
    } catch { setRemoving(null); setActionError("Não foi possível remover o participante. Tente novamente."); }
    finally { setBusy(null); }
  }

  return <div className={styles.root}>
    {isOwner && <div className={styles.invite}>
      <p>Compartilhe o código para convidar alguém para a viagem.</p>
      {!invite ? <Button variant="text" loading={inviteBusy} onClick={loadInvite}>Mostrar código de convite</Button> : <div className={styles.inviteCode}><strong>{invite}</strong><Button variant="text" onClick={copyInvite}>Copiar código</Button></div>}
      {inviteError && <p role="alert" className={styles.error}>{inviteError}</p>}
      {copyMessage && <p role="status">{copyMessage}</p>}
    </div>}
    {notice && <p role="status" className={styles.notice}>{notice}</p>}
    {actionError && <p role="alert" className={styles.error}>{actionError}</p>}
    {!current && <LoadingState message="Carregando participantes..." />}
    {current?.error && <ErrorState title="Não foi possível carregar os participantes" description={current.error} action={<Button variant="text" onClick={() => setRevision((value) => value + 1)}>Tentar novamente</Button>} />}
    {current?.data && <>
      <ul className={styles.list} aria-label="Participantes da viagem">
        <li className={styles.row}><div><strong>{current.data.creator ?? "Nome indisponível"}</strong><span>Criador</span></div></li>
        {current.data.members.map((member) => <li className={styles.row} key={member.id}>
          <div><strong>{member.name ?? "Nome indisponível"}</strong>{!isOwner && <span>{member.permission === "EDITOR" ? "Editor" : "Visualizador"}</span>}</div>
          {isOwner && <div className={styles.controls}>
            <label className={styles.srOnly} htmlFor={`permission-${member.id}`}>Permissão de {member.name ?? "participante"}</label>
            <select id={`permission-${member.id}`} value={member.permission} disabled={busy !== null} onChange={(event) => update(member, event.target.value as "EDITOR" | "VIEWER")}><option value="EDITOR">Editor</option><option value="VIEWER">Visualizador</option></select>
            <Button variant="text" disabled={busy !== null} onClick={() => setRemoving(member)}>Remover<span className={styles.srOnly}> {member.name ?? "participante"}</span></Button>
          </div>}
        </li>)}
      </ul>
      {current.data.members.length === 0 && <p className={styles.empty}>Ainda não há outros participantes nesta viagem.</p>}
      {current.data.meta.totalPages > 1 && <div className={styles.pagination}><Button variant="secondary" disabled={!current.data.meta.hasPrevious} onClick={() => setPage((value) => value - 1)}>Anterior</Button><span>Página {page} de {current.data.meta.totalPages}</span><Button variant="secondary" disabled={!current.data.meta.hasNext} onClick={() => setPage((value) => value + 1)}>Próxima</Button></div>}
    </>}
    <Dialog open={removing !== null} title="Remover participante" dismissible={busy === null} onClose={() => { if (!busy) setRemoving(null); }}
      actions={<><Button variant="secondary" disabled={busy !== null} onClick={() => setRemoving(null)}>Cancelar</Button><Button loading={busy !== null} onClick={confirmRemoval}>Remover participante</Button></>}>
      <p>Remover {removing?.name ?? "este participante"} da viagem? Essa pessoa perderá o acesso.</p>
    </Dialog>
  </div>;
}
