const crypto = require('crypto');
const config = require('../config');
const { fmtNum, parseValorAposta } = require('./parser_apostas');
const { lerDbRapido, salvarDbRapido } = require('./cache_db');

const VELHAS = new Map(), FORCAS = new Map(), BOMBAS = new Map();
const PALAVRAS_FORCA = [
  { p: 'DRACULA', d: 'Conde vampiro mais famoso' }, { p: 'LABIRINTO', d: 'Caminho cheio de curvas sem saída' },
  { p: 'ECLIPSE', d: 'Quando a Lua cobre o Sol' }, { p: 'ALQUIMIA', d: 'Ciência antiga de transmutar metais' },
  { p: 'NOSFERATU', d: 'Vampiro clássico do cinema mudo' }, { p: 'CARMESIM', d: 'Tom de vermelho intenso como sangue' },
  { p: 'HORIZONTE', d: 'Linha onde o céu encontra a terra' }, { p: 'RELAMPAGO', d: 'Clarão elétrico nas tempestades' }
];

const renderTab = (t) => {
  const n = ['1️⃣','2️⃣','3️⃣','4️⃣','5️⃣','6️⃣','7️⃣','8️⃣','9️⃣'];
  const c = i => t[i] === 'X' ? '❌' : t[i] === 'O' ? '⭕' : n[i];
  return c(0)+c(1)+c(2)+'\n'+c(3)+c(4)+c(5)+'\n'+c(6)+c(7)+c(8);
};
const winVelha = (t) => {
  for (const [a,b,c] of [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]])
    if (t[a] && t[a] === t[b] && t[a] === t[c]) return t[a];
  return t.every(Boolean) ? 'EMPATE' : null;
};
function jogadaCpu(t) {
  const livres = t.map((v, i) => v === null ? i : -1).filter(i => i >= 0);
  for (const s of ['O', 'X']) {
    for (const i of livres) { const cp = [...t]; cp[i] = s; if (winVelha(cp) === s) return i; }
  }
  return livres.includes(4) ? 4 : livres[crypto.randomInt(0, livres.length)];
}
function premiarJogoEscalonado(jid, base, poteExtra = 0) {
  const db = lerDbRapido();
  if (!db[jid]) return base + poteExtra;
  const total = base + (Math.min(200, db[jid].nivel || 1) * 250) + poteExtra;
  db[jid].sangue = (db[jid].sangue || 0) + total;
  db[jid].vitoriasJogos = (db[jid].vitoriasJogos || 0) + 1;
  const hj = new Date().toISOString().slice(0, 10);
  if (db[jid].vitDiaData !== hj) { db[jid].vitDiaData = hj; db[jid].vitoriasDia = 0; }
  db[jid].vitoriasDia = (db[jid].vitoriasDia || 0) + 1;
  salvarDbRapido(db);
  return total;
}

