module.exports = {
  forbidden: [
    { name: 'web-no-data-access-internals', severity: 'error', from: { path: '^apps/web/' }, to: { path: '^packages/(modules|platform/db)/|^drizzle-orm$' } },
    { name: 'worker-no-web-ui-or-modules', severity: 'error', from: { path: '^apps/worker/' }, to: { path: '^(apps/web|packages/ui|packages/modules)/|^react$|^react-dom$|^next$' } },
    { name: 'worker-only-platform-claim-dependencies', severity: 'error', from: { path: '^apps/worker/' }, to: { path: '^packages/platform/', pathNot: '^packages/platform/(db|kernel)/' } },
    { name: 'service-no-framework-or-ui', severity: 'error', from: { path: '^packages/service/' }, to: { path: '^packages/ui/|^react$|^react-dom$|^next$|^vanilla-extract' } },
    { name: 'modules-no-ui-or-framework', severity: 'error', from: { path: '^packages/modules/' }, to: { path: 'react|next|vanilla-extract' } },
    { name: 'platform-no-business', severity: 'error', from: { path: '^packages/platform/' }, to: { path: '^packages/(modules|service)/' } },
    { name: 'ui-no-business-or-data', severity: 'error', from: { path: '^packages/ui/' }, to: { path: '^packages/(modules|service|platform/db)/' } },
    { name: 'ui-imports-theme-core-only', severity: 'error', from: { path: '^packages/ui/' }, to: { path: '^packages/platform/', pathNot: '^packages/platform/theme-core/' } },
    { name: 'auth-port-only-kernel', severity: 'error', from: { path: '^packages/platform/auth/' }, to: { path: '^packages/', pathNot: '^packages/platform/kernel/' } },
    { name: 'auth-provider-dependencies', severity: 'error', from: { path: '^packages/platform/auth-providers/' }, to: { path: '^packages/', pathNot: '^packages/platform/(auth|kernel)/' } },
    { name: 'better-auth-adapter-only', severity: 'error', from: { path: '^(apps|packages)/', pathNot: '^packages/platform/auth-adapter-better-auth/' }, to: { path: '^(?:better-auth(?:/|$)|@better-auth/)' } },
    { name: 'server-only-web-server-only', severity: 'error', from: { path: '^(apps|packages)/', pathNot: '^apps/web/src/server/' }, to: { path: 'server-only' } },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '^apps/web/\\.next[/-]' },
    tsConfig: { fileName: 'tsconfig.json' },
  },
};
