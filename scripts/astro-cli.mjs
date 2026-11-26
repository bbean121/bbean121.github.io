import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
const args = process.argv.slice(2);
const manifest = JSON.parse(readFileSync(new URL('../node_modules/astro/package.json', import.meta.url), 'utf8'));
const binary = typeof manifest.bin === 'string' ? manifest.bin : manifest.bin.astro;
const result = spawnSync(process.execPath, [fileURLToPath(new URL(`../node_modules/astro/${binary}`, import.meta.url)), ...args], {
  stdio: 'inherit', env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
});
if (result.error) { console.error(result.error.message); process.exitCode = 1; }
else process.exitCode = result.status ?? 1;
