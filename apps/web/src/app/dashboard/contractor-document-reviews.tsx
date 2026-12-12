import Link from "next/link";
import type { ExecutionContext } from "@wyatt/kernel";
import { getWyatt } from "@/server/wyatt";
import * as styles from "../page.css";
import { status, workItem, workList, workPanel } from "./dashboard.css";

export async function ContractorDocumentReviews({ context, reviewId }: {
  context: ExecutionContext;
  reviewId?: string;
}) {
  const { onboarding } = getWyatt().modules;
  const [reviews, selected] = await Promise.all([
    onboarding.listOwnContractorDocumentReviews(context, {}),
    reviewId ? onboarding.getOwnContractorDocumentReview(context, { reviewId }) : undefined,
  ]);

  return (
    <section className={workPanel} aria-labelledby="document-reviews-heading">
      <h2 className={styles.cardTitle} id="document-reviews-heading">My onboarding checklist</h2>
      {!reviews.ok ? <p role="alert">Wyatt could not load your document reviews.</p>
        : reviews.value.length === 0 ? <p>No document reviews are assigned to you.</p>
        : (
          <ul className={workList}>
            {reviews.value.map((review) => (
              <li className={workItem} key={review.id}>
                <Link className={styles.publicHomeLink} href={`/dashboard?${new URLSearchParams({ documentReview: review.id })}#document-review-details`}>
                  Review engagement documents
                </Link>
                <span className={status}>Outstanding</span>
              </li>
            ))}
          </ul>
        )}
      {reviewId && (
        <section className={styles.workspaceCard} id="document-review-details" aria-labelledby="document-review-details-heading">
          <h3 className={styles.cardTitle} id="document-review-details-heading">Engagement document review</h3>
          {selected?.ok ? (
            <>
              <p>Status: Outstanding</p>
              <p>{selected.value.instructions}</p>
              <ul aria-label="Document references">
                {selected.value.documentIds.map((documentId) => <li key={documentId}>{documentId}</li>)}
              </ul>
            </>
          ) : <p role="alert">This document review is unavailable.</p>}
        </section>
      )}
    </section>
  );
}
