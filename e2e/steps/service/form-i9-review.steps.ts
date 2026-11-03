import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

Given('an employee began work in the United States on Monday, February {int}, {int}, where Form I-{int} applies', async ({ formI9ReviewScenario }, day: number, year: number, formNumber: number) => {
  await formI9ReviewScenario.employeeBeganWork(toDateOnly(year, 2, day), formNumber);
});

Given('the employee is expected to work through Friday, February {int}, {int}', async ({ formI9ReviewScenario }, day: number, year: number) => {
  formI9ReviewScenario.employeeExpectedToWorkThrough(toDateOnly(year, 2, day));
});

Given('the employer has not completed Section {int}', async ({ formI9ReviewScenario }, section: number) => {
  if (section !== 2) throw new Error('This scenario tracks employer Section 2 completion');
  await formI9ReviewScenario.recordPendingSection2Review();
});

When('an authorized administrator reviews the employer\'s verification status', async ({ formI9ReviewScenario }) => {
  await formI9ReviewScenario.reviewEmployerVerificationStatus();
});

Then('the administrator can identify a pending Section {int} review due by Thursday, February {int}, {int}', async ({ formI9ReviewScenario }, section: number, day: number, year: number) => {
  expect(section).toBe(2);
  expect(formI9ReviewScenario.result).toMatchObject({
    ok: true,
    value: {
      employeeProfileId: formI9ReviewScenario.employeeId,
      status: 'pending',
      section2Deadline: toDateOnly(year, 2, day),
    },
  });
});

function toDateOnly(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}
