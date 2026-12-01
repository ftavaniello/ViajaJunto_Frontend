// @vitest-environment jsdom
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";
import type { CatalogKind, CatalogPage } from "@/features/explore/catalog";
import { catalogItem, catalogPage } from "../../fixtures/explore";

const { listCatalog } = vi.hoisted(() => ({ listCatalog: vi.fn() }));

vi.mock("@/features/explore/catalog", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/explore/catalog")>()),
  listCatalog,
}));

const { ExplorePage } = await import("@/features/explore/ExplorePage");

type Responder = (kind: CatalogKind, query: string, page: number) => Promise<CatalogPage>;

function respond(responder: Responder) {
  listCatalog.mockImplementation((kind: CatalogKind, query: string, page: number) => responder(kind, query, page));
}

const section = (name: string) => within(screen.getByRole("region", { name }));

afterEach(() => {
  vi.clearAllMocks();
});

describe("ExplorePage", () => {
  it("shows loading states and then the destinations and tourist spots", async () => {
    respond(async (kind) =>
      kind === "destinations"
        ? catalogPage([catalogItem({ id: "d1", name: "Gramado" })])
        : catalogPage([catalogItem({ id: "p1", name: "Lago Negro" }), catalogItem({ id: "p2", name: "Mini Mundo" })]),
    );
    render(<ExplorePage />);

    expect(screen.getByRole("heading", { level: 1, name: "Encontre lugares para conhecer." })).toBeTruthy();
    expect(screen.getByText("Carregando destinos...")).toBeTruthy();
    expect(screen.getByText("Carregando pontos turísticos...")).toBeTruthy();

    expect(await section("Destinos").findByRole("link", { name: "Gramado" })).toBeTruthy();
    expect(section("Destinos").getByText("1 resultado")).toBeTruthy();
    expect(section("Pontos turísticos").getByText("2 resultados")).toBeTruthy();
    expect(listCatalog).toHaveBeenCalledWith("destinations", "", 1, expect.any(AbortSignal));
    expect(listCatalog).toHaveBeenCalledWith("tourist-spots", "", 1, expect.any(AbortSignal));
  });

  it("shows empty states when nothing is registered", async () => {
    respond(async () => catalogPage([]));
    render(<ExplorePage />);

    expect(await screen.findByText("Nenhum destino encontrado")).toBeTruthy();
    expect(screen.getByText("Nenhum ponto turístico encontrado")).toBeTruthy();
  });

  it("searches with the trimmed term and shows the search summary", async () => {
    respond(async () => catalogPage([]));
    render(<ExplorePage />);

    await userEvent.type(screen.getByRole("textbox", { name: "Buscar destinos e pontos turísticos" }), "  praia  ");
    await userEvent.click(screen.getByRole("button", { name: "Buscar" }));

    await waitFor(() => expect(listCatalog).toHaveBeenCalledWith("destinations", "praia", 1, expect.any(AbortSignal)));
    expect(listCatalog).toHaveBeenCalledWith("tourist-spots", "praia", 1, expect.any(AbortSignal));
    expect(screen.getByRole("status", { name: "" }).textContent).toContain("Busca por “praia”");
    expect(await screen.findByText("Nenhum resultado em destinos")).toBeTruthy();
    expect(screen.getAllByText("Tente outra busca para encontrar lugares.")).toHaveLength(2);
  });

  it("clears the search", async () => {
    respond(async () => catalogPage([]));
    render(<ExplorePage />);
    const input = screen.getByRole("textbox", { name: "Buscar destinos e pontos turísticos" }) as HTMLInputElement;
    await userEvent.type(input, "praia");
    await userEvent.click(screen.getByRole("button", { name: "Buscar" }));

    await userEvent.click(await screen.findByRole("button", { name: "Limpar busca" }));

    expect(input.value).toBe("");
    expect(screen.queryByText(/Busca por/)).toBeNull();
    await waitFor(() => expect(listCatalog).toHaveBeenLastCalledWith("tourist-spots", "", 1, expect.any(AbortSignal)));
  });

  it("shows the API error and retries only the failed section", async () => {
    let failDestinations = true;
    respond(async (kind) => {
      if (kind === "destinations" && failDestinations) {
        throw new ApiError("network", "Não foi possível conectar ao servidor.");
      }
      return catalogPage([catalogItem({ id: kind, name: kind === "destinations" ? "Gramado" : "Lago Negro" })]);
    });
    render(<ExplorePage />);

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Não foi possível carregar destinos");
    expect(alert.textContent).toContain("Não foi possível conectar ao servidor.");
    const spotCalls = listCatalog.mock.calls.filter(([kind]) => kind === "tourist-spots").length;

    failDestinations = false;
    await userEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(await section("Destinos").findByRole("link", { name: "Gramado" })).toBeTruthy();
    expect(listCatalog.mock.calls.filter(([kind]) => kind === "tourist-spots")).toHaveLength(spotCalls);
  });

  it("uses a generic message for errors that are not from the API", async () => {
    respond(async () => {
      throw new Error("NEXT_PUBLIC_API_URL is not set");
    });
    render(<ExplorePage />);

    await waitFor(() => expect(screen.getAllByRole("alert")).toHaveLength(2));
    expect(screen.getAllByRole("alert")[0].textContent).toContain("Confira a configuração da API");
  });

  it("paginates each section independently", async () => {
    respond(async (kind, _query, page) =>
      kind === "destinations"
        ? catalogPage([catalogItem({ id: `d${page}`, name: `Destino ${page}` })], {
            page,
            totalPages: 2,
            total: 2,
            hasNext: page < 2,
            hasPrevious: page > 1,
          })
        : catalogPage([catalogItem({ id: "p1", name: "Lago Negro" })]),
    );
    render(<ExplorePage />);
    const destinations = section("Destinos");

    expect(await destinations.findByText("Página 1 de 2")).toBeTruthy();
    expect(destinations.getByRole("button", { name: "Anterior" }).hasAttribute("disabled")).toBe(true);
    expect(section("Pontos turísticos").queryByText(/Página/)).toBeNull();

    await userEvent.click(destinations.getByRole("button", { name: "Próxima" }));

    expect(await destinations.findByRole("link", { name: "Destino 2" })).toBeTruthy();
    expect(destinations.getByText("Página 2 de 2")).toBeTruthy();
    expect(destinations.getByRole("button", { name: "Próxima" }).hasAttribute("disabled")).toBe(true);
    expect(listCatalog).not.toHaveBeenCalledWith("tourist-spots", "", 2, expect.anything());
  });
});
