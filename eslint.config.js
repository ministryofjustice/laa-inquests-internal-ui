import globals from "globals";
import tsParser from "@typescript-eslint/parser";
import love from "eslint-config-love";

export default [
  {
    ...love,
    files: ["**/*.js", "**/*.ts"],
  },
  // JS/Default config (no parser override)
  {
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
      ecmaVersion: "latest",
      sourceType: "module",
    },
  },
  // TypeScript config (only for TS files)
  {
    files: ["**/*.ts", "**/*.tsx"],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: "latest",
        sourceType: "module",
      },
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    rules: {
      indent: "off", // Prettier is handling this
      "linebreak-style": "off", // Prettier is handling this
      quotes: "off", // Prettier is handling this
      semi: "off", // Prettier is handling this
      "no-console": "off", // Stops complaining about putting messages in the console
      "no-negated-condition": "off",
      "unused-disable-directive": "off", // stops complaining about single line disable next line
      "prefer-named-capture-group": "off",
      "no-param-reassign": ["error", { props: false }], // Allow modifying properties of function parameters (common in Express middleware and reducers)
      // TypeScript declaration file best practices
      "@typescript-eslint/consistent-type-definitions": ["error", "interface"],
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/no-extraneous-class": [
        "error",
        { allowStaticOnly: true },
      ],
      "@typescript-eslint/no-magic-numbers": "off",
      "@typescript-eslint/no-namespace": "off", // Allow namespaces for declaration files
      "@typescript-eslint/triple-slash-reference": [
        "error",
        { path: "never", types: "prefer-import", lib: "never" },
      ],
      "@typescript-eslint/no-var-requires": "error",
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/class-methods-use-this": "off",
      "@typescript-eslint/strict-boolean-expressions": [
        "error",
        {
          allowNullableString: true,
        },
      ],
      "@typescript-eslint/no-unsafe-type-assertion": "off",
      "@typescript-eslint/max-params": "off",
    },
  },
  // Add a separate config for declaration files
  {
    files: ["**/*.d.ts"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off", // Sometimes needed in d.ts
      "@typescript-eslint/no-empty-interface": "off", // Sometimes needed in d.ts
      "@typescript-eslint/no-namespace": "off", // Namespaces are allowed in d.ts
    },
  },
  {
    files: ["src/use-cases/**/*.ts", "src/ports/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "axios",
              message:
                "Axios types and errors must remain inside outbound adapters.",
            },
            {
              name: "@azure/msal-node",
              message:
                "MSAL types and errors must remain inside the auth adapter.",
            },
            {
              name: "express",
              message:
                "Express types must remain inside inbound infrastructure and adapters.",
            },
          ],
        },
      ],
    },
  },
  // Ignore patterns
  {
    ignores: [
      "node_modules/*",
      "public/*",
      "tests/**/*.spec.ts", // Unit test specs (if any remain in tests/)
      "tests/playwright/**/*.spec.ts", // E2E test specs in new Playwright structure
      "tests/playwright/fixtures/*", // Test fixtures
      "tests/playwright/factories/*", // Test factories and mock handlers
      "tests/playwright/pages/*", // Page object models
      "tests/playwright/utils/*", // Test utilities and helpers
      "tests/playwright/playwright.config.ts", // Playwright configuration file
      "tests/helpers/*", // Test helper utilities (if any remain)
      "gatling/**", // Standalone Gatling package with its own tsconfig, not part of the root TypeScript project
      "docs/source/javascripts/application.js", // Parsing error this file was not found by the project service. Consider either including it in the `tsconfig.json` or including it in `allowDefaultProject`
      "docs/source/javascripts/govuk_frontend.js", // Documentation JavaScript file, not part of main TypeScript project
      "eslint.config.js", // Parsing error this file was not found by the project service. Consider either including it in the `tsconfig.json` or including it in `allowDefaultProject`,
      "coverage", // Ignore the code coverage output from linter
      "playwright-report/*", // Generated Playwright HTML report and trace bundles
      "test-results/*", // Generated Playwright test run artifacts
    ],
  },
];
