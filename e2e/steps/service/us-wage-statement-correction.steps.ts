import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { FinanceScenario } from '../../support/finance-scenario';
import { Given, When, Then } from '../../support/fixtures';

type Accounts = Awaited<ReturnType<FinanceScenario['preparePayrollResultAccounts']>>;
const corrections = new WeakMap<FinanceScenario, Accounts & { correctionId: string }>();
const statement = {
  taxYear: 2025 as const, filedStatementReference: '2025 accepted W-2 for EMP-74',
  previouslyReportedMinor: 4900000, correctedMinor: 4950000,
};
const filingReference = 'SSA correction receipt 19';
const conflict = { ok: false, error: { code: 'conflict' } };
const forbidden = { ok: false, error: { code: 'forbidden' } };

function correctionFor(scenario: FinanceScenario) {
  const correction = corrections.get(scenario);
  if (!correction) throw new Error('Expected a confirmed wage statement correction');
  return correction;
}

Given('the responsible filer confirms an error on a filed Form W-{int}', async ({ financeScenario }, formNumber: number) => {
  expect(formNumber).toBe(2);
  const accounts = await financeScenario.preparePayrollResultAccounts();
  const correctionId = randomUUID();
  const { finance, reviewer, approver } = accounts;
  const filer = { ...reviewer, principal: { ...reviewer.principal, permissions: ['finance.payroll.wage_correction.file'] } };
  const input = { ...statement, correctionId };
  expect(await finance.confirmUsWageStatementCorrection(approver, input)).toEqual(forbidden);
  expect(await finance.confirmUsWageStatementCorrection(filer, input)).toEqual({ ok: true, value: true });
  expect(await finance.confirmUsWageStatementCorrection(filer, { ...input, correctedMinor: 5000000 })).toEqual(conflict);
  corrections.set(financeScenario, { ...accounts, reviewer: filer, correctionId });
});

When('the filer processes a correction', async ({ financeScenario }) => {
  const { finance, reviewer: filer, approver, correctionId } = correctionFor(financeScenario);
  const decider = { ...approver, principal: { ...approver.principal, permissions: ['finance.payroll.wage_correction.approve'] } };
  const input = { correctionId, filingReference };
  expect(await finance.recordUsWageStatementCorrectionFiling(filer, input)).toEqual(conflict);
  expect(await finance.approveUsWageStatementCorrection({
    ...filer, principal: { ...filer.principal, permissions: decider.principal.permissions },
  }, { correctionId })).toEqual(conflict);
  expect(await finance.approveUsWageStatementCorrection(decider, { correctionId })).toEqual({ ok: true, value: true });
  expect(await finance.recordUsWageStatementCorrectionFiling(filer, input)).toEqual({ ok: true, value: true });
  const later = { ...filer, now: new Date(filer.now.getTime() + 60000) };
  expect(await finance.recordUsWageStatementCorrectionFiling(later, input)).toEqual({ ok: true, value: true });
  expect(await finance.recordUsWageStatementCorrectionFiling(later, { ...input, filingReference: 'Different receipt' })).toEqual(conflict);
});

Then('the correction follows applicable Form W-2c instructions', async ({ financeScenario }) => {
  const { finance, approver, correctionId } = correctionFor(financeScenario);
  const reader = { ...approver, principal: { ...approver.principal, permissions: ['finance.payroll.wage_correction.read'] } };
  expect(await finance.getUsWageStatementCorrection(reader, { correctionId })).toMatchObject({
    ok: true, value: {
      ...statement, correctionId, form: 'W-2c', box: 1,
      instructionsUrl: 'https://www.irs.gov/pub/irs-prior/iw2w3--2025.pdf',
    },
  });
});

Then("the correction remains traceable with its approval history under the employer's records process", async ({ financeScenario }) => {
  const { finance, reviewer: filer, approver, correctionId } = correctionFor(financeScenario);
  const reader = { ...approver, principal: { ...approver.principal, permissions: ['finance.payroll.wage_correction.read'] } };
  expect(await finance.getUsWageStatementCorrection(reader, { correctionId })).toMatchObject({
    ok: true, value: {
      confirmation: { principalId: filer.principal.id, at: filer.now },
      approval: { principalId: approver.principal.id, at: approver.now },
      filing: { principalId: filer.principal.id, at: filer.now, reference: filingReference },
    },
  });
  expect(await finance.getUsWageStatementCorrection(filer, { correctionId })).toEqual(forbidden);
  expect(await finance.getUsWageStatementCorrection({
    ...reader, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { correctionId })).toEqual({ ok: false, error: { code: 'not_found' } });
});
