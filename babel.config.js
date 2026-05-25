// Lombard Odier — Babel configuration.
//
// We use Expo's default preset and add a tiny plugin that surgically removes
// the one dynamic `import()` expression that Hermes (the AOT compiler used
// for Android release builds) can't parse.
//
// Context: Supabase JS v2.45+ ships an optional OpenTelemetry tracer that uses
//   const OTEL_PKG = '@opentelemetry/api';
//   import(/* webpackIgnore */ /* @vite-ignore */ OTEL_PKG).catch(() => null);
// hermesc fails with:
//   error: Invalid expression encountered
//
// Important: we ONLY rewrite `import(<Identifier>)` calls.  Legitimate dynamic
// imports inside React Native / Expo internals always use a string literal
// (`import('./LazyModule')`); rewriting those too caused the production APK
// to crash-loop on launch because lazy-loaded RN modules became rejected
// promises at runtime.

function disableNonStaticDynamicImports() {
  return {
    name: 'disable-non-static-dynamic-imports',
    visitor: {
      CallExpression(path) {
        const callee = path.node.callee;
        if (!callee || callee.type !== 'Import') return;

        const arg = path.node.arguments[0];
        if (!arg) return;

        // Preserve `import('literal-string')` — these are legitimate lazy
        // imports that RN / Expo / userland code may rely on at runtime.
        if (arg.type === 'StringLiteral' || arg.type === 'TemplateLiteral') {
          return;
        }

        // Replace `import(VARIABLE)` (the Supabase OTel pattern) with a
        // rejected promise.  Supabase wraps the call in `.catch()`, so OTel
        // becomes a no-op and everything else keeps working.
        path.replaceWithSourceString(
          "Promise.reject(new Error('dynamic-import-disabled'))"
        );
      },
    },
  };
}

module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    // CRITICAL ORDER:
    //   1. disableNonStaticDynamicImports — strips Supabase's hermesc-incompatible
    //      dynamic import(OTEL_PKG) call before anything else runs.
    //   2. react-native-worklets/plugin — MUST be LAST.  Reanimated 4.x ships its
    //      babel transform inside react-native-worklets, NOT inside
    //      react-native-reanimated.  Using 'react-native-reanimated/plugin' here
    //      (the Reanimated 3 name) crashes the production APK on launch the moment
    //      any worklet runs — including the SkeletonLoader shimmer on the boot
    //      screen, which is the first thing the app renders.
    plugins: [disableNonStaticDynamicImports, 'react-native-worklets/plugin'],
  };
};