async function processarJogosDiretosGrupo(sock, msg, from, remetente, body) {
  const txt = (body || '').trim();
  if (!txt || !from.endsWith('@g.us')) return false;

  if (VELHAS.has(from) && /^[1-9]$/.test(txt)) {
    const j = VELHAS.get(from);
    if (remetente !== j.vez) return false;
    const pos = parseInt(txt, 10) - 1;
    if (j.tab[pos]) return false;
    j.tab[pos] = remetente === j.p1 ? 'X' : 'O';
    let res = winVelha(j.tab);
    if (!res && j.cpu) { j.tab[jogadaCpu(j.tab)] = 'O'; res = winVelha(j.tab); }
    if (res) {
      VELHAS.delete(from);
      if (res === 'EMPATE') {
        if (j.aposta > 0) {
          const db = lerDbRapido();
          if (db[j.p1]) db[j.p1].sangue += j.aposta;
          if (db[j.p2]) db[j.p2].sangue += j.aposta;
          salvarDbRapido(db);
        }
        await sock.sendMessage(from, { text: renderTab(j.tab) + '\n\n⚖️ *DEU VELHA (EMPATE)!*' + (j.aposta ? ' Apostas devolvidas.' : '') }, { quoted: msg });
        return true;
      }
      const winJid = j.cpu ? (res === 'X' ? j.p1 : 'CPU') : remetente;
      const ganho = winJid !== 'CPU' ? premiarJogoEscalonado(winJid, 800, j.aposta * 2) : 0;
      const fim = winJid === 'CPU' ? '🤖 *A CPU VENCEU!* Tente novamente.' : '🏆 @' + winJid.split('@')[0] + ' *VENCEU (+' + fmtNum(ganho) + ' 🩸)!*';
      await sock.sendMessage(from, { text: renderTab(j.tab) + '\n\n' + fim, mentions: winJid === 'CPU' ? [] : [winJid] }, { quoted: msg });
      return true;
    }
    if (!j.cpu) j.vez = remetente === j.p1 ? j.p2 : j.p1;
    await sock.sendMessage(from, { text: renderTab(j.tab) + (j.cpu ? '\n\n👉 Sua vez (*1 a 9*):' : '\n\n👉 Vez de @' + j.vez.split('@')[0] + ' (*1 a 9*):'), mentions: j.cpu ? [] : [j.vez] }, { quoted: msg });
    return true;
  }

  if (FORCAS.has(from)) {
    const f = FORCAS.get(from);
    const limpo = txt.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z]/g, '').toUpperCase();
    if (limpo.length === 1 || limpo.length === f.palavra.length) {
      if (limpo.length > 1) {
        if (limpo === f.palavra) {
          FORCAS.delete(from); const pr = premiarJogoEscalonado(remetente, 1200);
          await sock.sendMessage(from, { text: '🎉 @' + remetente.split('@')[0] + ' acertou *' + f.palavra + '* e ganhou *+' + fmtNum(pr) + ' 🩸*!', mentions: [remetente] }, { quoted: msg });
          return true;
        }
        f.vidas -= 1;
      } else {
        if (f.certas.includes(limpo) || f.erradas.includes(limpo)) return false;
        if (f.palavra.includes(limpo)) f.certas.push(limpo);
        else { f.erradas.push(limpo); f.vidas -= 1; }
      }
      if (f.palavra.split('').every(c => f.certas.includes(c))) {
        FORCAS.delete(from); const pr = premiarJogoEscalonado(remetente, 1200);
        await sock.sendMessage(from, { text: '🏆 @' + remetente.split('@')[0] + ' completou *' + f.palavra + '* e ganhou *+' + fmtNum(pr) + ' 🩸*!', mentions: [remetente] }, { quoted: msg });
        return true;
      }
      if (f.vidas <= 0) { FORCAS.delete(from); await sock.sendMessage(from, { text: '💀 *ENFORCADO!* A palavra era: *' + f.palavra + '*' }, { quoted: msg }); return true; }
      const vis = f.palavra.split('').map(c => f.certas.includes(c) ? c : '_').join(' ');
      await sock.sendMessage(from, { text: '🪢 `' + vis + '`\n❤️ Vidas: *' + f.vidas + '* | ❌ Erros: ' + (f.erradas.join(', ') || '-') }, { quoted: msg });
      return true;
    }
  }

  if (BOMBAS.has(from) && /^passar\b/i.test(txt)) {
    const b = BOMBAS.get(from);
    if (remetente !== b.portador) return false;
    const alvo = msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || msg?.message?.extendedTextMessage?.contextInfo?.participant;
    if (!alvo || alvo === remetente) { await sock.sendMessage(from, { text: '💣 Marque alguém! Ex: *passar @amigo*' }, { quoted: msg }); return true; }
    b.portador = alvo; b.passadores.add(remetente);
    await sock.sendMessage(from, { text: '💣🔥 @' + remetente.split('@')[0] + ' passou a bomba para @' + alvo.split('@')[0] + '! (*passar @alguem*)', mentions: [remetente, alvo] }, { quoted: msg });
    return true;
  }
  return false;
}

