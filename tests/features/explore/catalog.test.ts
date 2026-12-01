import { describe, expect, it } from "vitest";
import { catalogPath } from "@/features/explore/catalog";

describe("busca no catálogo", () => {
  it("codifica o termo e solicita a página correta da API", () => {
    const path = catalogPath("tourist-spots", "  São Paulo & arte  ", 2);
    const [route, query] = path.split("?");
    const params = new URLSearchParams(query);
    expect(route).toBe("/tourist-spots");
    expect(params.get("q")).toBe("São Paulo & arte");
    expect(params.get("page")).toBe("2");
    expect(params.get("limit")).toBe("9");
  });

  it("não envia q vazio ao listar destinos", () => {
    const [, query] = catalogPath("destinations", "  ", 1).split("?");
    expect(new URLSearchParams(query).has("q")).toBe(false);
  });
});
