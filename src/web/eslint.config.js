import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Everything a browser has that Node doesn't: document, window, localStorage and so on.
const domGlobals = Object.keys(globals.browser).filter(
  (name) => !(name in globals['shared-node-browser']),
);

export default tseslint.config(
  { ignores: ['dist'] },
  js.configs.recommended,
  tseslint.configs.strict,
  { languageOptions: { globals: globals.browser } },
  {
    files: ['src/core/**/*.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        ...domGlobals.map((name) => ({ name, message: 'src/core must not use DOM APIs.' })),
        { name: 'globalThis', message: 'src/core must not reach DOM APIs through globalThis.' },
      ],
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['**/ui/**'], message: 'src/core must not import from src/ui.' }] },
      ],
    },
  },
);
