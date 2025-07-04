module.exports = {
  root: true,
  env: { browser: true, es2020: true, jest: true },
  extends: [
    'eslint:recommended',
    'plugin:react/recommended',
    'plugin:react/jsx-runtime',
    'plugin:react-hooks/recommended',
  ],
  ignorePatterns: ['dist', '.eslintrc.cjs'],
  parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },
  settings: { react: { version: '18.2' } },
  plugins: ['react-refresh'],
  rules: {
    'react-refresh/only-export-components': 'warn',
    'react/react-in-jsx-scope': 'off',
    'no-unused-vars': ['warn', { 'argsIgnorePattern': '^', 'varsIgnorePattern': 'React|VITE_' }], // Allow unused args, React, and VITE_ prefixed vars
  },
  env: { node: true, browser: true, es2020: true, jest: true }, // Add node environment for process
};