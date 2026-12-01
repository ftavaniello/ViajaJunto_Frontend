// @vitest-environment jsdom
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";
import { catalogItem, catalogPage } from "../../fixtures/explore";

const { get } = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/client")>()),
  api: { get },
}));

const { CatalogDetail } = await import("@/features/explore/CatalogDetail");

const destination = {
  ...catalogItem({
    id: "d1",
    name: "Gramado",
    city: "Gramado",
    description: "Cidade da serra gaúcha.",
    photoUrl: "https://example.com/gramado.jpg",
    averageRating: 4.5,
    reviewCount: 2,
  }),
  latestReviews: [
    { id: "r1", rating: 5, comment: "Lindo.", authorName: "Ana", createdAt: "2026-01-01T00:00:00Z" },
    { id: "r2", rating: 4, comment: null, authorName: "Bruno", createdAt: "2026-01-02T00:00:00Z" },
  ],
};

type Routes = { details?: () => Promise<unknown>; spots?: (params: URLSearchParams) => Promise<unknown> };

function routes({ details = async () => destination, spots = async () => catalogPage([]) }: Routes) {
  get.mockImplementation((path: string) => {
    const [route, query] = path.split("?");
    if (route.endsWith("/details")) return details();
    if (route === "/tourist-spots") return spots(new URLSearchParams(query));
    throw new Error(`Unexpected path ${path}`);
  });
}

const spotsSection = () => within(screen.getByRole("heading", { name: "Pontos turísticos" }).closest("section")!);

afterEach(() => {
  vi.clearAllMocks();
});

describe("CatalogDetail", () => {
  it("loads and shows the destination details", async () => {
    routes({});
    const { container } = render(<CatalogDetail id="d1" kind="destinations" />);

    expect(screen.getByText("Carregando lugar...")).toBeTruthy();
    expect(await screen.findByRole("heading", { level: 1, name: "Gramado" })).toBeTruthy();
    expect(screen.getByText("Destino")).toBeTruthy();
    expect(screen.getByText("Gramado, Brasil")).toBeTruthy();
    expect(screen.getByText("★ 4.5 · 2 avaliações")).toBeTruthy();
    expect(screen.getByText("Cidade da serra gaúcha.")).toBeTruthy();
    expect(container.querySelector("img")?.getAttribute("src")).toBe("https://example.com/gramado.jpg");
    expect(screen.getByRole("link", { name: "← Voltar para explorar" }).getAttribute("href")).toBe("/explorar");
    expect(get).toHaveBeenCalledWith("/destinations/d1/details", expect.anything());
  });

  it("shows the latest reviews", async () => {
    routes({});
    render(<CatalogDetail id="d1" kind="destinations" />);

    const reviews = within((await screen.findByRole("heading", { name: "Avaliações recentes" })).closest("section")!);
    expect(reviews.getAllByRole("article")).toHaveLength(2);
    expect(reviews.getByText("Lindo.")).toBeTruthy();
    expect(reviews.getByText("★ 4/5")).toBeTruthy();
  });

  it("encodes the id in the request", async () => {
    routes({});
    render(<CatalogDetail id="a/b c" kind="destinations" />);

    await screen.findByRole("heading", { level: 1 });
    expect(get).toHaveBeenCalledWith("/destinations/a%2Fb%20c/details", expect.anything());
  });

  it("lists the destination's tourist spots", async () => {
    routes({ spots: async () => catalogPage([catalogItem({ id: "p1", name: "Lago Negro" })]) });
    render(<CatalogDetail id="d1" kind="destinations" />);

    expect((await screen.findByRole("link", { name: "Lago Negro" })).getAttribute("href")).toBe("/explorar/pontos/p1");
    const params = new URLSearchParams(get.mock.calls.find(([path]) => path.startsWith("/tourist-spots?"))![0].split("?")[1]);
    expect(Object.fromEntries(params)).toEqual({ destinationId: "d1", page: "1", limit: "9" });
  });

  it("shows an empty state for destinations without tourist spots", async () => {
    routes({});
    render(<CatalogDetail id="d1" kind="destinations" />);

    expect(await screen.findByText("Nenhum ponto turístico encontrado")).toBeTruthy();
  });

  it("paginates the tourist spots", async () => {
    routes({
      spots: async (params) => {
        const page = Number(params.get("page"));
        return catalogPage([catalogItem({ id: `p${page}`, name: `Ponto ${page}` })], { page, totalPages: 2 });
      },
    });
    render(<CatalogDetail id="d1" kind="destinations" />);

    expect(await screen.findByText("Página 1 de 2")).toBeTruthy();
    expect(spotsSection().getByRole("button", { name: "Anterior" }).hasAttribute("disabled")).toBe(true);

    await userEvent.click(spotsSection().getByRole("button", { name: "Próxima" }));

    expect(await screen.findByRole("link", { name: "Ponto 2" })).toBeTruthy();
    expect(spotsSection().getByRole("button", { name: "Próxima" }).hasAttribute("disabled")).toBe(true);
  });

  it("retries the tourist spots after an error", async () => {
    let fail = true;
    routes({
      spots: async () => {
        if (fail) throw new ApiError("network", "Sem conexão");
        return catalogPage([catalogItem({ id: "p1", name: "Lago Negro" })]);
      },
    });
    render(<CatalogDetail id="d1" kind="destinations" />);

    expect((await screen.findByRole("alert")).textContent).toContain("Não foi possível carregar os pontos turísticos");

    fail = false;
    await userEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(await screen.findByRole("link", { name: "Lago Negro" })).toBeTruthy();
  });

  it("shows tourist spot details without loading other spots", async () => {
    routes({
      details: async () => ({ ...destination, id: "p1", name: "Lago Negro", latestReviews: [], photoUrl: "ftp://x" }),
    });
    const { container } = render(<CatalogDetail id="p1" kind="tourist-spots" />);

    expect(await screen.findByRole("heading", { level: 1, name: "Lago Negro" })).toBeTruthy();
    expect(screen.getByText("Ponto turístico")).toBeTruthy();
    expect(get).toHaveBeenCalledWith("/tourist-spots/p1/details", expect.anything());
    expect(get).toHaveBeenCalledOnce();
    expect(screen.queryByRole("heading", { name: "Pontos turísticos" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Avaliações recentes" })).toBeNull();
    expect(container.querySelector("img")).toBeNull();
  });

  it("shows an error with a working retry when the details fail", async () => {
    let fail = true;
    routes({
      details: async () => {
        if (fail) throw new ApiError("http", "Not Found", { status: 404 });
        return destination;
      },
    });
    render(<CatalogDetail id="d1" kind="destinations" />);

    expect((await screen.findByRole("alert")).textContent).toContain("Não foi possível carregar este lugar");

    fail = false;
    await userEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));

    await waitFor(() => expect(screen.getByRole("heading", { level: 1, name: "Gramado" })).toBeTruthy());
  });
});
