module.exports = {
  extends: 'erb',
  plugins: ['@typescript-eslint'],
  rules: {
    // A temporary hack related to IDE not resolving correct package.json
    'import/no-extraneous-dependencies': 'off',
    'react/react-in-jsx-scope': 'off',
    'react/jsx-filename-extension': 'off',
    'import/extensions': 'off',
    'import/no-unresolved': 'off',
    'import/no-import-module-exports': 'off',
    'no-shadow': 'off',
    '@typescript-eslint/no-unused-vars': 'warn',
    camelcase: 'off',
    'import/no-mutable-exports': 'off',
    'import/prefer-default-export': 'off',
    'no-unused-vars': 'off',
    'react/function-component-definition': 'off',
    'consistent-return': 'off',
    'react-hooks/exhaustive-deps': 'off',
    'react/no-unstable-nested-components': 'off',
    'no-new': 'off',
    'no-extra-boolean-cast': 'off',
    'no-else-return': 'off',
    '@typescript-eslint/no-shadow': 'off',
    'no-plusplus': 'off',
    'no-underscore-dangle': 'off',
    'no-nested-ternary': 'off',
    'no-console': 'off',
    'prettier/prettier': 'off',
    'prefer-const':'off',
    'eqeqeq':'off',
    'radix':'off',
    'no-unused-expressions':'off'
    'import/newline-after-import':'off'
  },
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
  },
  settings: {
    'import/resolver': {
      // See https://github.com/benmosher/eslint-plugin-import/issues/1396#issuecomment-575727774 for line below
      node: {},
      webpack: {
        config: require.resolve('./.erb/configs/webpack.config.eslint.ts'),
      },
      typescript: {},
    },
    'import/parsers': {
      '@typescript-eslint/parser': ['.ts', '.tsx'],
    },
  },
};
