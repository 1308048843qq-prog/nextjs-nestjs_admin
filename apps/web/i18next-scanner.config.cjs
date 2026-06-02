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
    defaultValue: '',
    func: {
      list: ['t', 'i18next.t'],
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
  transform: function customTransform(file, enc, done) {
    var parser = this.parser
    var lngs = parser.options.lngs
    var ns = parser.options.defaultNs

    lngs.forEach(function (lng) {
      var store = parser.resStore[lng] && parser.resStore[lng][ns]
      var scan = parser.resScan[lng] && parser.resScan[lng][ns]
      if (store) {
        Object.keys(store).forEach(function (key) {
          if (typeof store[key] !== 'object') {
            delete store[key]
          }
        })
      }
      if (scan) {
        Object.keys(scan).forEach(function (key) {
          if (typeof scan[key] !== 'object') {
            delete scan[key]
          }
        })
      }
    })

    done()
  },
}
