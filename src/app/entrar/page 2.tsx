import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { LoginForm } from "@/components/auth/LoginForm";
import { RedirectIfSignedIn } from "@/components/auth/RedirectIfSignedIn";
import { ROUTES } from "@/components/layout/navigation";
import { LoadingState } from "@/components/ui/Feedback";

export const metadata: Metadata = {
  title: "Entrar | ViajaJunto",
};

export default function EntrarPage() {
  return (
    <AuthCard
      title="Entrar"
      description="Acesse suas viagens e continue o planejamento com seu grupo."
      footer={
        <>
          Ainda não tem conta? <Link href={ROUTES.register}>Criar conta</Link>
        </>
      }
    >
      <Suspense fallback={<LoadingState />}>
        <RedirectIfSignedIn>
          <LoginForm />
        </RedirectIfSignedIn>
      </Suspense>
    </AuthCard>
  );
}
