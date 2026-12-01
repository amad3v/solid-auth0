import pkg from '../package.json' with { type: 'json' };

/**
 * Compile-time constants shared by the build (tsdown) and the tests (Vitest),
 * so `src/constants.ts` reports the published name and version.
 */
export const libDefine: Record<string, string> = {
  __LIB_NAME__: JSON.stringify(pkg.name),
  __LIB_VER__: JSON.stringify(pkg.version),
};
