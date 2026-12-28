const { lerDbRapido: _lerCache, salvarDbRapido: _salvarCache } = require("./cache_db");
const fs = require('fs');
const config = require('../config');
const { fmtNum, parseValorAposta, ehDonoOuBot } = require('./parser_apostas');
const { CATALOGO_HABS, syncStatusCombate, barraVisual, lerDb, salvarDb } = require('./habilidades_anime');

const BOSS_POOL = [
  { nome: '👹 Sukuna, Rei das Maldições', hpMax: 18000, recompensa: 120000, xp: 600 },
  { nome: '🧛‍♂️ Drácula, Senhor de Valáquia', hpMax: 15000, recompensa: 95000, xp: 500 },
  { nome: '🐜 Meruem, Rei das Formigas Quimera', hpMax: 22000, recompensa: 150000, xp: 750 },
  { nome: '🐉 Antares, Monarca da Destruição', hpMax: 30000, recompensa: 220000, xp: 1000 },
  { nome: '👁️ Madara Uchiha (Rikudou)', hpMax: 28000, recompensa: 200000, xp: 950 },
  { nome: '🦋 Sosuke Aizen (Hogyoku)', hpMax: 26000, recompensa: 185000, xp: 900 },
  { nome: '🩸 Muzan Kibutsuji, Rei Demônio', hpMax: 20000, recompensa: 135000, xp: 680 },
  { nome: '🐲 Kaido das Cem Feras', hpMax: 32000, recompensa: 240000, xp: 1100 },
  { nome: '♾️ Satoru Gojo (Vazio Roxo)', hpMax: 25000, recompensa: 175000, xp: 850 },
  { nome: '🌑 Shadow (I Am Atomic)', hpMax: 35000, recompensa: 280000, xp: 1250 },
  { nome: '💀 Ainz Ooal Gown, Rei Feiticeiro', hpMax: 29000, recompensa: 210000, xp: 980 },
  { nome: '🔥 Zeref Dragneel, Mago Negro', hpMax: 23000, recompensa: 160000, xp: 780 },
  { nome: '⚡ Gilgamesh, Rei dos Heróis', hpMax: 27000, recompensa: 195000, xp: 920 },
  { nome: '🗡️ Alucard (Restrição Zero)', hpMax: 34000, recompensa: 260000, xp: 1200 },
  { nome: '👑 Rei Demônio Primordial', hpMax: 40000, recompensa: 350000, xp: 1500 }
];

const BOSS_ATIVOS = new Map();
const PEDIDOS_CASAMENTO = new Map();

