import { getInitials } from "@/components/layout/navigation";
import { DeleteAccount } from "./DeleteAccount";
import { formatMemberSince } from "./format";
import { ProfileForm } from "./ProfileForm";
import { VisitedCountries } from "./VisitedCountries";
import type { Profile, Result, VisitedCountry } from "./types";
import styles from "./account.module.css";

type AccountPageProps = {
  profile: Profile;
  countries: Result<VisitedCountry[]>;
};

/** Profile screen: account data, visited countries and account deletion. */
export function AccountPage({ profile, countries }: AccountPageProps) {
  const memberSince = formatMemberSince(profile.createdAt);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <span className={styles.avatar} aria-hidden="true">{getInitials(profile.name)}</span>
        <div className={styles.identity}>
          <h1 className={styles.name}>{profile.name}</h1>
          <p className={styles.email}>{profile.email}</p>
          <p className={styles.meta}>
            {memberSince}
            {profile.role === "ADMIN" && <span className={styles.badge}>Administrador</span>}
          </p>
        </div>
      </header>

      <div className={styles.layout}>
        <section className={styles.section} aria-labelledby="dados-da-conta">
          <h2 id="dados-da-conta" className={styles.sectionTitle}>Dados da conta</h2>
          <ProfileForm initialValues={{ name: profile.name, email: profile.email }} />
        </section>

        <VisitedCountries result={countries} />

        <DeleteAccount />
      </div>
    </div>
  );
}
