'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@wyatt/ui';

export function ContractorAccessPending() {
  const router = useRouter();
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    let checks = 0;
    const timer = window.setInterval(() => {
      checks += 1;
      router.refresh();
      if (checks >= 20) {
        window.clearInterval(timer);
        setTimedOut(true);
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [router]);

  return (
    <section>
      <p aria-live="polite">
        {timedOut
          ? 'Access is taking longer than expected. Check again when your invitation has been processed.'
          : 'Checking your contractor invitation access…'}
      </p>
      {timedOut && <Button onClick={() => router.refresh()}>Check access again</Button>}
    </section>
  );
}
