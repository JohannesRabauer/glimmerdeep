// Cuts the recorded voices out of the original files and puts them into one small file: node tools/takes.mjs <folder with the originals>
// Needs ffmpeg. Where the originals come from: sounds/CREDITS.md
import { execFileSync } from 'node:child_process'; import { readdirSync, writeFileSync, rmSync } from 'node:fs'; import path from 'node:path';
const { WHO } = await import('../src/takes.js'), dir = process.argv[2], SR = 32000, files = {};
(function walk(d) { for (const e of readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(ogg|flac|wav)$/.test(e.name)) files[e.name.replace(/\.\w+$/, '').replace('slightscream-', 'm')] = p; } })(dir);
// pieces of longer recordings: file, from, seconds
const PART = { f1: ['female', 0.45, 0.66], f2: ['female', 2.1, 0.6], f3: ['female', 3.72, 0.4], f4: ['female', 4.98, 1.12], f5: ['female', 7.36, 0.73], f6: ['female', 9.41, 0.9], f7: ['female', 11.72, 0.86], snarl1: ['s4', 0.07, 1.2], snarl2: ['s4', 3.41, 0.8], snarl3: ['s4', 10.6, 1.25], snarl4: ['s4', 12.65, 1.3], snarl5: ['s5', 2.03, 1.5], snarl6: ['s5', 6.31, 1.8], snarl7: ['s3', 9.5, 1.6], snarl8: ['s3', 12.13, 2.4], snarl9: ['s1', 4.96, 2.5] };
const names = [...new Set(Object.values(WHO).flatMap((w) => Object.values(w[1]).flatMap((l) => l.split(' '))))].sort(), out = [new Int16Array(SR * 0.12)], at = {}; let pos = 0.12;
for (const n of names) {
  const [f, from, len] = PART[n] || [n, 0, 3]; if (!files[f]) throw new Error('missing ' + n);
  const b = execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-protocol_whitelist', 'file,pipe', '-ss', String(from), '-t', String(len), '-i', files[f], '-ac', '1', '-ar', String(SR), '-af', 'highpass=f=45', '-f', 'f32le', '-'], { maxBuffer: 1e8 }), d = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  let top = 0; for (const v of d) top = Math.max(top, Math.abs(v)); let a = 0, z = d.length; while (a < z && Math.abs(d[a]) < top * 0.03) a++; while (z > a && Math.abs(d[z - 1]) < top * 0.02) z--;
  const x = d.slice(Math.max(0, a - 100), z), w = SR / 10; let loud = 0; for (let i = 0; i < x.length; i += w / 4) { let s = 0; for (let q = i; q < Math.min(x.length, i + w); q++) s += x[q] ** 2; loud = Math.max(loud, Math.sqrt(s / w)); }
  const k = 0.16 / loud, fade = SR * 0.03, y = new Int16Array(x.length + SR * 0.12); for (let i = 0; i < x.length; i++) y[i] = Math.round(Math.tanh(x[i] * k * Math.min(1, i / 90, (x.length - i) / fade) * 1.05) * 32000);
  at[n] = [+pos.toFixed(3), +(x.length / SR).toFixed(3)]; out.push(y); pos += y.length / SR;
}
const raw = Buffer.concat(out.map((q) => Buffer.from(q.buffer, q.byteOffset, q.byteLength))), root = path.join(import.meta.dirname, '..'), tmp = path.join(root, 'sounds', 'voices.raw'); writeFileSync(tmp, raw);
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 's16le', '-ar', String(SR), '-ac', '1', '-i', tmp, '-map_metadata', '-1', '-b:a', '64k', path.join(root, 'sounds', 'voices.mp3')]); rmSync(tmp);
writeFileSync(path.join(root, 'src', 'cuts.js'), '// Where each recorded voice begins in sounds/voices.mp3 and how long it is. Written by tools/takes.mjs.\nexport const CUTS = ' + JSON.stringify(at) + ';\n'); console.log(names.length, 'takes,', pos.toFixed(1), 'seconds');
