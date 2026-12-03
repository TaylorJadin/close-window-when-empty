import esbuild from 'esbuild';

// `node esbuild.config.mjs dev` keeps debug logging and adds a source map;
// the default production build drops the logging and minifies.
const dev = process.argv[2] === 'dev';

await esbuild.build({
    entryPoints: ['src/main.ts'],
    outfile: 'main.js',
    bundle: true,
    external: ['obsidian'],
    format: 'cjs',
    target: 'es2018',
    define: { DEV: String(dev) },
    minify: !dev,
    sourcemap: dev ? 'inline' : false,
    logLevel: 'info',
});
