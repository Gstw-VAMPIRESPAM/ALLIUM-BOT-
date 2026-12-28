const crypto = require('crypto');
const config = require('../config');
const { fmtNum } = require('./parser_apostas');
const { lerDbRapido, salvarDbRapido } = require('./cache_db');

const POOL_ANAGRAMA = [
  { p: 'NOITE', dif: 'Fácil', tempo: 25, base: 1800 }, { p: 'SANGUE', dif: 'Fácil', tempo: 25, base: 2000 },
  { p: 'COROA', dif: 'Fácil', tempo: 25, base: 1800 }, { p: 'TREVAS', dif: 'Fácil', tempo: 25, base: 2000 },
  { p: 'VAMPIRO', dif: 'Média', tempo: 35, base: 3200 }, { p: 'ECLIPSE', dif: 'Média', tempo: 35, base: 3200 },
  { p: 'DRACULA', dif: 'Média', tempo: 35, base: 3200 }, { p: 'MORCEGO', dif: 'Média', tempo: 35, base: 3200 },
  { p: 'CASSINO', dif: 'Média', tempo: 35, base: 3200 }, { p: 'CASTELO', dif: 'Média', tempo: 35, base: 3200 },
  { p: 'RELIQUIA', dif: 'Difícil', tempo: 45, base: 5200 }, { p: 'ALQUIMIA', dif: 'Difícil', tempo: 45, base: 5200 },
  { p: 'GUARDIAO', dif: 'Difícil', tempo: 45, base: 5200 }, { p: 'SOMBRAS', dif: 'Difícil', tempo: 45, base: 5200 },
  { p: 'LABIRINTO', dif: 'Extrema', tempo: 55, base: 7800 }, { p: 'NOSFERATU', dif: 'Extrema', tempo: 55, base: 7800 },
  { p: 'CATACUMBA', dif: 'Extrema', tempo: 55, base: 7800 }, { p: 'NECROMANTE', dif: 'Mítica', tempo: 65, base: 11000 },
  { p: 'IMORTALIDADE', dif: 'Mítica', tempo: 65, base: 12000 }, { p: 'APOCALIPSE', dif: 'Mítica', tempo: 65, base: 11000 }
];
const ATIVOS = new Map();

async function comandoAnagramaPro({ sock, from, remetente, msg, comando, args, responder }) {
  if (comando !== 'anagrama' && comando !== 'palavra') return false;
  const p = config.prefixo || '*';
  const db = lerDbRapido();
  const u = db[remetente] || {};
  const a = ATIVOS.get(from);
  const chute = String(args[0] || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();

  if (comando === 'anagrama' && !chute) {
    if (a && Date.now() < a.expira) return responder(`🔤 Anagrama ativo (*${Math.ceil((a.expira - Date.now()) / 1000)}s*):\n👉 *${a.emb}*`);
    const item = POOL_ANAGRAMA[crypto.randomInt(0, POOL_ANAGRAMA.length)];
    const coruja = (u.petsEquipados || []).find(x => x.id === 'coruja');
    const bonusTempo = coruja ? Math.min(20, 6 + (coruja.nivel || 1) + (coruja.ascensao || 0) * 2) : 0;
    const tempoTotal = item.tempo + bonusTempo;
    let emb = item.p.split('').sort(() => Math.random() - 0.5).join(' ');
    if (emb.replace(/\s+/g, '') === item.p) emb = item.p.split('').reverse().join(' ');
    const timer = setTimeout(() => {
      if (ATIVOS.get(from)?.orig === item.p) { ATIVOS.delete(from); sock.sendMessage(from, { text: `⌛ *TEMPO ESGOTADO!* A palavra era: *${item.p}*` }).catch(() => {}); }
    }, tempoTotal * 1000);
    ATIVOS.set(from, { orig: item.p, dif: item.dif, base: item.base, emb, inicio: Date.now(), expira: Date.now() + tempoTotal * 1000, timer });
    return responder(`🔤⚡ *ANAGRAMA (${tempoTotal}s${bonusTempo ? ` | +${bonusTempo}s 🦉` : ''})*\n📊 *Dificuldade:* *${item.dif}* (${item.p.length} letras)\n\n👉 *${emb}*\n\nResponda com *${p}palavra [resposta]*!`);
  }
  if (!a || Date.now() > a.expira) { ATIVOS.delete(from); return responder(`⏳ Nenhum anagrama ativo! Use *${p}anagrama*.`); }
  if (chute !== a.orig) return responder(`❌ Errado! Restam *${Math.ceil((a.expira - Date.now()) / 1000)}s*!`);
  clearTimeout(a.timer); ATIVOS.delete(from);
  const segs = Math.max(1, Math.round((Date.now() - a.inicio) / 1000));
  const ganho = a.base + (segs <= 10 ? 2500 : segs <= 20 ? 1200 : 400);
  if (db[remetente]) { db[remetente].sangue = (db[remetente].sangue || 0) + ganho; db[remetente].xp = (db[remetente].xp || 0) + 150; salvarDbRapido(db); }
  return sock.sendMessage(from, { text: `🔤🎉 *ACERTOU!* @${remetente.split('@')[0]} desembaralhou *${a.orig}* em *${segs}s* e ganhou *+${fmtNum(ganho)} 🩸*!`, mentions: [remetente] }, { quoted: msg });
}
module.exports = { comandoAnagramaPro };
