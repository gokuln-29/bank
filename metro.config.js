// Lombard Odier — Metro bundler configuration.
//
// We start from Expo's default and leave everything at its safe defaults.
// The Hermes-incompatible dynamic `import()` in @supabase/supabase-js is
// stripped at the babel layer instead (see babel.config.js), which is the
// only intervention needed.

const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

module.exports = config;
