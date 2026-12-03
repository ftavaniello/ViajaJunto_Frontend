import { describe, expect, it } from "vitest";
import { formatCountryCount, formatMemberSince, formatTripCount } from "@/features/account/format";

describe("account formatting", () => {
  it("shows the month and year the account was created", () => {
    expect(formatMemberSince("2026-12-02T20:06:17.732Z")).toBe("Membro desde dezembro de 2026");
    expect(formatMemberSince("not a date")).toBeNull();
  });

  it("uses singular and plural forms", () => {
    expect(formatCountryCount(1)).toBe("1 país visitado");
    expect(formatCountryCount(3)).toBe("3 países visitados");
    expect(formatTripCount(1)).toBe("1 viagem concluída");
    expect(formatTripCount(2)).toBe("2 viagens concluídas");
  });
});
