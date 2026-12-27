// Checks the syntax of every script as a module; `node --check` alone lets broken .js modules through. Run with: node --experimental-vm-modules test/syntax.mjs
import { readdirSync, readFileSync } from 'node:fs';
import { SourceTextModule } from 'node:vm';

let bad = 0, n = 0;
for (const dir of ['src', 'tools', 'tools/models', 'test']) for (const f of readdirSync(new URL('../' + dir + '/', import.meta.url))) {
  if (!/\.m?js$/.test(f)) continue; n++;
  try { new SourceTextModule(readFileSync(new URL('../' + dir + '/' + f, import.meta.url), 'utf8'), { identifier: dir + '/' + f }); } catch (e) { bad++; console.error(dir + '/' + f + ': ' + String(e.stack).split('\n').slice(0, 5).join('\n')); }
}
console.log(bad ? bad + ' broken' : `OK – ${n} scripts`); process.exitCode = bad ? 1 : 0;
