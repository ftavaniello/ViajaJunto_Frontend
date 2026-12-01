import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { RedirectIfSignedIn } from "@/components/auth/RedirectIfSignedIn";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { ROUTES } from "@/components/layout/navigation";
import { LoadingState } from "@/components/ui/Feedback";

export const metadata: Metadata = {
  title: "Criar conta | ViajaJunto",
};

export default function CriarContaPage() {
  return (
    <AuthCard
      title="Criar conta"
      description="Cadastre-se para planejar viagens com seu grupo."
      footer={
        <>
          Já tem conta? <Link href={ROUTES.login}>Entrar</Link>
        </>
      }
    >
      <Suspense fallback={<LoadingState />}>
        <RedirectIfSignedIn>
          <RegisterForm />
        </RedirectIfSignedIn>
      </Suspense>
    </AuthCard>
  );
}
