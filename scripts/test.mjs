import { build } from 'esbuild';
import { readdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const testsDir = path.resolve('tests');
const files = (await readdir(testsDir)).filter((name) => name.endsWith('.test.ts')).sort();

if (!files.length) {
  console.error('No tests found in tests/*.test.ts');
  process.exit(1);
}

const outDir = await mkdtemp(path.join(tmpdir(), 'ns-keramika-tests-'));
const outputs = [];

try {
  for (const file of files) {
    const outfile = path.join(outDir, file.replace(/\.ts$/, '.mjs'));
    await build({
      entryPoints: [path.join(testsDir, file)],
      outfile,
      bundle: true,
      format: 'esm',
      platform: 'node',
      target: 'node22',
      logLevel: 'warning',
    });
    outputs.push(outfile);
  }

  const result = spawnSync(process.execPath, ['--test', ...outputs], { stdio: 'inherit' });
  process.exitCode = result.status ?? 1;
} finally {
  await rm(outDir, { recursive: true, force: true });
}
