// Builds dist/ from src/ with no dependencies.
//   dist/litmus.esm.js     ES module
//   dist/litmus.js         <script> build: window.Litmus
//   dist/litmus.legacy.js  <script> build plus window.deforayValidator and the old helpers
//   dist/litmus.css        the theme, for pages that set injectStyles: false
//   *.min.js               minified copies of the three scripts
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { minify } from 'terser';

const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const css = readFileSync('src/litmus.css', 'utf8');
const minCss = css
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\s+/g, ' ')
  .replace(/\s*([{};,])\s*/g, '$1')
  .replace(/;}/g, '}')
  .trim();

const source = readFileSync('src/litmus.js', 'utf8')
  .replaceAll('__LITMUS_VERSION__', version)
  .replace('__LITMUS_CSS__', JSON.stringify(minCss));

const exported = [...source.matchAll(/^export (?:async )?(?:const|function|class) (\w+)/gm)].map((m) => m[1]);
const body = source.replace(/^export (?=(?:async )?(?:const|function|class) )/gm, '');

const script = (extra) => `${body.match(/^\/\*![^]*?\*\//)[0]}
(function (global) {
'use strict';
${body.replace(/^\/\*![^]*?\*\/\n/, '')}
global.Litmus = { ${exported.join(', ')} };
${extra}
})(typeof window !== 'undefined' ? window : globalThis);
`;

mkdirSync('dist', { recursive: true });
writeFileSync('dist/litmus.esm.js', source);
writeFileSync('dist/litmus.js', script(''));
writeFileSync('dist/litmus.legacy.js', script('installLegacy(global);'));
writeFileSync('dist/litmus.css', css);

for (const name of ['litmus.esm', 'litmus', 'litmus.legacy']) {
  const { code } = await minify(readFileSync(`dist/${name}.js`, 'utf8'), {
    module: name.endsWith('esm'),
    format: { comments: /^!/ },
  });
  writeFileSync(`dist/${name}.min.js`, `${code}\n`);
}
console.log(`Built v${version}: ${exported.length} exports -> dist/`);
