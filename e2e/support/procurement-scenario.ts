import { randomUUID } from 'node:crypto';
import { createDatabase, type Database } from '@wyatt/db';
import { migrateModule } from '@wyatt/db/migrate';
import type { ExecutionContext, Result } from '@wyatt/kernel';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { procurementMigrations } from '@wyatt/procurement/migrations';
import { createWyattApplication, type WyattApplication } from '@wyatt/service';

export class ProcurementScenario {
  private ownerDatabase?: Database;
  private database?: Database;
  private wyatt?: WyattApplication;
  private context?: ExecutionContext;
  private created = false;
  private result?: Result<unknown>;
  private supplierProposalResult?: Result<unknown>;
  readonly request = {
    item: 'safety glasses',
    quantity: 12,
    workSite: 'North Plant',
    requestedDeliveryDate: '2026-01-15',
    purpose: 'Replace damaged protective equipment',
  };
  readonly supplierProposal = {
    businessIdentity: 'North Star Safety Supplies',
    contactDetails: 'Morgan Lee, morgan@example.test',
  };

  async setUpRequester(permission = 'procurement.request.create'): Promise<void> {
    const ownerUrl = process.env.DATABASE_OWNER_URL;
    const appUrl = process.env.DATABASE_APP_URL;
    if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for procurement scenarios');
    await migrateModule(ownerUrl, 'organization', organizationMigrations);
    await migrateModule(ownerUrl, 'procurement', procurementMigrations);
    this.ownerDatabase = createDatabase(ownerUrl);
    this.database = createDatabase(appUrl);
    this.wyatt = createWyattApplication({ database: this.database, organizationBaseDomain: 'example.test' });
    const creator = {
      id: randomUUID() as ExecutionContext['principal']['id'],
      kind: 'user' as const,
      permissions: ['organization.create'],
    };
    const workspace = await this.wyatt.bootstrap.organization.createWorkspace(creator, {
      name: 'Procurement Workspace',
      primaryOperatingJurisdiction: 'United States',
    });
    if (!workspace.ok) throw new Error('Given step must create the procurement organization');
    this.created = true;
    this.context = {
      organizationId: workspace.value.id,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: [permission],
      },
      now: new Date('2026-01-01T00:00:00.000Z'),
    };
  }
  async setUpBuyer(): Promise<void> {
    await this.setUpRequester('procurement.supplier.propose');
  }


  async submitRequest(): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given steps must establish a procurement requester first');
    this.result = await this.wyatt.modules.procurement.submitBusinessNeedRequest(this.context, this.request);
  }
  async recordUnauthorizedCommitment(): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given steps must establish a procurement requester first');
    this.result = await this.wyatt.modules.procurement.submitBusinessNeedRequest(this.context, {
      ...this.request,
      requestedDeliveryDate: '2026-01-12',
      purpose: 'The order was promised to a supplier before approval',
      priorCommitmentMadeWithoutApproval: true,
    });
  }

  async submitWithoutDeliveryLocation(): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given steps must establish a procurement requester first');
    this.result = await this.wyatt.modules.procurement.submitBusinessNeedRequest(this.context, {
      item: 'safety glasses',
      quantity: 12,
      requestedDeliveryDate: '2026-01-15',
      purpose: 'Replace damaged protective equipment',
    });
  }


  async proposeSupplier(): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given steps must establish a procurement buyer first');
    this.supplierProposalResult = await this.wyatt.modules.procurement.proposeSupplier(
      this.context,
      this.supplierProposal,
    );
  }

  get recordedSupplierProposal(): Result<unknown> | undefined {
    return this.supplierProposalResult;
  }

  get recordedRequest(): Result<unknown> | undefined {
    return this.result;
  }

  async close(): Promise<void> {
    const ownerDatabase = this.ownerDatabase;
    const database = this.database;
    try {
      if (ownerDatabase && this.context && this.created) {
        await ownerDatabase.pool.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [this.context.organizationId]);
      }
    } finally {
      await Promise.all([ownerDatabase?.close(), database?.close()]);
    }
  }
}
