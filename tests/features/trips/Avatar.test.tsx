// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Avatar } from "@/features/trips/Avatar";

describe("Avatar", () => {
  it("mostra as iniciais e fica oculto para leitores de tela", () => {
    const { container } = render(<Avatar name="Conta Demo" tone="primary" size="sm" />);
    const avatar = container.firstElementChild as HTMLElement;
    expect(avatar.textContent).toBe("CD");
    expect(avatar.getAttribute("aria-hidden")).toBe("true");
    expect(avatar.dataset.tone).toBe("primary");
    expect(avatar.dataset.size).toBe("sm");
  });

  it("usa ? quando o nome não está disponível", () => {
    const { container } = render(<Avatar name={null} />);
    expect(container.textContent).toBe("?");
  });
});
