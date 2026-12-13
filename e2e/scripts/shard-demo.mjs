// Simulates what CI does, on one machine: run N shards, one blob each, then merge into one HTML report.
// Usage: node scripts/shard-demo.mjs 3      (works in PowerShell, bash, zsh)
import { execSync } from 'node:child_process';
import { rmSync } from 'node:fs';

const total = Number(process.argv[2] ?? 3);
rmSync('all-blob-reports', { recursive: true, force: true });

for (let i = 1; i <= total; i++) {
  console.log(`\n=== shard ${i}/${total} ===`);
  try {
    execSync(`npx playwright test --shard=${i}/${total} --reporter=blob,list`, {
      stdio: 'inherit',
      // PLAYWRIGHT_BLOB_OUTPUT_FILE writes one named file and does NOT wipe the folder
      // (the default blob-report/ dir is cleaned on every run, so shards would overwrite each other)
      env: { ...process.env, PLAYWRIGHT_BLOB_OUTPUT_FILE: `all-blob-reports/report-${i}.zip` },
    });
  } catch { console.log(`shard ${i} had failures (continuing, like fail-fast: false)`); }
}

console.log('\n=== merge ===');
execSync('npx playwright merge-reports --reporter html,list ./all-blob-reports', { stdio: 'inherit' });
console.log('\nOpen it with: npx playwright show-report');
