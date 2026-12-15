const globals = require('./tests/node_modules/globals');
const rules = {
  'no-undef': 'error',
  'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none', varsIgnorePattern: '^_' }],
  'no-redeclare': 'error',
  'no-dupe-keys': 'error',
  'no-unreachable': 'error',
};
module.exports = [
  {
    files: ['src/app.js', 'src/engine.js', 'src/browser-api.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'script', globals: { ...globals.browser, XLSX: 'readonly', ChromoEngine: 'readonly', I18N: 'readonly', i18nLang: 'writable', setLang: 'readonly', t: 'readonly', tN: 'readonly', module: 'readonly' } },
    rules,
  },
  {
    files: ['src/i18n.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'script', globals: { ...globals.browser } },
    rules: { ...rules, 'no-unused-vars': 'off' },
  },
  {
    files: ['tests/*.cjs'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'commonjs', globals: { ...globals.node, ...globals.browser } },
    rules,
  },
];
