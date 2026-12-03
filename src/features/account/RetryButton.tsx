"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/Button";

/** Reloads the server-rendered data of the current page. */
export function RetryButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button variant="text" loading={pending} onClick={() => startTransition(() => router.refresh())}>
      Tentar novamente
    </Button>
  );
}
