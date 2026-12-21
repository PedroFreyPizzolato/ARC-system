// Roda no `firebase deploy`: publica só a ficha do jogador, nunca o painel do mestre ou o catálogo.
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '../..');
fs.rmSync(path.join(root, 'public'), { recursive: true, force: true });
fs.mkdirSync(path.join(root, 'public'));
fs.copyFileSync(path.join(root, 'ARC_System_V3.html'), path.join(root, 'public/index.html'));
