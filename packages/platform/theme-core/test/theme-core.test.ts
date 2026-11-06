import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { compileTheme, validateOrganizationTheme } from '../src/index.js';
const harborPine = {
  schemaVersion: 1 as const,
  organizationId: 'harbor-pine',
  brand: { primary: '#0f6e66', primaryDark: '#5cc3b6', neutralTint: '#c9b98f' },
  typography: { bodyFamily: 'Source Sans 3', headingFamily: 'Fraunces' },
  assets: { logo: 'https://cdn.example.com/harbor-pine/logo.svg', alt: 'Harbor & Pine' },
};

test('a valid organization theme exposes its primary accent color in the light palette', () => {
  assert.equal(validateOrganizationTheme(harborPine).organizationId, 'harbor-pine');
  assert.equal(compileTheme(harborPine).light['color.accent.solid'], '#0f6e66');
});

test('invalid theme colors, unsafe logo URLs, and missing font faces are rejected', () => {
  assert.throws(() => validateOrganizationTheme({ ...harborPine, brand: { primary: 'teal' } }), /Invalid organization theme schema/);
  assert.throws(() => validateOrganizationTheme({ ...harborPine, assets: { logo: 'javascript:alert(1)', alt: 'Bad' } }), /HTTPS/);
  assert.throws(() => validateOrganizationTheme({ ...harborPine, typography: { fontFaces: {} } }), /Invalid theme typography/);
});
