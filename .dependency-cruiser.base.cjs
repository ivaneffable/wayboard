/**
 * Shared dependency-cruiser rules for every package in the monorepo.
 * Each package extends this file from its own .dependency-cruiser.cjs.
 */

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      comment:
        'Circular imports make modules harder to reason about and can break initialization order.',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'no-orphans',
      comment:
        'Modules that nothing imports and that import nothing are usually leftovers. Entry points, type declarations, config files and test setup files are exempt.',
      severity: 'error',
      from: {
        orphan: true,
        pathNot: [
          '\\.d\\.ts$',
          '(^|/)[^/]+\\.config\\.(js|cjs|mjs|ts)$',
          '(^|/)tsconfig.*\\.json$',
          '(^|/)src/main\\.tsx$',
          '(^|/)(testSetup|setupTests|vitest\\.setup)\\.(ts|tsx)$',
        ],
      },
      to: {},
    },
    {
      name: 'not-to-test',
      comment: 'Production code must not import test files.',
      severity: 'error',
      from: { pathNot: '\\.(test|spec)\\.(ts|tsx)$' },
      to: { path: '\\.(test|spec)\\.(ts|tsx)$' },
    },
    {
      name: 'not-to-dev-dep',
      comment:
        'Production code must not import devDependencies at runtime. Test files, test setup files, declaration files and type-only imports are exempt.',
      severity: 'error',
      from: {
        pathNot: [
          '\\.d\\.ts$',
          '\\.(test|spec)\\.(ts|tsx)$',
          '(^|/)(testSetup|setupTests|vitest\\.setup)\\.(ts|tsx)$',
        ],
      },
      to: {
        dependencyTypes: ['npm-dev'],
        dependencyTypesNot: ['type-only'],
      },
    },
  ],
};
