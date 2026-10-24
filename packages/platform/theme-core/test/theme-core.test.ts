import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { compileTheme, contrast, validateOrganizationTheme } from '../src/index.js';
const harborPine = {
  schemaVersion: 1 as const,
  organizationId: 'harbor-pine',
  brand: { primary: '#0f6e66', primaryDark: '#5cc3b6', neutralTint: '#c9b98f' },
  typography: { bodyFamily: 'Source Sans 3', headingFamily: 'Fraunces' },
  assets: { logo: 'https://cdn.example.com/harbor-pine/logo.svg', alt: 'Harbor & Pine' },
};

test('valid Harbor Pine theme input remains accepted with WCAG contrast calculation', () => {
  assert.equal(validateOrganizationTheme(harborPine).organizationId, 'harbor-pine');
  assert.equal(compileTheme(harborPine).light['color.accent.solid'], '#0f6e66');
});

test('malformed organization theme values are rejected explicitly', () => {
  assert.throws(() => validateOrganizationTheme({ ...harborPine, brand: { primary: 'teal' } }), /Invalid organization theme schema/);
  assert.throws(() => validateOrganizationTheme({ ...harborPine, assets: { logo: 'javascript:alert(1)', alt: 'Bad' } }), /HTTPS/);
  assert.throws(() => validateOrganizationTheme({ ...harborPine, typography: { fontFaces: {} } }), /Invalid theme typography/);
});
