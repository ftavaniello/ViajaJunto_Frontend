// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// The route files only compose components tested on their own; these tests check each
// route renders the right screen. Session reads and API calls are replaced by mocks.
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("@/lib/auth/actions", () => ({ login: vi.fn(), register: vi.fn(), logout: vi.fn() }));
vi.mock("@/components/auth/RedirectIfSignedIn", () => ({
  RedirectIfSignedIn: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("@/features/explore/ExplorePage", () => ({ ExplorePage: () => <p>tela explorar</p> }));
vi.mock("@/features/explore/CatalogDetail", () => ({
  CatalogDetail: ({ id, kind }: { id: string; kind: string }) => <p>{`detalhe ${kind} ${id}`}</p>,
}));

const EntrarPage = (await import("@/app/entrar/page")).default;
const CriarContaPage = (await import("@/app/criar-conta/page")).default;
const entrarMetadata = (await import("@/app/entrar/page")).metadata;
const criarContaMetadata = (await import("@/app/criar-conta/page")).metadata;
const ExplorarPage = (await import("@/app/explorar/page")).default;
const DestinationPage = (await import("@/app/explorar/destinos/[id]/page")).default;
const TouristSpotPage = (await import("@/app/explorar/pontos/[id]/page")).default;
const HomePage = (await import("@/app/page")).default;

describe("/entrar", () => {
  it("shows the login form with a link to sign up", () => {
    render(<EntrarPage />);

    expect(screen.getByRole("heading", { level: 1, name: "Entrar" })).toBeTruthy();
    expect(screen.getByLabelText("E-mail *")).toBeTruthy();
    expect(screen.getByLabelText("Senha *")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Criar conta" }).getAttribute("href")).toBe("/criar-conta");
    expect(entrarMetadata.title).toBe("Entrar | ViajaJunto");
  });
});

describe("/criar-conta", () => {
  it("shows the sign-up form with a link to log in", () => {
    render(<CriarContaPage />);

    expect(screen.getByRole("heading", { level: 1, name: "Criar conta" })).toBeTruthy();
    expect(screen.getByLabelText("Nome *")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Entrar" }).getAttribute("href")).toBe("/entrar");
    expect(criarContaMetadata.title).toBe("Criar conta | ViajaJunto");
  });
});

describe("/explorar", () => {
  it("renders the explore screen", () => {
    render(<ExplorarPage />);

    expect(screen.getByText("tela explorar")).toBeTruthy();
  });

  it("passes the destination id from the URL to the details screen", async () => {
    render(await DestinationPage({ params: Promise.resolve({ id: "d1" }) }));

    expect(screen.getByText("detalhe destinations d1")).toBeTruthy();
  });

  it("passes the tourist spot id from the URL to the details screen", async () => {
    render(await TouristSpotPage({ params: Promise.resolve({ id: "p1" }) }));

    expect(screen.getByText("detalhe tourist-spots p1")).toBeTruthy();
  });
});

describe("/", () => {
  it("presents the product", () => {
    render(<HomePage />);

    expect(screen.getByRole("heading", { level: 1, name: "ViajaJunto" })).toBeTruthy();
  });
});
