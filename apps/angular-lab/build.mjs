import { build } from 'esbuild';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, '../web/public/angular-lab');
await mkdir(out, { recursive: true });
await build({
  entryPoints: [path.join(here, 'src/main.ts')],
  outfile: path.join(out, 'main.js'),
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  tsconfig: path.join(here, 'tsconfig.json'),
  minify: true,
  define: { ngDevMode: 'false' },
});
await writeFile(
  path.join(out, 'index.html'),
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="CampusCart Angular lab companion"><title>Angular Catalog | CampusCart</title><style>body{margin:0;font:14px Arial,sans-serif;background:#f7f8f2;color:#274231}*{box-sizing:border-box}button,input{font:inherit}button{cursor:pointer}button:disabled{opacity:.45;cursor:not-allowed}a{color:#34694d}button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid #8cac75;outline-offset:3px}</style></head><body><campus-root>Loading the Angular catalog…</campus-root><script type="module" src="./main.js"></script></body></html>`,
);
console.log('Angular companion built → /angular-lab/index.html');
