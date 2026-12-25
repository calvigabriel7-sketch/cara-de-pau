// Prepara uma versão: npm run release -- patch | minor | major | 1.2.3
// Confere as novidades, muda o número, roda todos os testes e cria o commit com a etiqueta.
// Não envia nada: o último passo (git push) é seu.
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const run = (cmd) => execSync(cmd, { stdio: 'inherit' });
const out = (cmd) => execSync(cmd, { encoding: 'utf8' }).trim();
const stop = (msg) => {
  console.error(`\n${msg}\n`);
  process.exit(1);
};

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const kind = process.argv[2];
const [major, minor, patch] = pkg.version.split('.').map(Number);
const next = { patch: `${major}.${minor}.${patch + 1}`, minor: `${major}.${minor + 1}.0`, major: `${major + 1}.0.0` }[kind] ?? kind;
if (!/^\d+\.\d+\.\d+$/.test(next ?? '')) stop('Uso: npm run release -- patch | minor | major | 1.2.3');
if (out('git tag --list').split('\n').includes(`v${next}`)) stop(`A versão ${next} já existe.`);

const today = new Date().toLocaleDateString('sv-SE');
if (!new RegExp(`^## \\[${next.replaceAll('.', '\\.')}\\] - \\d{4}-\\d{2}-\\d{2}\\r?\\n+- `, 'm').test(readFileSync('CHANGELOG.md', 'utf8')))
  stop(`Falta escrever as novidades. Acrescente no topo da lista do CHANGELOG.md:\n\n## [${next}] - ${today}\n\n- O que mudou, em palavras de quem joga.`);

const before = { pkg: readFileSync('package.json'), lock: readFileSync('package-lock.json') };
if (next !== pkg.version) run(`npm version ${next} --no-git-tag-version`);
try {
  run('npm run check');
} catch {
  writeFileSync('package.json', before.pkg);
  writeFileSync('package-lock.json', before.lock);
  stop('Algum teste falhou. O número da versão voltou ao que era; nada foi salvo no Git.');
}
run('git add -A');
run(`git commit -m "Versão ${next}"`);
run(`git tag -a v${next} -m "Versão ${next}"`);
console.log(`\nVersão ${next} pronta. Para publicar:\n\n  git push --follow-tags origin main\n`);
