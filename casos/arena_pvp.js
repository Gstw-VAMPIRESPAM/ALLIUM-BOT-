const { lerDbRapido: _lerCache, salvarDbRapido: _salvarCache } = require("./cache_db");
const { enviarFigDoGolpe } = require('./golpes_visuais');
const crypto = require('crypto');
const config = require('../config');
const { fmtNum, parseValorAposta } = require('./parser_apostas');
const { CATALOGO_HABS, syncStatusCombate, barraVisual, lerDb, salvarDb } = require('./habilidades_anime');

const ARENAS_ATIVAS = new Map();

async function comandoArenaPvp({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo || '*';
  if (!['duelopvp', 'aceitarpvp', 'golpe', 'rankpvp'].includes(comando)) return false;

  const db = lerDb();
  if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
  const user = db[remetente];

  if (comando === 'rankpvp') {
    const top = Object.entries(db)
      .filter(([, u]) => (u.vitoriasPvp || 0) > 0)
      .sort((a, b) => (b[1].vitoriasPvp || 0) - (a[1].vitoriasPvp || 0))
      .slice(0, 8);
    if (!top.length) return responder('🏆 Nenhuma luta registrada na Arena ainda! Desafie alguém com *' + p + 'duelopvp @usuario [aposta]*.');
    let txt = '⚔️ *RANKING DA ARENA PVP*\n\n';
    top.forEach(([jid, u], i) => {
      txt += '*' + (i + 1) + 'º* @' + jid.split('@')[0] + ' — *' + (u.vitoriasPvp || 0) + ' vitória(s)*\n';
    });
    return sock.sendMessage(from, { text: txt, mentions: top.map(t => t[0]) }, { quoted: msg });
  }

  if (comando === 'duelopvp') {
    const alvo = msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || msg?.message?.extendedTextMessage?.contextInfo?.participant;
    if (!alvo || alvo === remetente) return responder('⚔️ Marque um oponente! Ex: *' + p + 'duelopvp @usuario 10000*');
    const valStr = args.find(a => !a.startsWith('@'));
    const aposta = parseValorAposta(valStr, user.sangue || 0);
    if (!aposta || aposta < 100 || (user.sangue || 0) < aposta) return responder('🩸 Digite uma aposta válida (mínimo 100 🩸)!');
    if ((db[alvo]?.sangue || 0) < aposta) return responder('⚠️ O oponente não tem *' + fmtNum(aposta) + ' 🩸*!');

    ARENAS_ATIVAS.set(from, {
      p1: remetente,
      p2: alvo,
      aposta,
      aceito: false,
      turno: remetente,
      hp: { [remetente]: 1000, [alvo]: 1000 },
      mana: { [remetente]: 100, [alvo]: 100 }
    });

    return sock.sendMessage(from, {
      text:
        '⚔️ *DESAFIO NA ARENA PVP!* (Valendo *' + fmtNum(aposta) + ' 🩸*)\n' +
        '@' + remetente.split('@')[0] + ' 🆚 @' + alvo.split('@')[0] + '\n\n' +
        '👉 @' + alvo.split('@')[0] + ', aceite com *' + p + 'aceitarpvp*!',
      mentions: [remetente, alvo]
    }, { quoted: msg });
  }

  const a = ARENAS_ATIVAS.get(from);
  if (comando === 'aceitarpvp') {
    if (!a || a.aceito || a.p2 !== remetente) return responder('ℹ️ Nenhum desafio de Arena pendente para você.');
    if ((db[a.p1]?.sangue || 0) < a.aposta || (user.sangue || 0) < a.aposta) {
      ARENAS_ATIVAS.delete(from);
      return responder('❌ Um dos lutadores não tem mais o saldo da aposta!');
    }
    db[a.p1].sangue -= a.aposta;
    user.sangue -= a.aposta;
    salvarDb(db);
    a.aceito = true;

    return sock.sendMessage(from, {
      text:
        '🔥 *ARENA INICIADA!* (Prêmio: *' + fmtNum(a.aposta * 2) + ' 🩸*)\n' +
        '❤️ *HP:* 1.000 cada | ⚡ *Mana:* 100 cada\n\n' +
        '👉 Turno de @' + a.turno.split('@')[0] + '! Use *' + p + 'golpe [CÓDIGO]* (ex: *' + p + 'golpe N1*)!',
      mentions: [a.turno]
    }, { quoted: msg });
  }

  if (comando === 'golpe') {
    if (!a || !a.aceito) return responder('ℹ️ Nenhuma luta em andamento na Arena.');
    if (a.turno !== remetente) return responder('⏳ Não é o seu turno! Aguarde @' + a.turno.split('@')[0] + '.');
    const cod = String(args[0] || '').toUpperCase().trim();
    const hab = CATALOGO_HABS[cod];
    if (!hab || !Array.isArray(user.habilidades) || !user.habilidades.includes(cod)) {
      return responder('❌ Use uma técnica que você possui! Veja seus códigos em *' + p + 'vida*.');
    }
    if (a.mana[remetente] < hab.mana) {
      // Recarrega +35 Mana se passar o turno sem mana
      a.mana[remetente] = Math.min(100, a.mana[remetente] + 35);
      a.turno = remetente === a.p1 ? a.p2 : a.p1;
      return sock.sendMessage(from, {
        text: '⚡ @' + remetente.split('@')[0] + ' concentrou aura (+35 Mana)!\n👉 Turno de @' + a.turno.split('@')[0] + '!',
        mentions: [remetente, a.turno]
      }, { quoted: msg });
    }

    a.mana[remetente] -= hab.mana;
    const rival = remetente === a.p1 ? a.p2 : a.p1;
    let acaoTxt = '';

    if (hab.tipo === 'cura') {
      a.hp[remetente] = Math.min(1000, a.hp[remetente] + hab.cura);
      acaoTxt = '✨ Curou *+' + hab.cura + ' HP* (HP: *' + a.hp[remetente] + '/1.000*)';
    } else {
      const d20 = crypto.randomInt(1, 21);
      const mult = d20 >= 19 ? 1.5 : d20 <= 2 ? 0.5 : 1;
      const danoReal = Math.floor(hab.dano * mult);
      const tagDado = d20 >= 19 ? ' 💥 *CRÍTICO (d20: ' + d20 + ')*' : d20 <= 2 ? ' 💨 *ESQUIVA (d20: ' + d20 + ')*' : ' _(d20: ' + d20 + ')_';
      a.hp[rival] = Math.max(0, a.hp[rival] - danoReal);
      acaoTxt = '💥 Causou *-' + danoReal + ' HP*' + tagDado + ' em @' + rival.split('@')[0] + ' (HP: *' + a.hp[rival] + '/1.000*)';
    }

    if (a.hp[rival] <= 0) {
      ARENAS_ATIVAS.delete(from);
      const premioTotal = a.aposta * 2;
      user.sangue = (user.sangue || 0) + premioTotal;
      user.vitoriasPvp = (user.vitoriasPvp || 0) + 1;
      salvarDb(db);
      return sock.sendMessage(from, {
        text:
          '🏆 *NOCAUTE NA ARENA PVP!!*\n\n' +
          '⚔️ @' + remetente.split('@')[0] + ' venceu usando *' + hab.nome + '*!\n' +
          '💰 *Prêmio:* *+' + fmtNum(premioTotal) + ' 🩸* (Vitórias PvP: *' + user.vitoriasPvp + '*)',
        mentions: [remetente, rival]
      }, { quoted: msg });
    }

    if (hab.efeito === "stun") { a.turno = remetente; acaoTxt += "\n⚡ *ATORDOADO!* Turno duplo para @" + remetente.split("@")[0] + "!"; } else { a.turno = rival; }
    a.mana[rival] = Math.min(100, a.mana[rival] + 15);
    return sock.sendMessage(from, {
      text:
        '⚔️ *' + hab.nome + '*\n' + acaoTxt + '\n\n' +
        '❤️ @' + a.p1.split('@')[0] + ': *' + a.hp[a.p1] + '* | ❤️ @' + a.p2.split('@')[0] + ': *' + a.hp[a.p2] + '*\n' +
        '👉 Turno de @' + rival.split('@')[0] + ' (*' + p + 'golpe [CÓDIGO]*)!',
      mentions: [remetente, rival, a.p1, a.p2]
    }, { quoted: msg });
  }

  return false;
}

module.exports = { comandoArenaPvp };
