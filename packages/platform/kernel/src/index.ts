export type ErrorCode = 'unauthenticated' | 'forbidden' | 'not_found' | 'conflict' | 'invalid_input' | 'not_registered' | 'internal';
export interface WyattError { readonly code: ErrorCode; readonly message?: string; readonly details?: Readonly<Record<string, unknown>> }
export type Result<T, E extends WyattError = WyattError> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: E };
export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });
export const err = <E extends WyattError>(error: E): Result<never, E> => ({ ok: false, error });
export type Brand<T, Name extends string> = T & { readonly __brand: Name };
export type OrganizationId = Brand<string, 'OrganizationId'>;
export type PrincipalId = Brand<string, 'PrincipalId'>;
export interface Principal { readonly id: PrincipalId; readonly kind: 'user' | 'client'; readonly permissions: readonly string[]; readonly verifiedContactEmail?: string }
export interface ExecutionContext { readonly organizationId: OrganizationId; readonly principal: Principal; readonly now: Date }
export type EffectiveDate = Brand<string, 'EffectiveDate'>;
export interface EffectiveDated<T> { readonly value: T; readonly effectiveFrom: EffectiveDate; readonly effectiveTo?: EffectiveDate }
export interface EventEnvelope<TType extends string = string, TData = unknown> { readonly id: string; readonly type: TType; readonly version: number; readonly organizationId: OrganizationId; readonly occurredAt: Date; readonly data: TData }
export interface ScheduledJob { readonly name: string; readonly organizationId: OrganizationId; readonly runAt: Date; readonly payload: unknown }
export interface JobRunner { enqueue(job: ScheduledJob): Promise<void>; schedule(job: ScheduledJob): Promise<void>; every(name: string, intervalMs: number, payload?: unknown): Promise<void> }
