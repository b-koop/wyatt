import type { Metadata } from "next";
import Link from "next/link";
import { WorkspaceNavigation } from "../workspace-frame";
import * as frame from "../workspace-frame.css";
import { DemoWalkthrough } from "./walkthrough";
import * as styles from "./demo.css";

export const metadata: Metadata = {
  title: "Try Wyatt",
  description: "Follow a time-off request and explore five views of a fictional workplace.",
};

export default function DemoPage() {
  return (
    <div className={frame.shell}>
      <WorkspaceNavigation navigation={<Link className={frame.navLink} href="/login">Sign in</Link>} />
      <main className={styles.main}>
        <header className={styles.intro}>
          <p className={styles.caption}>Interactive demo · Sample data</p>
          <h1>See how work moves through Wyatt.</h1>
          <p>Follow a time-off request from employee to manager, then explore how other people see their own work. No account needed.</p>
        </header>
        <DemoWalkthrough />
      </main>
    </div>
  );
}
