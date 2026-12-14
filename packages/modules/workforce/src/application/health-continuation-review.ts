import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { BenefitEligibilityReviewTarget } from './benefit-eligibility-review.ts';
import { isDateOnly } from '../domain/employee-profile-status.ts';

export interface ConfirmedCobraSchedule {
  readonly employerNoticeDueOn?: string;
  readonly electionNoticeDueOn: string;
  readonly electionDueOn: string;
  readonly coverageLossOn: string;
  readonly potentialCoverageThrough: string;
}

export interface ReviewHealthContinuationInput extends BenefitEligibilityReviewTarget {
  readonly facts?: {
    readonly federalCobraApplies?: boolean;
    readonly coveredBeforeEvent?: boolean;
    readonly losesCoverageBecauseOfEvent?: boolean;
    readonly grossMisconduct?: boolean;
  };
  readonly confirmedSchedule?: ConfirmedCobraSchedule;
}

export type HealthContinuationEvent = {
  readonly employmentEndedOn: string;
  readonly planDocumentReference: string;
};

export type HealthContinuationReview = HealthContinuationEvent & (
  | { readonly status: 'pending_facts' | 'pending_schedule' | 'ineligible' }
  | {
      readonly status: 'eligible';
      readonly notices: readonly {
        readonly type: 'qualifying_event' | 'election';
        readonly responsibleParty: 'employer' | 'plan_administrator';
        readonly dueOn: string;
      }[];
      readonly electionDueOn: string;
      readonly coverageLossOn: string;
      readonly potentialCoverageThrough: string;
      readonly nextStep: 'await_election';
    }
);

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function validDate(value: unknown): value is string {
  return typeof value === 'string' && !value.startsWith('0000') && isDateOnly(value);
}

export async function reviewHealthContinuation(
  context: ExecutionContext,
  input: unknown,
  findEvent: (context: ExecutionContext, target: BenefitEligibilityReviewTarget) => Promise<HealthContinuationEvent | undefined>,
): Promise<Result<HealthContinuationReview>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.health_continuation.review')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { enrollmentId, statusChangeId, facts, confirmedSchedule } = input as Partial<ReviewHealthContinuationInput>;
  if (typeof enrollmentId !== 'string' || !UUID.test(enrollmentId)
    || typeof statusChangeId !== 'string' || !UUID.test(statusChangeId)) return err({ code: 'invalid_input' });
  if (facts !== undefined && (!facts || typeof facts !== 'object' || Array.isArray(facts))) {
    return err({ code: 'invalid_input' });
  }
  const criteria = [facts?.federalCobraApplies, facts?.coveredBeforeEvent, facts?.losesCoverageBecauseOfEvent, facts?.grossMisconduct];
  if (criteria.some(value => value !== undefined && typeof value !== 'boolean')) return err({ code: 'invalid_input' });

  const event = await findEvent(context, { enrollmentId, statusChangeId });
  if (!event) return err({ code: 'not_found' });
  if (facts?.federalCobraApplies === false || facts?.coveredBeforeEvent === false
    || facts?.losesCoverageBecauseOfEvent === false || facts?.grossMisconduct === true) {
    return ok({ ...event, status: 'ineligible' });
  }
  if (criteria.includes(undefined)) return ok({ ...event, status: 'pending_facts' });
  if (confirmedSchedule === undefined) return ok({ ...event, status: 'pending_schedule' });
  if (!confirmedSchedule || typeof confirmedSchedule !== 'object') return err({ code: 'invalid_input' });

  const { employmentEndedOn } = event;
  const { employerNoticeDueOn, electionNoticeDueOn, electionDueOn, coverageLossOn, potentialCoverageThrough } = confirmedSchedule;
  if (!validDate(electionNoticeDueOn) || electionNoticeDueOn < employmentEndedOn
    || !validDate(coverageLossOn) || coverageLossOn < employmentEndedOn
    || !validDate(electionDueOn) || electionDueOn < coverageLossOn
    || !validDate(potentialCoverageThrough) || potentialCoverageThrough < coverageLossOn
    || (employerNoticeDueOn !== undefined && (!validDate(employerNoticeDueOn) || employerNoticeDueOn < employmentEndedOn))) {
    return err({ code: 'invalid_input' });
  }

  const notices: Extract<HealthContinuationReview, { status: 'eligible' }>['notices'] = [
    ...(employerNoticeDueOn === undefined ? [] : [{
      type: 'qualifying_event', responsibleParty: 'employer', dueOn: employerNoticeDueOn,
    } as const]),
    { type: 'election', responsibleParty: 'plan_administrator', dueOn: electionNoticeDueOn },
  ];
  return ok({ ...event, status: 'eligible', notices, electionDueOn, coverageLossOn, potentialCoverageThrough, nextStep: 'await_election' });
}
