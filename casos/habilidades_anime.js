const fs = require('fs');
const { ANIMES_P1 } = require('./animes_p1');
const { ANIMES_P2 } = require('./animes_p2');
const { ANIMES_P3 } = require('./animes_p3');
const { GOLPES_EXTRAS } = require('./animes_extras_golpes');
const caminhoDb = './dados/usuarios.json';

function lerDb() { return fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {}; }
function salvarDb(db) { fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2)); }

const ANIMES_CATALOGO = { ...ANIMES_P1, ...ANIMES_P2, ...ANIMES_P3 };
for (const [id, extraHabs] of Object.entries(GOLPES_EXTRAS)) {
  if (ANIMES_CATALOGO[id]) {
    ANIMES_CATALOGO[id].habs = { ...ANIMES_CATALOGO[id].habs, ...extraHabs };
  }
}

const { JJK_HABS } = require('./jjk_full');
const { NARUTO_HABS, DBZ_HABS } = require('./naruto_dbz_full');
if (ANIMES_CATALOGO['1']) ANIMES_CATALOGO['1'].habs = NARUTO_HABS;
if (ANIMES_CATALOGO['2']) ANIMES_CATALOGO['2'].habs = DBZ_HABS;
if (ANIMES_CATALOGO['3']) ANIMES_CATALOGO['3'].habs = JJK_HABS;

const { KIMETSU_HABS } = require('./kimetsu_full');
const { ONEPIECE_HABS } = require('./onepiece_full');
const { BLEACH_HABS, SHADOW_HABS } = require('./bleach_shadow_full');
if (ANIMES_CATALOGO['4']) ANIMES_CATALOGO['4'].habs = KIMETSU_HABS;
if (ANIMES_CATALOGO['5']) ANIMES_CATALOGO['5'].habs = ONEPIECE_HABS;
if (ANIMES_CATALOGO['6']) ANIMES_CATALOGO['6'].habs = BLEACH_HABS;
if (ANIMES_CATALOGO['7']) ANIMES_CATALOGO['7'].habs = SHADOW_HABS;

const { CDZ_HABS } = require('./cdz_full');
const { HXH_HABS, JOJO_HABS } = require('./hxh_jojo_full');
const { CSM_HABS, SOLO_HABS } = require('./csm_solo_full');
if (ANIMES_CATALOGO['8']) ANIMES_CATALOGO['8'].habs = CDZ_HABS;
if (ANIMES_CATALOGO['9']) ANIMES_CATALOGO['9'].habs = HXH_HABS;
if (ANIMES_CATALOGO['10']) ANIMES_CATALOGO['10'].habs = JOJO_HABS;
if (ANIMES_CATALOGO['11']) ANIMES_CATALOGO['11'].habs = CSM_HABS;
if (ANIMES_CATALOGO['12']) ANIMES_CATALOGO['12'].habs = SOLO_HABS;

const CATALOGO_HABS = {};
for (const bloco of Object.values(ANIMES_CATALOGO)) {
  for (const [cod, info] of Object.entries(bloco.habs)) {
    CATALOGO_HABS[cod] = info;
  }
}

function syncStatusCombate(user) {
  const agora = Date.now();
  if (typeof user.hp !== 'number') user.hp = 1000;
  if (typeof user.mana !== 'number') user.mana = 100;
  if (!Array.isArray(user.habilidades)) user.habilidades = [];
  if (!user.ultimoRegen) user.ultimoRegen = agora;

  if (user.nocauteAte && agora >= user.nocauteAte) {
    user.nocauteAte = 0;
    user.hp = Math.max(user.hp, 500);
  }
  const ciclos = Math.floor((agora - user.ultimoRegen) / 180000);
  if (ciclos > 0 && !user.nocauteAte) {
    user.hp = Math.min(1000, user.hp + ciclos * 40);
    user.mana = Math.min(100, user.mana + ciclos * 20);
    user.ultimoRegen = agora;
  }
}

function barraVisual(atual, max, cheio, vazio) {
  const blocos = 10;
  const preenchidos = Math.max(0, Math.min(blocos, Math.round((atual / max) * blocos)));
  return cheio.repeat(preenchidos) + vazio.repeat(blocos - preenchidos);
}

module.exports = { ANIMES_CATALOGO, CATALOGO_HABS, syncStatusCombate, barraVisual, lerDb, salvarDb };
