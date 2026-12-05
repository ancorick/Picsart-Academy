// The linter: ESLint's recommended rules. The site (frontend/) runs in the browser, the service (backend/), the tools
// and this file in Node.   npm run lint
import { defineConfig, globalIgnores } from "eslint/config";
import js from "@eslint/js";
import globals from "globals";

export default defineConfig([
  globalIgnores([
    "**/node_modules/",
    "backend/data/",
    "tools/check-out/",
    "docs/",
    "screenshots/",
    "frontend/piecesV2/",
  ]),
  js.configs.recommended,
  { languageOptions: { ecmaVersion: "latest", sourceType: "module" } },
  // (a `catch (e)` that needs no `e` is fine; what is left over unused is pointed at, not an error)
  { rules: { "no-unused-vars": ["warn", { caughtErrors: "none" }], "no-useless-assignment": "warn" } },
  { files: ["frontend/**/*.js"], languageOptions: { globals: globals.browser } },
  { files: ["backend/**/*.{js,mjs}", "tools/**/*.mjs", "*.js"], languageOptions: { globals: globals.node } },
]);
