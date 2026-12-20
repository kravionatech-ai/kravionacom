import js from "@eslint/js";
import globals from "globals";
import ts from "typescript-eslint";

export default [
  { ignores: ["uploads/**", "public/**"] },
  js.configs.recommended,
  { languageOptions: { globals: globals.node } },
  { files: ["**/*.ts"], languageOptions: { parser: ts.parser }, rules: {
    "no-undef": "off",
    "no-unused-vars": "off",
    "@typescript-eslint/no-unused-vars": "error",
  }, plugins: { "@typescript-eslint": ts.plugin } },
];
