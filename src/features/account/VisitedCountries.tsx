import { EmptyState, ErrorState } from "@/components/ui/Feedback";
import { CountryFlag } from "./CountryFlag";
import { formatCountryCount, formatTripCount } from "./format";
import { RetryButton } from "./RetryButton";
import type { Result, VisitedCountry } from "./types";
import styles from "./account.module.css";

const UNKNOWN_COUNTRY = "País não informado";

/** Countries from the account's completed trips, each with its flag and trip count. */
export function VisitedCountries({ result }: { result: Result<VisitedCountry[]> }) {
  return (
    <section className={styles.section} aria-labelledby="paises-visitados">
      <div className={styles.sectionHeader}>
        <h2 id="paises-visitados" className={styles.sectionTitle}>Países visitados</h2>
        {result.data && result.data.length > 0 && (
          <p className={styles.sectionMeta}>{formatCountryCount(result.data.length)}</p>
        )}
      </div>

      {result.error && (
        <ErrorState
          title="Não foi possível carregar os países visitados"
          description={result.error}
          action={<RetryButton />}
        />
      )}

      {result.data?.length === 0 && (
        <EmptyState
          title="Nenhum país visitado ainda"
          description="Quando uma viagem sua for concluída, os países do roteiro aparecem aqui."
        />
      )}

      {result.data && result.data.length > 0 && (
        <ul className={styles.countries} aria-label="Países visitados">
          {result.data.map((item, index) => (
            <li key={item.countryCode ?? item.country ?? index} className={styles.country}>
              <CountryFlag code={item.countryCode} />
              <div>
                <p className={styles.countryName}>{item.country ?? UNKNOWN_COUNTRY}</p>
                <p className={styles.countryMeta}>{formatTripCount(item.tripCount)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
