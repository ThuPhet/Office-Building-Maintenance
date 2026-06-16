import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '../../../../..');

export function resetDemoDatabase() {
  execFileSync('corepack', ['pnpm', '--filter', 'backend', 'prisma:reset'], {
    cwd: projectRoot,
    stdio: 'inherit'
  });
  execFileSync('corepack', ['pnpm', '--filter', 'backend', 'prisma:seed'], {
    cwd: projectRoot,
    stdio: 'inherit'
  });
}
