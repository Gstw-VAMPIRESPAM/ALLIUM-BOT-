const crypto = require('crypto');
const config = require('../config');
const { fmtNum } = require('./parser_apostas');
const { lerDbRapido, salvarDbRapido } = require('./cache_db');
const PARTIDAS_STOP = new Map(), SESSOES_PV_JOGO = new Map(), CIDADES_ATIVAS = new Map();
const LETRAS_STOP = 'ABCDEFGHIJLMNOPQRSTUVZ'.split('');
const TEMAS_STOP = ['Nome', 'Animal', 'Objeto', 'Lugar/País', 'Comida'];
const numLimpo = (j) => String(j || '').split(':')[0].split('@')[0].replace(/\D/g, '');
function temSessaoPvJogo(rem, msg) { const n1 = numLimpo(rem), n2 = numLimpo(msg?.key?.participantAlt || msg?.key?.remoteJidAlt || ''); return (n1 && SESSOES_PV_JOGO.has(n1)) || (n2 && SESSOES_PV_JOGO.has(n2)); }
async function encerrarStopGrupo(sock, gId) {
  const st = PARTIDAS_STOP.get(gId); if (!st) return; PARTIDAS_STOP.delete(gId);
  for (const k of st.jidsMap.keys()) SESSOES_PV_JOGO.delete(k);
  if (!st.respostas.size) return sock.sendMessage(gId, { text: '⌛ *STOP ENCERRADO (Letra ' + st.letra + ')!* Ninguém respondeu no PV.' }).catch(() => {});
  const db = lerDbRapido(), placar = [];
  for (const [, r] of st.respostas.entries()) {
    let pts = 0; const ok = [];
    r.itens.forEach((w, i) => { const c = w.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase(); if (c.startsWith(st.letra) && c.length >= 2) { pts += 10; ok.push(st.temas[i] + ': *' + w + '*'); } });
    const pr = pts * 150; if (pr > 0 && db[r.jid]) db[r.jid].sangue = (db[r.jid].sangue || 0) + pr;
    placar.push({ nome: r.nome, pts, pr, resumo: ok.join(' | ') || '_Nenhuma válida_' });
  }
  salvarDbRapido(db); placar.sort((a, b) => b.pts - a.pts);
  const txt = placar.map((x, i) => '*' + (i + 1) + 'º* *' + x.nome + '* — *' + x.pts + ' pts* (*+' + fmtNum(x.pr) + ' 🩸*)\n   ↳ ' + x.resumo).join('\n\n');
  return sock.sendMessage(gId, { text: '🛑🏆 *RESULTADO STOP / ABCDÁRIO (LETRA ' + st.letra + ')*\n\n' + txt }).catch(() => {});
}
module.exports = { PARTIDAS_STOP, SESSOES_PV_JOGO, CIDADES_ATIVAS, TEMAS_STOP, numLimpo, temSessaoPvJogo, encerrarStopGrupo };