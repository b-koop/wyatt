import Link from "next/link";
import type { WyattApplication } from "@wyatt/service";
import * as styles from "../page.css";
import { workItem, workList, workPanel } from "./dashboard.css";

type MembershipResult = Awaited<ReturnType<WyattApplication["modules"]["access"]["getContractorMembership"]>>;
type ContractorMembership = Extract<MembershipResult, { ok: true }>["value"];
type ContractorOnboarding = Awaited<ReturnType<WyattApplication["modules"]["onboarding"]["listOwnContractorOnboardings"]>>;

const accessDate = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

export function ContractorWork({
  membership,
  onboarding,
}: {
  membership: ContractorMembership;
  onboarding: ContractorOnboarding;
}) {
  return (
    <section className={workPanel} aria-labelledby="contractor-work-title">
      <h2 className={styles.cardTitle} id="contractor-work-title">Contractor onboarding</h2>
      <p className={styles.cardMeta}>
        Workspace access granted on{" "}
        <time dateTime={membership.grantedAt.toISOString()}>{accessDate.format(membership.grantedAt)}</time>.
      </p>
      {!onboarding.ok ? <p role="alert">Wyatt could not load your onboarding records.</p>
        : onboarding.value.length === 0 ? <p>No onboarding records have been started for you.</p>
        : (
          <ul className={workList} aria-label="My onboarding records">
            {onboarding.value.map((record) => (
              <li className={workItem} key={record.id}>
                <span>{record.workState} · <time dateTime={record.startDate}>{record.startDate}</time></span>
                <span>Pending</span>
              </li>
            ))}
          </ul>
        )}
      <Link className={styles.publicHomeLink} href="/onboarding/contractor">Open contractor onboarding</Link>
    </section>
  );
}
