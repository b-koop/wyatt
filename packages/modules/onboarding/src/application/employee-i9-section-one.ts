import { err, ok, type ExecutionContext } from '@wyatt/kernel';

export type SubmitEmployeeI9SectionOneInput = { submissionReference: string };
export type EmployeeI9SectionOneReceipt = {
  status: 'submitted';
  submittedAt: Date;
  remainingStep: 'employer' | 'none';
};

export interface EmployeeI9SectionOneRepository {
  submit(context: ExecutionContext, reference: string): Promise<void>;
  readOwn(context: ExecutionContext, reference?: string): Promise<EmployeeI9SectionOneReceipt | undefined>;
}

export async function submitOwnEmployeeI9SectionOne(
  context: ExecutionContext, input: unknown, repository: EmployeeI9SectionOneRepository,
) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const reference = input && typeof input === 'object' && 'submissionReference' in input ? input.submissionReference : undefined;
  if (typeof reference !== 'string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(reference)) {
    return err({ code: 'invalid_input' });
  }
  await repository.submit(context, reference);
  const receipt = await repository.readOwn(context, reference);
  return receipt ? ok(receipt) : err({ code: 'not_found' });
}

export async function getOwnEmployeeI9SectionOne(
  context: ExecutionContext, repository: EmployeeI9SectionOneRepository,
) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const receipt = await repository.readOwn(context);
  return receipt ? ok(receipt) : err({ code: 'not_found' });
}
