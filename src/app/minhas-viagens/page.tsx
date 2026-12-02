import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LoadingState } from "@/components/ui/Feedback";
import { getSession } from "@/lib/auth/session";
import { TripsPage } from "@/features/trips/TripsPage";

async function AuthenticatedTrips() {
  if (!await getSession()) redirect("/entrar");
  return <TripsPage />;
}

export default function Page() {
  return <Suspense fallback={<LoadingState message="Carregando suas viagens..." />}><AuthenticatedTrips /></Suspense>;
}
