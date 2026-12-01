import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Only .test.tsx files run in jsdom (via the @vitest-environment comment); the rest run in node.
if (typeof document !== "undefined") {
  afterEach(() => cleanup());

  // jsdom does not implement the modal methods of <dialog>; this covers what Dialog uses.
  const proto = HTMLDialogElement.prototype;
  if (!proto.showModal) {
    proto.showModal = function showModal(this: HTMLDialogElement) {
      this.setAttribute("open", "");
    };
    proto.close = function close(this: HTMLDialogElement) {
      if (!this.hasAttribute("open")) return;
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    };
  }
}
