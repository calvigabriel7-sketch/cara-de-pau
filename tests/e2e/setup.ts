import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const vite = join(process.cwd(), 'node_modules', 'vite', 'bin', 'vite.js');
const build = (env: Record<string, string>) => execFileSync(process.execPath, [vite, 'build', '--logLevel', 'error'], { env: { ...process.env, ...env }, stdio: 'inherit' });

/** Build atual e um "anterior", que serve de ponto de partida para o teste de atualização. */
export default function setup() {
  // Para repetir um teste sem refazer um build que não mudou.
  if (process.env.SEM_BUILD && existsSync('dist/index.html') && existsSync('dist-anterior/index.html')) return;
  if (!process.env.CI || !existsSync('dist/index.html')) build({ OUT_DIR: 'dist' });
  build({ OUT_DIR: 'dist-anterior', APP_VERSION: '0.9.0' });
}
