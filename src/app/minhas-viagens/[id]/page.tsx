import { Suspense } from "react";
import { PageLoadingState } from "@/components/ui/Feedback";
import { TripDetail } from "@/features/trips/TripDetail";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ secao?: string }>;
};

async function TripDetailRoute({ params, searchParams }: Props) {
  const [{ id }, { secao }] = await Promise.all([params, searchParams]);
  return <TripDetail id={id} section={secao} />;
}

export default function Page(props: Props) {
  return <Suspense fallback={<PageLoadingState message="Carregando viagem..." />}><TripDetailRoute {...props} /></Suspense>;
}
