import Image from "next/image";
import { Card } from "@/components/ui/Card";
import { categoryLabels, type CatalogItem, type CatalogKind } from "./catalog";
import styles from "./explore.module.css";

export function CatalogCard({ item, kind }: { item: CatalogItem; kind: CatalogKind }) {
  const location = kind === "tourist-spots" && item.city ? `${item.city}, ${item.country}` : item.country;
  const href = kind === "destinations" ? `/explorar/destinos/${item.id}` : `/explorar/pontos/${item.id}`;
  const validPhoto = item.photoUrl && /^https?:\/\//i.test(item.photoUrl);

  return (
    <Card
      title={item.name}
      eyebrow={location}
      href={href}
      media={validPhoto ? <Image src={item.photoUrl!} alt="" width={640} height={360} unoptimized /> : undefined}
      footer={(item.category && categoryLabels[item.category]) || (item.averageRating != null && item.reviewCount > 0) ? (
        <>
          {item.category && categoryLabels[item.category] && <span>{categoryLabels[item.category]}</span>}
          {item.averageRating != null && item.reviewCount > 0 && (
            <span className={styles.rating} aria-label={`Nota ${item.averageRating.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} de 5; ${item.reviewCount} ${item.reviewCount === 1 ? "avaliação" : "avaliações"}`}>
              <span aria-hidden="true">★</span> {item.averageRating.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} <span className={styles.ratingCount}>({item.reviewCount})</span>
            </span>
          )}
        </>
      ) : undefined}
    >
      {item.description && <p className={styles.cardDescription}>{item.description}</p>}
    </Card>
  );
}
