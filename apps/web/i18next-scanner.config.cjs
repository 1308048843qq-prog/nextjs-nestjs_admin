module.exports = {
  input: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/i18n/**',
    '!src/**/*.test.*',
    '!src/**/*.spec.*',
  ],
  options: {
    sort: true,
    lngs: ['en', 'zh'],
    defaultLng: 'en',
    ns: false,
    defaultNs: 'translation',
    keySeparator: '.',
    nsSeparator: false,
    func: {
      list: ['t'],
      extensions: ['.tsx', '.ts'],
    },
    trans: {
      component: 'Trans',
      i18nKey: 'i18nKey',
    },
    removeDefaultKeys: false,
    failOnUpdate: false,
    failOnWarnings: false,
    resource: {
      loadPath: 'src/i18n/locales/{{lng}}.json',
      savePath: 'src/i18n/locales/{{lng}}.json',
      json: '2',
    },
  },
}
