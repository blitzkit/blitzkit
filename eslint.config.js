import stylistic from "@stylistic/eslint-plugin";
import astro from "eslint-plugin-astro";
import reactHooks from "eslint-plugin-react-hooks";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";
import { rules } from "./eslint/rules.js";

export default defineConfig(
  globalIgnores([
    "**/.astro",
    "**/dist",
    "packages/closed",
    "packages/protos/src",
    "temp",
  ]),

  tseslint.configs.base,
  astro.configs["flat/base"],

  {
    plugins: {
      "@stylistic": stylistic,
      "react-hooks": reactHooks,
      blitzkit: { rules },
    },
  },

  {
    files: ["**/*.{js,ts,tsx,astro}"],

    rules: {
      "blitzkit/call-argument-keyword": "error",
      "blitzkit/constant-alias": "error",
      "blitzkit/css-class-case": "error",
      "blitzkit/destructure-copy": "error",
      "blitzkit/destructure-nested-props": "error",
      "blitzkit/iife": "error",
      "blitzkit/infinite-for": "error",
      "blitzkit/jsx-aria-label": "error",
      "blitzkit/jsx-vector-sub-prop": "error",
      "blitzkit/map-get-undefined": "error",
      "blitzkit/prefer-times": "error",
      "blitzkit/return-hook": "error",
      "blitzkit/return-type": "error",
      "blitzkit/single-line-doc-comment": "error",
      "blitzkit/string-union": "error",
      "blitzkit/switch-case-braces": "error",
      "blitzkit/type-from-function": "error",

      "@stylistic/padding-line-between-statements": [
        "error",
        {
          blankLine: "always",
          prev: "*",
          next: [
            "break",
            "continue",
            "do",
            "for",
            "if",
            "return",
            "switch",
            "throw",
            "while",
          ],
        },
        { blankLine: "any", prev: "if", next: "if" },
      ],
      "object-shorthand": [
        "error",
        "methods",
        { avoidExplicitReturnArrows: true },
      ],
      "react-hooks/rules-of-hooks": "error",
      curly: ["error", "multi-line"],
    },
  },

  {
    files: ["packages/website/src/config/**"],

    rules: {
      "blitzkit/config-function": "error",
      "blitzkit/config-name": "error",
    },
  },
);
