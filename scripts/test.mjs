// Vitest loads itself twice on Windows when the shell's path says "c:" instead of "C:".
// Starting it from the path's true spelling avoids that.
import { spawnSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

let root = realpathSync.native(join(dirname(fileURLToPath(import.meta.url)), '..'));
root = root.replace(/^[a-z]:/, (drive) => drive.toUpperCase());
const vitest = join(root, 'node_modules', 'vitest', 'vitest.mjs');
const run = spawnSync(process.execPath, [vitest, 'run', ...process.argv.slice(2)], { cwd: root, stdio: 'inherit' });
process.exit(run.status ?? 1);
