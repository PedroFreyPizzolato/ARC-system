// Roda no `firebase deploy`: publica só a ficha do jogador (app React + a V3 congelada em /v3.html),
// nunca o painel do mestre ou o catálogo.
const fs = require('node:fs');
const path = require('node:path');
const { execSync } = require('node:child_process');
const root = path.join(__dirname, '../..');
fs.rmSync(path.join(root, 'public'), { recursive: true, force: true });
execSync('npm --prefix app run build', { cwd: root, stdio: 'inherit' });
fs.copyFileSync(path.join(root, 'ARC_System_V3.html'), path.join(root, 'public/v3.html'));
