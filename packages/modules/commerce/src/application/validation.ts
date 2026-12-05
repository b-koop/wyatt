import type { ExecutionContext } from '@wyatt/kernel';

export function permitted(context: ExecutionContext, permission: string) {
  return context.principal.kind === 'user' && context.principal.permissions.includes(permission);
}

export function fields(input: unknown) {
  return input && typeof input === 'object' ? input as Record<string, unknown> : {};
}

export function readId(value: unknown) {
  return typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)
    ? value.toLowerCase() : undefined;
}

export function readText(value: unknown, limit: number) {
  return typeof value === 'string' && value.length <= limit && !/[\u0000-\u001f\u007f]/u.test(value)
    ? value.trim() : undefined;
}

export function readMessage(value: unknown, limit: number) {
  return typeof value === 'string' && value.length <= limit && !value.includes('\0') ? value.trim() : undefined;
}
