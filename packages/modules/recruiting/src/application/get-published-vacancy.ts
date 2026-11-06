import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { PublishedVacancy, VacancyRepository } from './vacancy-ports.js';

export async function getPublishedVacancy(
  context: ExecutionContext,
  vacancyId: string,
  repository: VacancyRepository,
): Promise<Result<PublishedVacancy>> {
  if (!isUuid(vacancyId)) return err({ code: 'invalid_input' });
  const vacancy = await repository.getPublished(context.organizationId, vacancyId);
  if (!vacancy) return err({ code: 'not_found' });
  return ok(vacancy);
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
