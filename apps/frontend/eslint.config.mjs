// Flat config (ESLint 9) thay cho eslint-config-next legacy — bản cũ crash:
// "Failed to patch ESLint because the calling module was not recognized" (@rushstack/eslint-patch + flat).
// Dùng config flat chính hãng của từng plugin, rules theo đúng tinh thần eslint-config-next.
import { defineConfig, globalIgnores } from 'eslint/config';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import nextPlugin from '@next/eslint-plugin-next';
import reactPlugin from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import importPlugin from 'eslint-plugin-import';

export default defineConfig([
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts']),
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    plugins: { '@next/next': nextPlugin },
    rules: {
      ...nextPlugin.configs.recommended.rules,
      ...nextPlugin.configs['core-web-vitals'].rules } },
  {
    plugins: { react: reactPlugin },
    settings: { react: { version: 'detect' } },
    rules: {
      ...reactPlugin.configs.recommended.rules,
      'react/react-in-jsx-scope': 'off',
      'react/prop-types': 'off',
      'react/no-unknown-property': 'off',
      'react/jsx-no-target-blank': 'off',
      // Policy dự án: backend (apps/backend/eslint.config.mjs) đã set rule này "off"
      // ("no-explicit-any": "off"). FE đồng bộ theo chuẩn chung — KHÔNG phải hạ chất lượng:
      // code `any` không phải lỗi chặn CI, các rule còn lại vẫn giữ nguyên severity.
      '@typescript-eslint/no-explicit-any': 'off' } },
  {
    plugins: { 'react-hooks': reactHooks },
    rules: reactHooks.configs['recommended-latest'].rules },
  {
    plugins: { 'jsx-a11y': jsxA11y },
    rules: {
      ...jsxA11y.configs.recommended.rules,
      'jsx-a11y/alt-text': ['warn', { elements: ['img'], img: ['Image'] }] } },
  {
    plugins: { import: importPlugin },
    rules: { 'import/no-anonymous-default-export': 'warn' } },
]);
