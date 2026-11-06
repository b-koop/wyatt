import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { EstablishOrganizationStructureInput, OrganizationStructure, OrganizationStructureCollection } from '../index.js';
import type { OrganizationStructureReader, OrganizationStructureRepository } from '../application/establish-organization-structure.js';

interface OrganizationUnitRow extends Record<string, unknown> {
  readonly id: string;
  readonly name: string;
  readonly updateOwnerName: string;
}

interface PositionRow extends Record<string, unknown> {
  readonly id: string;
  readonly organizationUnitId: string;
  readonly name: string;
  readonly updateOwnerName: string;
}

export class PostgresOrganizationStructureRepository implements OrganizationStructureRepository, OrganizationStructureReader {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async create(organizationId: string, input: EstablishOrganizationStructureInput): Promise<OrganizationStructure> {
    const unitResult = await this.transaction.execute<OrganizationUnitRow>(sql`
      INSERT INTO workforce.organization_units (organization_id, name, update_owner_name)
      VALUES (${organizationId}, ${input.organizationUnit.name}, ${input.organizationUnit.updateOwnerName})
      RETURNING id, name, update_owner_name AS "updateOwnerName"
    `);
    const organizationUnit = unitResult.rows[0];
    if (!organizationUnit) throw new Error('Organization unit insert returned no row');

    const positionResult = await this.transaction.execute<PositionRow>(sql`
      INSERT INTO workforce.positions (organization_id, organization_unit_id, name, update_owner_name)
      VALUES (${organizationId}, ${organizationUnit.id}, ${input.position.name}, ${input.position.updateOwnerName})
      RETURNING id, organization_unit_id AS "organizationUnitId", name, update_owner_name AS "updateOwnerName"
    `);
    const position = positionResult.rows[0];
    if (!position) throw new Error('Position insert returned no row');
    return { organizationUnit, position };
  }

  async list(organizationId: string): Promise<OrganizationStructureCollection> {
    const units = await this.transaction.execute<OrganizationUnitRow>(sql`
      SELECT id, name, update_owner_name AS "updateOwnerName"
      FROM workforce.organization_units
      WHERE organization_id = ${organizationId}
      ORDER BY name, id
    `);
    const positions = await this.transaction.execute<PositionRow>(sql`
      SELECT id, organization_unit_id AS "organizationUnitId", name, update_owner_name AS "updateOwnerName"
      FROM workforce.positions
      WHERE organization_id = ${organizationId}
      ORDER BY name, id
    `);
    return { organizationUnits: units.rows, positions: positions.rows };
  }
}
