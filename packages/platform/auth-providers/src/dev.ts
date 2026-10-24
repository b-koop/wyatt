import type { Principal } from '@wyatt/kernel';
import type { ProviderDefinition } from '@wyatt/auth';
export function developmentProvider(principal: Principal): ProviderDefinition {
  return { id: 'development', createAuth: () => ({ authenticateSession: async () => principal, authenticateClient: async () => principal }) };
}
