// For more info, see https://github.com/storybookjs/eslint-plugin-storybook#configuration-flat-config-format
import storybook from "eslint-plugin-storybook";

import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

// ---------- Module boundaries (used by `no-restricted-imports` below) ----------

// A module's repository is private: within the module it is imported relatively
// (`./post.repository`), and other modules go through that module's service.
// The alias form is therefore always a boundary break.
const repositoryImports = {
  group: ["@modules/*/*.repository", "**/modules/*/*.repository", "../*/*.repository"],
  message: "Repositories are private to their module. Call the owning module's service instead.",
};

// Controllers are constructed once, by their module's factory. Anywhere else,
// use the wired instance the composition root exports (types are fine).
const controllerImports = {
  group: ["@modules/*/*.controller"],
  allowTypeImports: true,
  message: "Import the wired controller instance from @lib/composition instead.",
};

// Each module factory (`<name>.module.ts`) is called once, by the composition
// root. Calling one anywhere else would build a second object graph.
const moduleImports = {
  group: ["@modules/*/*.module"],
  allowTypeImports: true,
  message: "Modules are wired once, in @lib/composition. Import the controller it exports instead.",
};

const legacyLayerImports = {
  group: ["@controllers/*", "@services/*", "@repositories/*", "@dtos/*", "@models/*"],
  message: "Layer folders were replaced by src/modules/<domain>/. Import from @modules/<domain>/<file>.",
};

const bannedPackages = [
  { name: "tsyringe", message: "The DI container was removed. Wire dependencies by hand in src/lib/composition.ts." },
  { name: "reflect-metadata", message: "Not needed: there is no DI container (see src/lib/composition.ts)." },
];

// eslint-config-next 16 ships native flat configs, so no FlatCompat shim.
// `prettier` goes after the Next configs so it can switch off their
// formatting rules.
const eslintConfig = defineConfig([...nextVitals, ...nextTs, prettier, {
  // React Compiler rules that eslint-plugin-react-hooks v7 (via
  // eslint-config-next 16) turned on. They flag pre-existing code in
  // useMobile, useMounted, useEditorJs and the shadcn sidebar skeleton;
  // warn until those are reworked, then delete this block.
  // Same globs as the config that registers the react-hooks plugin.
  files: ["**/*.{js,jsx,mjs,ts,tsx,mts,cts}"],
  rules: {
    "react-hooks/set-state-in-effect": "warn",
    "react-hooks/refs": "warn",
    "react-hooks/purity": "warn",
  },
}, globalIgnores([
  "node_modules/**",
  ".next/**",
  "out/**",
  "build/**",
  "next-env.d.ts",
]), ...storybook.configs["flat/recommended"], {
  // Module boundaries: see the patterns at the top of this file.
  files: ["src/**/*.{ts,tsx}"],
  rules: {
    "no-restricted-imports": ["error", {
      patterns: [repositoryImports, controllerImports, moduleImports, legacyLayerImports],
      paths: bannedPackages,
    }],
  },
}, {
  // The composition root is the one place that calls module factories. It
  // still can't reach a repository: modules wire those themselves.
  files: ["src/lib/composition.ts"],
  rules: {
    "no-restricted-imports": ["error", {
      patterns: [repositoryImports, legacyLayerImports],
      paths: bannedPackages,
    }],
  },
}]);

export default eslintConfig;
