import Link from "next/link";
import type { ReactNode } from "react";
import * as styles from "./workspace-frame.css";

export function WorkspaceNavigation({ navigation, navigationLabel = "Main navigation" }: {
  navigation: ReactNode;
  navigationLabel?: string;
}) {
  return (
    <header className={styles.navbar}>
      <div className={styles.navInner}>
        <Link className={styles.wordmark} href="/" aria-label="Wyatt home">
          <span className={styles.brandMark} aria-hidden="true">W</span>
          Wyatt ERP
        </Link>
        <nav className={styles.navLinks} aria-label={navigationLabel}>
          {navigation}
        </nav>
      </div>
    </header>
  );
}