async function comandoVelhaForcaBomba({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo || '*';
  if (!['velha', 'forca', 'bomba', 'passar', 'rankjogos', 'topjogos'].includes(comando)) return false;

  if (comando === 'rankjogos' || comando === 'topjogos') {
    const db = lerDbRapido();
    const top = Object.entries(db).filter(([, u]) => (u.vitoriasJogos || 0) > 0).sort((a, b) => (b[1].vitoriasJogos || 0) - (a[1].vitoriasJogos || 0)).slice(0, 10);
    if (!top.length) return responder('🏆 Nenhuma vitória registrada nos mini-games ainda!');
    const txt = top.map(([jid, u], i) => '*' + (i + 1) + 'º* *' + (u.nome || jid.split('@')[0]) + '* — *' + u.vitoriasJogos + ' vitória(s)*').join('\n');
    return responder('🎮🏆 *RANKING DE MINI-GAMES (TOP 10)*\n\n' + txt);
  }
  if (!from.endsWith('@g.us')) return responder('🎮 Use em grupos!');

  if (comando === 'velha') {
    const adv = msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || msg?.message?.extendedTextMessage?.contextInfo?.participant;
    const contraCpu = !adv || adv === remetente;
    const db = lerDbRapido();
    const valStr = (args || []).find(a => !a.startsWith('@'));
    const aposta = (!contraCpu && valStr) ? parseValorAposta(valStr, db[remetente]?.sangue || 0) : 0;
    if (aposta > 0) {
      if ((db[remetente]?.sangue || 0) < aposta || (db[adv]?.sangue || 0) < aposta) return responder('🩸 Ambos precisam ter *' + fmtNum(aposta) + ' 🩸*!');
      db[remetente].sangue -= aposta; db[adv].sangue -= aposta; salvarDbRapido(db);
    }
    VELHAS.set(from, { p1: remetente, p2: contraCpu ? 'CPU' : adv, vez: remetente, cpu: contraCpu, aposta, tab: Array(9).fill(null) });
    const tit = contraCpu ? 'Solo vs CPU 🤖' : '@' + remetente.split('@')[0] + ' vs @' + adv.split('@')[0] + (aposta ? ' (*' + fmtNum(aposta * 2) + ' 🩸*)' : '');
    return sock.sendMessage(from, { text: '❌⭕ *JOGO DA VELHA* (' + tit + ')\n\n' + renderTab(Array(9).fill(null)) + '\n\n👉 Digite *1 a 9* direto no chat!', mentions: contraCpu ? [remetente] : [remetente, adv] }, { quoted: msg });
  }

  if (comando === 'forca') {
    const item = PALAVRAS_FORCA[crypto.randomInt(0, PALAVRAS_FORCA.length)];
    FORCAS.set(from, { palavra: item.p, dica: item.d, certas: [], erradas: [], vidas: 6 });
    return responder('🪢 *FORCA INICIADA!*\n💡 *Dica:* ' + item.d + '\n🔤 `' + '_ '.repeat(item.p.length).trim() + '` (' + item.p.length + ' letras)\n👉 Digite *1 letra* ou a *palavra inteira*!');
  }

  if (comando === 'bomba') {
    if (BOMBAS.has(from)) return responder('💣 Já tem uma bomba acesa!');
    const alvo = msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || remetente;
    BOMBAS.set(from, { portador: alvo, passadores: new Set() });
    setTimeout(() => {
      const b = BOMBAS.get(from);
      if (!b) return;
      BOMBAS.delete(from);
      const db = lerDbRapido();
      if (db[b.portador]) db[b.portador].sangue = Math.max(0, (db[b.portador].sangue || 0) - 1500);
      for (const pJid of b.passadores) if (pJid !== b.portador && db[pJid]) { db[pJid].sangue = (db[pJid].sangue || 0) + 1000; db[pJid].vitoriasJogos = (db[pJid].vitoriasJogos || 0) + 1; }
      salvarDbRapido(db);
      sock.sendMessage(from, { text: '💥💣 *CABUUUM!!* Explodiu na mão de @' + b.portador.split('@')[0] + ' (*-1.500 🩸*)!\n🏆 Quem passou ganhou *+1.000 🩸*!', mentions: [b.portador] }).catch(() => {});
    }, crypto.randomInt(18, 36) * 1000);
    return sock.sendMessage(from, { text: '💣🔥 *BATATA QUENTE ACESA!*\nEstá com @' + alvo.split('@')[0] + '! Passe rápido (*passar @alguem*)!', mentions: [alvo] }, { quoted: msg });
  }

  if (comando === 'passar') return processarJogosDiretosGrupo(sock, msg, from, remetente, 'passar');
  return false;
}
module.exports = { comandoVelhaForcaBomba, processarJogosDiretosGrupo };
