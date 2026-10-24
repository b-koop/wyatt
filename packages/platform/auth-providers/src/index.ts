import type { ProviderDefinition } from '@wyatt/auth';
export class ProviderRegistry {
  readonly #providers = new Map<string, ProviderDefinition>();
  register(provider: ProviderDefinition): void { if (this.#providers.has(provider.id)) throw new Error(`Auth provider already registered: ${provider.id}`); this.#providers.set(provider.id, provider); }
  get(id: string): ProviderDefinition { const provider = this.#providers.get(id); if (!provider) throw new Error(`Auth provider is not registered: ${id}`); return provider; }
}
