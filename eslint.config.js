// @ts-check
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';

export default tseslint.config(
  // Global ignores
  {
    ignores: ['legacy/', 'dist/', 'node_modules/'],
  },
  // TypeScript recommended rules
  ...tseslint.configs.recommended,
  // React hooks rules
  {
    plugins: {
      'react-hooks': reactHooks,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
    },
  },
  // Custom security rules
  {
    rules: {
      'no-eval': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector: 'CallExpression[callee.object.name="document"][callee.property.name="write"]',
          message: 'document.write() is forbidden — use DOM methods instead.',
        },
        {
          selector: 'NewExpression[callee.name="Function"]',
          message: 'new Function() is forbidden — it evaluates arbitrary code.',
        },
      ],
      'no-restricted-properties': [
        'error',
        {
          property: 'innerHTML',
          message:
            'Direct .innerHTML assignment is forbidden — use textContent or DOM methods to avoid XSS.',
        },
      ],
    },
  }
);
