import type { ExecutionContext, Principal } from '@wyatt/kernel';
export type { Principal };
export interface SessionAuth { authenticateSession(cookie: string): Promise<Principal | null> }
export interface ClientAuth { authenticateClient(authorization: string): Promise<Principal | null> }
export interface ProviderDefinition { readonly id: string; readonly createAuth: () => SessionAuth & ClientAuth }
export interface SocialProviderChoice { readonly providerId: string; readonly name: string }
export interface PrincipalContext { createContext(principal: Principal, organizationId: ExecutionContext['organizationId'], now?: Date): ExecutionContext }
