// Roda no `firebase deploy`: publica só a ficha do jogador (app React + a V3 congelada em /v3.html),
// nunca o painel do mestre ou o catálogo.
const fs = require('node:fs');
const path = require('node:path');
const { execSync } = require('node:child_process');
const root = path.join(__dirname, '../..');
// Um build de emulador (VITE_EMULATORS=1) aponta o app para 127.0.0.1 e expõe window.__arc: nunca pode ir ao ar.
if (process.env.VITE_EMULATORS) {
  console.error('ERRO: a variável VITE_EMULATORS está definida; um build de emulador não pode ser publicado. Rode `unset VITE_EMULATORS` (ou remova-a do ambiente) e tente de novo.');
  process.exit(1);
}
// Clone novo não tem app/node_modules: instala antes de apagar public/, para uma falha aqui não deixar o site sem build.
if (!fs.existsSync(path.join(root, 'app/node_modules'))) {
  execSync('npm --prefix app ci', { cwd: root, stdio: 'inherit' });
}
fs.rmSync(path.join(root, 'public'), { recursive: true, force: true });
execSync('npm --prefix app run build', { cwd: root, stdio: 'inherit' });
fs.copyFileSync(path.join(root, 'ARC_System_V3.html'), path.join(root, 'public/v3.html'));
