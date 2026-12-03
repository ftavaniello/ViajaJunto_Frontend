// @vitest-environment jsdom
import { act, render, screen, within } from "@testing-library/react";
import { use } from "react";
import { describe, expect, it, vi } from "vitest";

// The route files only compose components tested on their own; these tests check each
// route renders the right screen. Session reads and API calls are replaced by mocks.
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("@/lib/auth/actions", () => ({ login: vi.fn(), register: vi.fn(), logout: vi.fn() }));
vi.mock("@/components/auth/RedirectIfSignedIn", () => ({
  RedirectIfSignedIn: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("@/features/explore/ExplorePage", () => ({ ExplorePage: () => <p>tela explorar</p> }));
// FavoritesProvider loads the user's favorites through a Server Action; FavoritesProvider.test.tsx covers it.
vi.mock("@/features/favorites/FavoritesProvider", () => ({
  FavoritesProvider: ({ children }: { children: React.ReactNode }) => <div data-testid="favoritos">{children}</div>,
}));
// The real FavoritesRoute is an async Server Component that reads the session; FavoritesRoute.test.tsx covers it.
vi.mock("@/features/favorites/FavoritesRoute", () => ({ FavoritesRoute: () => <p>tela favoritos</p> }));
// The real CatalogDetailRoute is an async Server Component, which the test renderer cannot
// mount; this stand-in reads params the same way (suspending until it resolves).
vi.mock("@/features/explore/CatalogDetailRoute", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/explore/CatalogDetailRoute")>()),
  CatalogDetailRoute: ({ params, kind }: { params: Promise<{ id: string }>; kind: string }) => (
    <p>{`detalhe ${kind} ${use(params).id}`}</p>
  ),
}));

const EntrarPage = (await import("@/app/entrar/page")).default;
const CriarContaPage = (await import("@/app/criar-conta/page")).default;
const entrarMetadata = (await import("@/app/entrar/page")).metadata;
const criarContaMetadata = (await import("@/app/criar-conta/page")).metadata;
const ExplorarPage = (await import("@/app/explorar/page")).default;
const DestinationPage = (await import("@/app/explorar/destinos/[id]/page")).default;
const TouristSpotPage = (await import("@/app/explorar/pontos/[id]/page")).default;
const HomePage = (await import("@/app/page")).default;
const Loading = (await import("@/app/loading")).default;
const FavoritosPage = (await import("@/app/favoritos/page")).default;
const favoritosMetadata = (await import("@/app/favoritos/page")).metadata;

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
  it("renders the explore screen with the user's favorites", () => {
    render(<ExplorarPage />);

    expect(within(screen.getByTestId("favoritos")).getByText("tela explorar")).toBeTruthy();
  });

  it("shows a loading state while the destination id is read, then the details", async () => {
    let resolve: (params: { id: string }) => void = () => {};
    const params = new Promise<{ id: string }>((r) => (resolve = r));
    // The page suspends while reading params, so React requires an awaited act().
    await act(async () => {
      render(<DestinationPage params={params} />);
    });

    expect(screen.getByRole("status").textContent).toBe("Carregando lugar...");

    await act(async () => resolve({ id: "d1" }));
    expect(screen.getByText("detalhe destinations d1")).toBeTruthy();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("passes the tourist spot id from the URL to the details screen", async () => {
    await act(async () => {
      render(<TouristSpotPage params={Promise.resolve({ id: "p1" })} />);
    });

    expect(within(screen.getByTestId("favoritos")).getByText("detalhe tourist-spots p1")).toBeTruthy();
  });
});

describe("/favoritos", () => {
  it("renders the favorites screen", () => {
    render(<FavoritosPage />);

    expect(screen.getByText("tela favoritos")).toBeTruthy();
    expect(favoritosMetadata.title).toBe("Favoritos | ViajaJunto");
  });
});

describe("/", () => {
  it("presents the product", () => {
    render(<HomePage />);

    expect(screen.getByRole("heading", { level: 1, name: "ViajaJunto" })).toBeTruthy();
  });
});

describe("loading", () => {
  it("shows a page loading state while a route loads", () => {
    render(<Loading />);

    expect(screen.getByRole("status").textContent).toBe("Carregando...");
  });
});
