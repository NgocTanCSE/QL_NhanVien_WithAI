// Flat config (ESLint 9) thay cho eslint-config-next legacy — bản cũ crash:
// "Failed to patch ESLint because the calling module was not recognized" (@rushstack/eslint-patch + flat).
// Cùng pattern với apps/frontend/eslint.config.mjs (CI owner: DevA).
import { defineConfig, globalIgnores } from 'eslint/config';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import nextPlugin from '@next/eslint-plugin-next';

export default defineConfig([
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts']),
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    plugins: { '@next/next': nextPlugin },
    rules: {
      ...nextPlugin.configs.recommended.rules,
      ...nextPlugin.configs['core-web-vitals'].rules,
      // Policy dự án: backend (apps/backend/eslint.config.mjs) set no-explicit-any "off"
      // — FE/BFF đồng bộ theo chuẩn chung (xem apps/frontend/eslint.config.mjs).
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
]);
