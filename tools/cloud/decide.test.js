const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

// Testa a função que está na ficha, sem cópia que possa divergir.
const html = fs.readFileSync(path.join(__dirname, '../../ARC_System_V3.html'), 'utf8');
const src = html.match(/\/\/ \[cloudDecide:início\].*\r?\n([\s\S]*?)\/\/ \[cloudDecide:fim\]/)[1];
const cloudDecide = new Function(src + 'return cloudDecide;')();

const meta = (rev, dirty, uid = 'eu') => ({ uid, rev, dirty });

test('primeiro login: envia a ficha local, ou não faz nada se não houver ficha', () => {
  assert.equal(cloudDecide('eu', null, true, 0), 'push');
  assert.equal(cloudDecide('eu', meta(0, true, null), true, 0), 'push');
  assert.equal(cloudDecide('eu', null, false, 0), 'none');
});
test('aparelho novo sem ficha: carrega da nuvem', () => assert.equal(cloudDecide('eu', null, false, 3), 'load'));
test('ficha local nunca sincronizada + ficha na nuvem: pergunta', () => {
  assert.equal(cloudDecide('eu', null, true, 3), 'ask');
  assert.equal(cloudDecide('eu', meta(0, true, null), true, 3), 'ask');
});
test('mesma versão: envia só se houver mudança', () => {
  assert.equal(cloudDecide('eu', meta(3, false), true, 3), 'none');
  assert.equal(cloudDecide('eu', meta(3, true), true, 3), 'push');
});
test('outro aparelho salvou: carrega se não houver mudança local, senão pergunta', () => {
  assert.equal(cloudDecide('eu', meta(3, false), true, 4), 'load');
  assert.equal(cloudDecide('eu', meta(3, true), true, 4), 'ask');
});
test('ficha local de outra conta nunca é enviada sem perguntar', () => {
  assert.equal(cloudDecide('eu', meta(9, false, 'outro'), true, 0), 'askNew');
  assert.equal(cloudDecide('eu', meta(9, true, 'outro'), true, 0), 'askNew');
  assert.equal(cloudDecide('eu', meta(9, false, 'outro'), true, 4), 'load');
  assert.equal(cloudDecide('eu', meta(9, true, 'outro'), true, 4), 'ask');
});
