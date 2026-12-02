import { describe, expect, it } from "vitest";
import {
  catalogPath,
  formatPlace,
  formatRating,
  formatReviewDate,
  reviewCountLabel,
} from "@/features/explore/catalog";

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

describe("formatação dos detalhes", () => {
  it("usa vírgula decimal na nota", () => {
    expect(formatRating(4.5)).toBe("4,5");
    expect(formatRating(4)).toBe("4");
    expect(formatRating(4.25)).toBe("4,3");
  });

  it("flexiona a quantidade de avaliações", () => {
    expect(reviewCountLabel(1)).toBe("1 avaliação");
    expect(reviewCountLabel(3)).toBe("3 avaliações");
  });

  it("junta as partes do lugar, ignorando as ausentes", () => {
    expect(formatPlace(["Gramado", "RS", "Brasil"])).toBe("Gramado, RS, Brasil");
    expect(formatPlace([undefined, null, " ", "Brasil"])).toBe("Brasil");
  });

  it("mostra a data da avaliação no horário de Brasília", () => {
    expect(formatReviewDate("2026-12-01T21:48:56.699Z")).toBe("1 de dezembro de 2026");
    // 01:00 UTC ainda é o dia anterior em Brasília.
    expect(formatReviewDate("2026-12-02T01:00:00Z")).toBe("1 de dezembro de 2026");
  });
});
