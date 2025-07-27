module.exports = {
  root: true,
  env: { browser: true, es2020: true, jest: true, node: true },
  extends: [
    'eslint:recommended',
    'plugin:react/recommended',
    'plugin:react/jsx-runtime',
    'plugin:react-hooks/recommended',
    'plugin:jsx-a11y/recommended',
    'plugin:prettier/recommended',
  ],
  ignorePatterns: ['dist', '.eslintrc.cjs', 'node_modules'],
  parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },
  settings: { react: { version: '18.2' } },
  plugins: ['react-refresh', 'jsx-a11y', 'prettier'],
  rules: {
    // Enterprise code quality rules
    'react-refresh/only-export-components': 'warn',
    'react/react-in-jsx-scope': 'off',
    'no-unused-vars': ['error', { 
      'argsIgnorePattern': '^_', 
      'varsIgnorePattern': '^_|React|VITE_',
      'ignoreRestSiblings': true 
    }],
    
    // Security and best practices
    'no-console': ['warn', { allow: ['warn', 'error'] }],
    'no-debugger': 'error',
    'no-alert': 'warn', // Changed to warn for gradual migration
    'no-eval': 'error',
    'no-implied-eval': 'error',
    'no-new-func': 'error',
    
    // React best practices - adjusted for gradual migration
    'react/prop-types': 'error',
    'react/jsx-no-bind': ['warn', { ignoreRefs: true, allowArrowFunctions: true }], // More lenient
    'react/jsx-no-leaked-render': 'warn', // Changed to warn
    'react/jsx-no-target-blank': 'error',
    'react/no-array-index-key': 'warn',
    'react/no-danger': 'warn', // Changed to warn for existing code
    'react/no-deprecated': 'error',
    'react/no-unsafe': 'error',
    
    // Code quality
    'prefer-const': 'error',
    'no-var': 'error',
    'eqeqeq': ['error', 'always'],
    'curly': 'warn', // Changed to warn for gradual migration
    'no-duplicate-imports': 'error',
    'no-unused-expressions': 'error',
    
    // Performance
    'react-hooks/exhaustive-deps': 'warn', // Changed to warn
    
    // Accessibility - adjusted for gradual migration
    'jsx-a11y/label-has-associated-control': 'warn', // Changed to warn
    'jsx-a11y/alt-text': 'warn',
    'jsx-a11y/aria-role': 'warn',
  },
};