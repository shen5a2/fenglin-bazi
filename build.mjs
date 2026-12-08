// 把 src/ 里的三个文件拼成 main.js（不需要 npm 依赖）：node build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const rd = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const wrap = (name, code) => `const ${name} = (function () { var module = { exports: {} }, exports = module.exports, define;\n${code}\nreturn module.exports; })();\n`;
const head = '// 风林八字排盘 · built from src/ by build.mjs — edit src/, not this file.\n// Bundles lunar-javascript (MIT, 6tail) — see THIRD_PARTY_NOTICES.md.\n';
writeFileSync(new URL('main.js', import.meta.url),
  head + wrap('LunarLib', rd('src/lunar.js')) + wrap('Mingpan', rd('src/bazi.js')) + 'Mingpan.useLib(LunarLib);\n\n' + rd('src/plugin.js'));
console.log('main.js written');
