// Ejecutar con node --test combate.test.cjs.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {runInNewContext} = require('node:vm');
const {join} = require('node:path');

test('raíces potencia el próximo impacto una sola vez y el escudo lo absorbe primero', () => {
  const element = {};
  const context = {document:{querySelector:()=>element}};
  const source = readFileSync(join(__dirname,'juego.js'),'utf8');
  const {newSide,book,apply} = runInNewContext(source+'\n;({newSide,book,apply})',context);
  const side = newSide(['druida','mago']);
  const foe = newSide(['guerrero']);
  const target = foe.units[0];
  const roots = book.find(c=>c.name==='Raíces');
  const bolt = book.find(c=>c.name==='Dardo mágico');
  side.hand = [roots,bolt,bolt];
  side.mana = 3;
  target.shield = 5;
  apply(side,foe,roots,target);
  assert.equal(target.hp,35);
  assert.equal(target.shield,2);
  assert.equal(target.root,true);
  apply(side,foe,bolt,target);
  assert.equal(target.hp,27);
  assert.equal(target.root,false);
  apply(side,foe,bolt,target);
  assert.equal(target.hp,21);
  assert.equal(side.mana,0);
});