async function comandoBossCasamento({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo || '*';

  // ==========================================================
  // 1. BOSS MUNDIAL (*boss | *boss invocar | *atacarboss [COD])
  // ==========================================================
  if (comando === 'boss' || comando === 'atacarboss') {
    const db = lerDb();
    if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
    const user = db[remetente];
    syncStatusCombate(user);

    const sub = String(args[0] || '').toLowerCase();
    if (comando === 'boss' && sub === 'invocar') {
      if (!ehDonoOuBot(msg, remetente)) return responder('🔱 Apenas o Dono pode invocar um Boss!');
      const base = BOSS_POOL[Math.floor(Math.random() * BOSS_POOL.length)];
      BOSS_ATIVOS.set(from, {
        nome: base.nome,
        hp: base.hpMax,
        hpMax: base.hpMax,
        recompensa: base.recompensa,
        danos: {},
        expira: Date.now() + 15 * 60000
      });
      return responder(
        '🚨 *INVASÃO DE BOSS NO GRUPO!!*\n\n' +
        '👹 *Boss:* *' + base.nome + '*\n' +
        '❤️ *HP:* *' + fmtNum(base.hpMax) + ' / ' + fmtNum(base.hpMax) + '*\n' +
        barraVisual(base.hpMax, base.hpMax, '🟥', '⬛') + '\n' +
        '💰 *Recompensa Total:* *' + fmtNum(base.recompensa) + ' 🩸*\n\n' +
        '👉 Ataquem juntos com *' + p + 'atacarboss [CÓDIGO]* (ex: *' + p + 'atacarboss J14*)!'
      );
    }

    const b = BOSS_ATIVOS.get(from);
    if (comando === 'boss') {
      if (!b || Date.now() > b.expira) {
        BOSS_ATIVOS.delete(from);
        return responder('👹 Nenhum Boss ativo no momento. (O Dono pode invocar com *' + p + 'boss invocar*)');
      }
      const mins = Math.ceil((b.expira - Date.now()) / 60000);
      return responder(
        '👹 *BOSS ATIVO: ' + b.nome + '*\n' +
        '❤️ *HP:* ' + fmtNum(b.hp) + ' / ' + fmtNum(b.hpMax) + '\n' +
        barraVisual(b.hp, b.hpMax, '🟥', '⬛') + '\n' +
        '⏱️ *Tempo restante:* ' + mins + ' min\n' +
        '👉 Ataque com *' + p + 'atacarboss [CÓDIGO]*!'
      );
    }

    if (!b || Date.now() > b.expira) return responder('ℹ️ Nenhum Boss ativo para atacar neste grupo.');
    const cod = String(args[0] || '').toUpperCase().trim();
    const hab = CATALOGO_HABS[cod];
    if (!hab || hab.tipo !== 'ataque' || !user.habilidades.includes(cod)) {
      return responder('❌ Use uma técnica de ataque sua! Ex: *' + p + 'atacarboss N1* (veja seus códigos em *' + p + 'vida*).');
    }
    if (user.mana < hab.mana) return responder('⚡ Mana insuficiente (*' + user.mana + '/100*).');

    user.mana -= hab.mana;
    const danoReal = Math.min(b.hp, hab.dano);
    b.hp -= danoReal;
    b.danos[remetente] = (b.danos[remetente] || 0) + danoReal;

    if (b.hp <= 0) {
      BOSS_ATIVOS.delete(from);
      const ranking = Object.entries(b.danos).sort((a, c) => c[1] - a[1]);
      const bonusLastHit = Math.floor(b.recompensa * 0.30);
      user.sangue = (user.sangue || 0) + bonusLastHit;

      let podiumTxt = '';
      const cotas = [0.40, 0.20, 0.10];
      ranking.slice(0, 3).forEach(([jid, dmg], idx) => {
        const premio = Math.floor(b.recompensa * cotas[idx]);
        if (db[jid]) db[jid].sangue = (db[jid].sangue || 0) + premio;
        podiumTxt += '*' + (idx + 1) + 'º* @' + jid.split('@')[0] + ' (' + fmtNum(dmg) + ' dano) ➔ *+' + fmtNum(premio) + ' 🩸*\n';
      });
      salvarDb(db);

      return sock.sendMessage(from, {
        text:
          '🏆 *BOSS DERROTADO!!* 🎉\n\n' +
          '👹 *' + b.nome + '* caiu com o golpe final (*' + hab.nome + '*) de @' + remetente.split('@')[0] + ' (*+' + fmtNum(bonusLastHit) + ' 🩸* Last Hit)!\n\n' +
          '📊 *MAIORES CAUSADORES DE DANO:*\n' + podiumTxt,
        mentions: [remetente, ...ranking.slice(0, 3).map(r => r[0])]
      }, { quoted: msg });
    }

    salvarDb(db);
    return responder(
      '⚔️ *GOLPE NO BOSS!* (*' + hab.nome + '*)\n' +
      '💥 *Dano:* *-' + fmtNum(danoReal) + ' HP* | ⚡ *Mana:* ' + user.mana + '/100\n' +
      '❤️ *HP do Boss:* ' + fmtNum(b.hp) + ' / ' + fmtNum(b.hpMax) + '\n' +
      barraVisual(b.hp, b.hpMax, '🟥', '⬛')
    );
  }

  // ==========================================================
  // 2. CASAMENTO VAMPÍRICO (*casar @u | *aceitarcasamento | *casal | *divorcio)
  // ==========================================================
  if (['casar', 'aceitarcasamento', 'casal', 'divorcio'].includes(comando)) {
    const db = lerDb();
    if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
    const user = db[remetente];

    if (comando === 'casal') {
      if (!user.conjuge) return responder('💔 Você está solteiro(a)! Peça alguém em casamento com *' + p + 'casar @usuario*.');
      const dias = Math.max(1, Math.floor((Date.now() - (user.casadoEm || Date.now())) / 86400000));
      return sock.sendMessage(from, {
        text: '💍 *ALIANÇA ETERNA*\n\n❤️ @' + remetente.split('@')[0] + ' 💞 @' + user.conjuge.split('@')[0] + '\n⏳ *Juntos há:* ' + dias + ' dia(s)\n🩸 *Bônus ativo:* +15% nas caçadas!',
        mentions: [remetente, user.conjuge]
      }, { quoted: msg });
    }

    if (comando === 'divorcio') {
      if (!user.conjuge) return responder('ℹ️ Você não está casado(a).');
      const ex = user.conjuge;
      delete user.conjuge;
      delete user.casadoEm;
      if (db[ex]) { delete db[ex].conjuge; delete db[ex].casadoEm; }
      salvarDb(db);
      return sock.sendMessage(from, { text: '💔 @' + remetente.split('@')[0] + ' e @' + ex.split('@')[0] + ' assinaram o divórcio.', mentions: [remetente, ex] }, { quoted: msg });
    }

    if (comando === 'casar') {
      if (user.conjuge) return responder('💍 Você já é casado(a)! Use *' + p + 'casal* para ver sua aliança.');
      const alvo = msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || msg?.message?.extendedTextMessage?.contextInfo?.participant;
      if (!alvo || alvo === remetente) return responder('💍 Marque quem você quer pedir em casamento! Ex: *' + p + 'casar @usuario*');
      if (db[alvo]?.conjuge) return responder('⚠️ Essa pessoa já é casada!');
      PEDIDOS_CASAMENTO.set(alvo, { de: remetente, expira: Date.now() + 180000 });
      return sock.sendMessage(from, {
        text: '💍 *PEDIDO DE CASAMENTO!*\n@' + remetente.split('@')[0] + ' pediu a mão de @' + alvo.split('@')[0] + ' em matrimônio!\n👉 Para aceitar, responda: *' + p + 'aceitarcasamento*',
        mentions: [remetente, alvo]
      }, { quoted: msg });
    }

    if (comando === 'aceitarcasamento') {
      const ped = PEDIDOS_CASAMENTO.get(remetente);
      if (!ped || Date.now() > ped.expira) return responder('ℹ️ Nenhum pedido de casamento pendente.');
      PEDIDOS_CASAMENTO.delete(remetente);
      if (!db[ped.de]) db[ped.de] = { nome: 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
      user.conjuge = ped.de;
      user.casadoEm = Date.now();
      db[ped.de].conjuge = remetente;
      db[ped.de].casadoEm = Date.now();
      salvarDb(db);
      return sock.sendMessage(from, {
        text: '💒🎉 *RECÉM-CASADOS!!*\n@' + ped.de.split('@')[0] + ' & @' + remetente.split('@')[0] + ' agora são casados!\n🩸 *Bônus ativado:* +15% nas caçadas para ambos!',
        mentions: [ped.de, remetente]
      }, { quoted: msg });
    }
  }

  return false;
}

module.exports = { comandoBossCasamento };
