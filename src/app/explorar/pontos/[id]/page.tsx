import { CatalogDetail } from "@/features/explore/CatalogDetail";

export default async function TouristSpotPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CatalogDetail id={id} kind="tourist-spots" />;
}
