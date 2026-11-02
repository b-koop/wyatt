import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import { establishOrganizationStructure } from '../src/application/establish-organization-structure.js';
import type { OrganizationStructure, EstablishOrganizationStructureInput } from '../src/index.js';

const context: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'administrator-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: ['workforce.organization_structure.create'],
  },
  now: new Date('2026-01-01T00:00:00.000Z'),
};

const input: EstablishOrganizationStructureInput = {
  organizationUnit: { name: 'People Operations', updateOwnerName: 'Morgan Lee' },
  position: { name: 'People Operations Lead', updateOwnerName: 'Riley Chen' },
};

test('establishes an organization unit and position with named update owners', async () => {
  let persisted: OrganizationStructure | undefined;
  const result = await establishOrganizationStructure(context, input, {
    async create(organizationId, value) {
      persisted = {
        organizationUnit: { id: 'unit-a', name: value.organizationUnit.name, updateOwnerName: value.organizationUnit.updateOwnerName },
        position: { id: 'position-a', organizationUnitId: 'unit-a', name: value.position.name, updateOwnerName: value.position.updateOwnerName },
      };
      assert.equal(organizationId, context.organizationId);
      return persisted;
    },
  });

  assert.deepEqual(result, { ok: true, value: persisted });
  assert.deepEqual(persisted, {
    organizationUnit: { id: 'unit-a', name: 'People Operations', updateOwnerName: 'Morgan Lee' },
    position: { id: 'position-a', organizationUnitId: 'unit-a', name: 'People Operations Lead', updateOwnerName: 'Riley Chen' },
  });
});
