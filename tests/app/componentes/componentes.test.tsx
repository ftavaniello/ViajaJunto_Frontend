// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/componentes/navegacao" }));
vi.mock("@/lib/auth/actions", () => ({ logout: vi.fn() }));
vi.mock("@/features/notifications/actions", () => ({
  getUnreadCount: vi.fn().mockResolvedValue({ data: 0 }),
  listNotifications: vi.fn(),
  markAsRead: vi.fn(),
  markAllAsRead: vi.fn(),
}));

const BotoesPage = (await import("@/app/componentes/botoes/page")).default;
const CamposPage = (await import("@/app/componentes/campos/page")).default;
const CardsPage = (await import("@/app/componentes/cards/page")).default;
const DialogosPage = (await import("@/app/componentes/dialogos/page")).default;
const FeedbackPage = (await import("@/app/componentes/feedback/page")).default;
const NavegacaoPage = (await import("@/app/componentes/navegacao/page")).default;

describe("componentes demo pages", () => {
  it("/componentes/botoes announces which button was pressed", async () => {
    render(<BotoesPage />);

    expect(screen.getByRole("heading", { level: 1, name: "Botões" })).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Ação secundária" }));
    expect(screen.getByRole("status").textContent).toBe("Botão secundário acionado.");
    expect(screen.getByRole("button", { name: /Salvando/ }).getAttribute("aria-busy")).toBe("true");
  });

  it("/componentes/campos shows the field types and states", () => {
    render(<CamposPage />);

    expect(screen.getByRole("heading", { level: 1, name: "Campos de formulário" })).toBeTruthy();
    expect(screen.getByLabelText("E-mail").getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByLabelText("Campo desabilitado").hasAttribute("disabled")).toBe(true);
  });

  it("/componentes/cards keeps footer actions working inside linked cards", async () => {
    render(<CardsPage />);

    expect(screen.getByRole("list", { name: "Exemplos de cards" }).children).toHaveLength(3);
    await userEvent.click(screen.getByRole("button", { name: "Ação secundária" }));
    expect(screen.getByRole("status").textContent).toBe("Ação secundária acionada.");
  });

  it("/componentes/dialogos confirms the action through the dialog", async () => {
    render(<DialogosPage />);

    await userEvent.click(screen.getByRole("button", { name: "Abrir diálogo" }));
    expect(document.querySelector("dialog")?.hasAttribute("open")).toBe(true);

    await userEvent.click(screen.getByRole("button", { name: "Confirmar", hidden: true }));
    expect(document.querySelector("dialog")?.hasAttribute("open")).toBe(false);
    expect(screen.getByRole("status").textContent).toBe("Ação confirmada no exemplo.");
  });

  it("/componentes/feedback shows the three states and the recovery action", async () => {
    render(<FeedbackPage />);

    expect(screen.getByText("Carregando viagens...")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toContain("Não foi possível carregar as viagens");
    expect(screen.getByText("Nenhuma viagem encontrada")).toBeTruthy();

    await userEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(screen.getByText("Ação de recuperação acionada no exemplo.")).toBeTruthy();
  });

  it("/componentes/navegacao compares the visitor and signed-in headers", () => {
    render(<NavegacaoPage />);

    expect(screen.getByRole("heading", { level: 1, name: "Cabeçalho e navegação" })).toBeTruthy();
    expect(screen.getByRole("list", { name: "Acesso" })).toBeTruthy();
    expect(screen.getByRole("list", { name: "Sua conta" })).toBeTruthy();
  });
});
