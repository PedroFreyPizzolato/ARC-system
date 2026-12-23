const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

// Testa as funções que estão no painel, sem cópia que possa divergir.
const html = fs.readFileSync(path.join(__dirname, '../../ARC_GM_Screen_V2.html'), 'utf8').replace(/\r\n/g, '\n');
const pega = re => html.match(re)[0];
const src = [
  pega(/^ {4}let S = .*$/m),
  pega(/^ {4}function findP\(.*$/m),
  pega(/^ {4}function removePlayer\(.*$/m),
  pega(/^ {4}function cleanPlayer\([\s\S]*?^ {4}}$/m),
  pega(/^ {4}function gmMergePlayersToState\([\s\S]*?^ {4}}$/m),
].join('\n');

// `salvo` é o conteúdo do localStorage: abrir de novo com ele equivale a recarregar a página.
const abrir = salvo => new Function('salvo', `
  const UI = {}, arcConfirm = async () => true, renderApp = () => {}, autosave = () => {};
  ${src}
  if (salvo) S = { ...S, ...JSON.parse(salvo) };
  return { sync: gmMergePlayersToState, remover: removePlayer, nomes: () => S.players.map(p => p.name),
    id: n => S.players.find(p => p.name === n).id, salvar: () => JSON.stringify(S) };
`)(salvo);

const banco = () => ({ a: { _playerName: 'antigo', _lastSync: 100 }, b: { _playerName: 'ativo', _lastSync: 200 } });

test('jogador excluído não volta na sincronização nem depois de recarregar', async () => {
  const gm = abrir();
  gm.sync(banco());
  gm.remover(gm.id('antigo'));
  await new Promise(setImmediate);
  gm.sync(banco());
  assert.deepEqual(gm.nomes(), ['ativo']);
  const recarregado = abrir(gm.salvar());
  recarregado.sync(banco());
  assert.deepEqual(recarregado.nomes(), ['ativo']);
});

test('excluído por engano reaparece quando a ficha dele envia dados novos', async () => {
  const gm = abrir();
  gm.sync(banco());
  gm.remover(gm.id('ativo'));
  await new Promise(setImmediate);
  gm.sync({ ...banco(), b: { _playerName: 'ativo', _lastSync: 201 } });
  assert.deepEqual(gm.nomes(), ['antigo', 'ativo']);
});
