const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const { fmtNum, BUFFS_GLOBAIS } = require('./parser_apostas');
const { calcularPoderPet } = require('./familiares_dados');
const { lerDbRapido, salvarDbRapido } = require('./cache_db');
const PATH_CLAS = './dados/clas.json';

const TIGRINHO_PEND = new Map();
const BUFFS_GRUPO_TIGRE = new Map();

function ativarBuffTigrinho(remetente, from, modo, sock) {
  const expira = Date.now() + 60000; // 60s (+80% jackpot)
  const db = lerDbRapido();
  if (modo === '1') {
    if (db[remetente]) { db[remetente].buffTigrinhoAte = expira; salvarDbRapido(db); }
    return '🐯✨ *CARTINHA PESSOAL ATIVADA!* Você ganhou *+80% de chance de Jackpot* por *60 segundos*!';
  }
  if (modo === '2') {
    BUFFS_GRUPO_TIGRE.set(from, expira);
    return '🐯🔥 *CARTINHA DO GRUPO ATIVADA!* Todos neste grupo ganharam *+80% de chance de Jackpot* por *60 segundos*!';
  }
  BUFFS_GLOBAIS.jackpot = { pct: 80, expira };
  sock.groupFetchAllParticipating().then(gs => {
    for (const gId of Object.keys(gs)) sock.sendMessage(gId, { text: '🐯👑 *ALERTA GLOBAL DO TIGRINHO!!* A Cartinha Dourada foi solta! *+80% de chance de Jackpot* em TODOS os grupos por *60 segundos*!' }).catch(() => {});
  }).catch(() => {});
  return '🐯👑 *CARTINHA GLOBAL ATIVADA!* Todos os grupos foram alertados (*+80% Jackpot por 60s*)!';
}

function tentarDispararCartinhaAuto(remetente, from, user) {
  const tigre = (user?.petsEquipados || []).find(x => x.id === 'tigrinho');
  if (!tigre) return '';
  const chance = Math.min(0.12, 0.03 * calcularPoderPet(tigre));
  if (Math.random() >= chance) return '';
  TIGRINHO_PEND.set(from + '_' + remetente, Date.now() + 60000);
  return '\n\n🐯🎴 *O TIGRINHO SOLTOU A CARTINHA DOURADA!!*\nEscolha onde ativar *+80% Jackpot (60s)*:\n*1* ➔ Só você | *2* ➔ Este grupo | *3* ➔ Global (Todos os grupos)';
}

