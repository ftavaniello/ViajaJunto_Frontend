// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Dialog } from "@/components/ui/Dialog";

function Example({ dismissible = true, onClose = () => {} }: { dismissible?: boolean; onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Abrir</button>
      <Dialog
        open={open}
        title="Confirmar ação"
        dismissible={dismissible}
        onClose={() => { onClose(); setOpen(false); }}
        actions={<button onClick={() => setOpen(false)}>Cancelar</button>}
      >
        <p>Conteúdo do diálogo.</p>
      </Dialog>
    </>
  );
}

const dialog = () => document.querySelector("dialog")!;

describe("Dialog", () => {
  it("opens as a modal labelled by its title and moves focus to the title", async () => {
    render(<Example />);

    expect(dialog().hasAttribute("open")).toBe(false);
    await userEvent.click(screen.getByRole("button", { name: "Abrir" }));

    expect(dialog().hasAttribute("open")).toBe(true);
    const title = screen.getByRole("heading", { name: "Confirmar ação" });
    expect(dialog().getAttribute("aria-labelledby")).toBe(title.id);
    expect(document.activeElement).toBe(title);
  });

  it("closes with the close button and returns focus to the trigger", async () => {
    const onClose = vi.fn();
    render(<Example onClose={onClose} />);
    const trigger = screen.getByRole("button", { name: "Abrir" });
    await userEvent.click(trigger);

    await userEvent.click(screen.getByRole("button", { name: "Fechar diálogo", hidden: true }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(dialog().hasAttribute("open")).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it("requests closing on Esc (cancel event)", async () => {
    const onClose = vi.fn();
    render(<Example onClose={onClose} />);
    await userEvent.click(screen.getByRole("button", { name: "Abrir" }));

    fireEvent(dialog(), new Event("cancel", { cancelable: true }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(dialog().hasAttribute("open")).toBe(false);
  });

  it("ignores Esc and hides the close button when not dismissible", async () => {
    const onClose = vi.fn();
    render(<Example dismissible={false} onClose={onClose} />);
    await userEvent.click(screen.getByRole("button", { name: "Abrir" }));

    fireEvent(dialog(), new Event("cancel", { cancelable: true }));

    expect(onClose).not.toHaveBeenCalled();
    expect(dialog().hasAttribute("open")).toBe(true);
    expect(screen.queryByRole("button", { name: "Fechar diálogo", hidden: true })).toBeNull();
  });

  it("renders the actions given by the consumer", async () => {
    render(<Example />);
    await userEvent.click(screen.getByRole("button", { name: "Abrir" }));

    await userEvent.click(screen.getByRole("button", { name: "Cancelar", hidden: true }));

    expect(dialog().hasAttribute("open")).toBe(false);
  });
});
