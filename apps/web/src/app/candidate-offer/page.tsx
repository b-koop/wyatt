import { Suspense } from "react";
import { connection } from "next/server";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getWyatt } from "@/server/wyatt";
import { createCandidateOfferContext } from "@/server/candidate-offer";

interface CandidateOfferPageProps {
  readonly searchParams: Promise<{
    readonly offer?: string | readonly string[];
    readonly token?: string | readonly string[];
    readonly error?: string | readonly string[];
  }>;
}

export default function CandidateOfferPage({ searchParams }: CandidateOfferPageProps) {
  return (
    <Suspense fallback={<main><p>Loading offer…</p></main>}>
      <CandidateOfferContent searchParams={searchParams} />
    </Suspense>
  );
}

async function CandidateOfferContent({ searchParams }: CandidateOfferPageProps) {
  await connection();
  const [params, requestHeaders] = await Promise.all([searchParams, headers()]);
  const context = createCandidateOfferContext(requestHeaders.get("host") ?? "");
  if (!context) notFound();

  const offerId = singleValue(params.offer);
  const token = singleValue(params.token);
  if (!offerId || !token || params.error) return <UnavailableOffer />;

  const offer = await getWyatt().modules.recruiting.reviewCandidateOffer(context, { offerId, token });
  if (!offer.ok) return <UnavailableOffer />;

  const respondBy = offer.value.respondBy instanceof Date
    ? offer.value.respondBy
    : new Date(offer.value.respondBy);
  const deadline = new Intl.DateTimeFormat("en-US", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(respondBy);

  return (
    <main>
      <h1>{offer.value.title}</h1>
      <p>Review the offer terms and choose a response by {deadline} (UTC).</p>
      <pre style={{ whiteSpace: "pre-wrap" }}>{offer.value.document}</pre>
      <form action="/api/recruiting/candidate-offer" method="post">
        <input type="hidden" name="offerId" value={offerId} />
        <input type="hidden" name="token" value={token} />
        <button type="submit" name="response" value="accepted">Accept offer</button>
        <button type="submit" name="response" value="declined">Decline offer</button>
        <button type="submit" name="response" value="requests_changes">Request changes</button>
      </form>
    </main>
  );
}

function singleValue(value: string | readonly string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function UnavailableOffer() {
  return (
    <main>
      <h1>Offer link unavailable</h1>
      <p>This offer link is invalid, expired, or already used. Contact the recruiter for help.</p>
    </main>
  );
}
