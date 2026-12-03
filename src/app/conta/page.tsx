import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ROUTES } from "@/components/layout/navigation";
import { ErrorState, PageLoadingState } from "@/components/ui/Feedback";
import { AccountPage } from "@/features/account/AccountPage";
import { loadProfile, loadVisitedCountries } from "@/features/account/data";
import { RetryButton } from "@/features/account/RetryButton";
import { getSession, getSessionToken } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Meu perfil | ViajaJunto" };

async function AuthenticatedAccount() {
  const token = await getSessionToken();
  if (!token || !(await getSession())) redirect(ROUTES.login);

  const [profile, countries] = await Promise.all([loadProfile(token), loadVisitedCountries(token)]);

  if (!profile.data) {
    return (
      <ErrorState title="Não foi possível carregar seu perfil" description={profile.error} action={<RetryButton />} />
    );
  }

  return <AccountPage profile={profile.data} countries={countries} />;
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoadingState message="Carregando seu perfil..." />}>
      <AuthenticatedAccount />
    </Suspense>
  );
}