async function comandoPetsHabilidades({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo || '*';
  const rawTxt = (msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '').trim().replace(/^[^0-9]+/, '');
  const chaveT = from + '_' + remetente;

  if (TIGRINHO_PEND.has(chaveT) && ['1', '2', '3'].includes(rawTxt)) {
    if (Date.now() > TIGRINHO_PEND.get(chaveT)) { TIGRINHO_PEND.delete(chaveT); return false; }
    TIGRINHO_PEND.delete(chaveT);
    return responder(ativarBuffTigrinho(remetente, from, rawTxt, sock));
  }

  const db = lerDbRapido();
  const user = db[remetente];
  if (!user) return false;

  if (comando === 'cartinha' || comando === 'tigrinho') {
    const tigre = (user.petsEquipados || []).find(x => x.id === 'tigrinho');
    if (!tigre) return responder('🐯 Você precisa equipar o *Tigrinho da Fortuna*!');
    if (Date.now() - (user.ultimaCartinha || 0) < 1800000) return responder(`⏳ Aguarde *${Math.ceil((1800000 - (Date.now() - user.ultimaCartinha)) / 60000)} min* para puxar a cartinha novamente!`);
    user.ultimaCartinha = Date.now(); salvarDbRapido(db);
    const chance = Math.min(0.25, 0.08 * calcularPoderPet(tigre));
    if (Math.random() < chance) {
      TIGRINHO_PEND.set(chaveT, Date.now() + 60000);
      return responder('🐯🎴 *CARTA DOURADA REVELADA!!*\nOnde deseja ativar *+80% de Jackpot por 60s*?\n*1* ➔ Só você\n*2* ➔ Este grupo\n*3* ➔ Global (Todos os grupos)');
    }
    return responder('🐯💨 O Tigrinho balançou o rabo, mas a Cartinha não saiu desta vez!');
  }

  if (comando === 'snatch') {
    const raposa = (user.petsEquipados || []).find(x => x.id === 'raposa');
    if (!raposa) return responder('🦊 Você precisa equipar a *Raposa da Ganância* (Lendário) para usar *Caçada da Raposa*!');
    if (Date.now() - (user.ultimoSnatch || 0) < 600000) return responder(`⏳ Cooldown do *snatch: *${Math.ceil((600000 - (Date.now() - user.ultimoSnatch)) / 60000)} min*!`);
    const poderRap = calcularPoderPet(raposa);
    const sub = String(args[0] || '').toLowerCase();

    if (sub === 'cla' || sub === 'clã') {
      const nomeC = args.slice(1).join(' ').trim().toLowerCase();
      const clas = fs.existsSync(PATH_CLAS) ? JSON.parse(fs.readFileSync(PATH_CLAS, 'utf8')) : {};
      const alvoCla = Object.values(clas).find(c => c.nome.toLowerCase().includes(nomeC));
      if (!nomeC || !alvoCla || alvoCla.nome.toLowerCase() === (user.cla || '').toLowerCase()) return responder(`🦊 Use: *${p}snatch cla [nome do clã inimigo]*`);
      user.ultimoSnatch = Date.now();
      const chance = Math.min(0.65, 0.30 * poderRap);
      if (Math.random() < chance && (alvoCla.cofre || 0) >= 5000) {
        const pct = Math.min(0.12, (crypto.randomInt(2, 6) / 100) * poderRap);
        const roubado = Math.floor(alvoCla.cofre * pct);
        alvoCla.cofre -= roubado; user.sangue = (user.sangue || 0) + roubado;
        fs.writeFileSync(PATH_CLAS, JSON.stringify(clas, null, 2)); salvarDbRapido(db);
        return responder(`🦊⚡ *CAÇADA DA RAPOSA NO COFRE!*\nVocê invadiu o cofre de *${alvoCla.nome}* e puxou *+${fmtNum(roubado)} 🩸*!`);
      }
      salvarDbRapido(db); return responder(`🚨 As sentinelas de *${alvoCla.nome}* frustraram sua *Caçada da Raposa*!`);
    }

    const alvo = msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || msg?.message?.extendedTextMessage?.contextInfo?.participant;
    if (!alvo || alvo === remetente || !db[alvo]) return responder(`🦊 Use: *${p}snatch @usuario* ou *${p}snatch cla [nome]*`);
    user.ultimoSnatch = Date.now();
    const vit = db[alvo];
    const guerr = (vit.petsEquipados || []).find(x => x.id === 'guerrilheiro');
    if (guerr) {
      const chDef = Math.min(0.65, 0.25 * calcularPoderPet(guerr));
      if (Math.random() < chDef) {
        const multa = Math.min(user.sangue || 0, 5000);
        user.sangue = Math.max(0, (user.sangue || 0) - multa); salvarDbRapido(db);
        return sock.sendMessage(from, { text: `🦝🛡️ *PEQUENO GUERRILHEIRO DEFENDEU!*\nO guardião de @${alvo.split('@')[0]} repeliu o *snatch* de @${remetente.split('@')[0]} sem gastar Alho nem Espelho (Multa: *-${fmtNum(multa)} 🩸*)!`, mentions: [alvo, remetente] }, { quoted: msg });
      }
    }
    const chance = Math.min(0.75, 0.40 * poderRap);
    if (Math.random() < chance && (vit.sangue || 0) >= 500) {
      const pct = Math.min(0.20, (crypto.randomInt(3, 9) / 100) * poderRap);
      const roubado = Math.floor(vit.sangue * pct);
      vit.sangue -= roubado; user.sangue = (user.sangue || 0) + roubado; salvarDbRapido(db);
      return sock.sendMessage(from, { text: `🦊⚡ *CAÇADA DA RAPOSA (SNATCH)!*\n@${remetente.split('@')[0]} arrancou *+${fmtNum(roubado)} 🩸* da carteira de @${alvo.split('@')[0]}!`, mentions: [remetente, alvo] }, { quoted: msg });
    }
    salvarDbRapido(db); return responder('🦊💨 O alvo desviou da sua *Caçada da Raposa*!');
  }
  return false;
}

module.exports = { comandoPetsHabilidades, tentarDispararCartinhaAuto, BUFFS_GRUPO_TIGRE };
