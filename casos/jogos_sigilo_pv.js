const crypto = require('crypto');
const fs = require('fs');
const { execFileSync } = require('child_process');
const config = require('../config');
const { fmtNum } = require('./parser_apostas');
const { lerDbRapido, salvarDbRapido } = require('./cache_db');

const PARTIDAS_STOP = new Map(), SESSOES_PV_JOGO = new Map(), CIDADES_ATIVAS = new Map(), GARTIC_ATIVOS = new Map();
const ALFABETO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const TEMAS_STOP = ['Nome', 'Animal', 'Objeto', 'Lugar', 'Comida'];
const PALAVRAS_GARTIC = ['Morcego', 'Castelo', 'Vampiro', 'Abacaxi', 'Foguete', 'Tubarao', 'Cachorro', 'Coroa', 'Espada', 'Vulcao', 'Fantasma', 'Guitarra', 'Relogio', 'Navio', 'Dragao', 'Cereja', 'Oculos', 'Polvo', 'Piramide', 'Aranha'];

const numLimpo = (j) => String(j || '').split(':')[0].split('@')[0].replace(/\D/g, '');
function jidParaPv(jid, alt) {
  for (const c of [alt, jid]) if (c && String(c).includes('@s.whatsapp.net')) return String(c).split(':')[0];
  const n = numLimpo(alt || jid);
  return n ? n + '@s.whatsapp.net' : String(jid || '').split(':')[0];
}
function temSessaoPvJogo(rem, msg) {
  const n1 = numLimpo(rem), n2 = numLimpo(msg?.key?.participantAlt || msg?.key?.remoteJidAlt || '');
  return (n1 && SESSOES_PV_JOGO.has(n1)) || (n2 && SESSOES_PV_JOGO.has(n2));
}
function somarVitoriaDia(db, jid) {
  if (!db[jid]) return;
  const hj = new Date().toISOString().slice(0, 10);
  if (db[jid].vitDiaData !== hj) { db[jid].vitDiaData = hj; db[jid].vitoriasDia = 0; }
  db[jid].vitoriasDia = (db[jid].vitoriasDia || 0) + 1;
  db[jid].vitoriasJogos = (db[jid].vitoriasJogos || 0) + 1;
}

async function iniciarRodadaStop(sock, gId) {
  const st = PARTIDAS_STOP.get(gId);
  if (!st || st.fase !== 'dedos') return;
  st.fase = 'respostas';
  let soma = 0; const det = [];
  for (const [n, info] of st.jidsMap.entries()) {
    const val = st.dedos.get(n) || crypto.randomInt(1, 11);
    soma += val; det.push(info.nome + ': *' + val + '*');
  }
  st.letra = ALFABETO[(soma - 1) % 26];
  for (const [n, info] of st.jidsMap.entries()) {
    SESSOES_PV_JOGO.set(n, { tipo: 'stop', grupoId: gId });
    sock.sendMessage(info.pvJid, { text: '🛑 *LETRA: [ ' + st.letra + ' ]*\nResponda AQUI (60s) separado por vírgula:\n*Nome, Animal, Objeto, Lugar, Comida*' }).catch(() => {});
  }
  st.timer = setTimeout(() => encerrarStopGrupo(sock, gId), 60000);
  await sock.sendMessage(gId, { text: '🎲 *SOMA:* ' + det.join(' + ') + ' = *' + soma + '*\n🔤 *LETRA:* *[ ' + st.letra + ' ]*\n📩 Olhem o *PV* (60s)!' }).catch(() => {});
}

async function encerrarStopGrupo(sock, gId) {
  const st = PARTIDAS_STOP.get(gId);
  if (!st) return;
  PARTIDAS_STOP.delete(gId);
  if (st.timer) clearTimeout(st.timer);
  for (const n of st.jidsMap.keys()) SESSOES_PV_JOGO.delete(n);
  if (!st.respostas.size) return sock.sendMessage(gId, { text: '⌛ *STOP ENCERRADO (Letra ' + st.letra + ')!* Ninguém respondeu.' }).catch(() => {});
  const freq = {};
  for (const r of st.respostas.values()) r.itens.forEach((w, i) => {
    const norm = w.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
    if (norm.startsWith(st.letra) && norm.length >= 2) freq[i + '_' + norm] = (freq[i + '_' + norm] || 0) + 1;
  });
  const db = lerDbRapido(), placar = [];
  for (const r of st.respostas.values()) {
    let pts = 0; const ok = [];
    r.itens.forEach((w, i) => {
      const norm = w.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
      if (norm.startsWith(st.letra) && norm.length >= 2) {
        const pItem = freq[i + '_' + norm] > 1 ? 5 : 10;
        pts += pItem; ok.push(TEMAS_STOP[i] + ': *' + w + '* (' + pItem + ')');
      }
    });
    const pr = pts * 200;
    if (pr > 0 && db[r.jid]) { db[r.jid].sangue = (db[r.jid].sangue || 0) + pr; somarVitoriaDia(db, r.jid); }
    placar.push({ nome: r.nome, pts, pr, resumo: ok.join(' | ') || '_Nenhuma_' });
  }
  salvarDbRapido(db); placar.sort((a, b) => b.pts - a.pts);
  const txt = placar.map((x, i) => '*' + (i + 1) + 'º* *' + x.nome + '* — *' + x.pts + ' pts* (*+' + fmtNum(x.pr) + ' 🩸*)\n   ↳ ' + x.resumo).join('\n\n');
  return sock.sendMessage(gId, { text: '🛑🏆 *PLACAR STOP (LETRA ' + st.letra + ')*\n_(10 pts única | 5 pts repetida)_\n\n' + txt }).catch(() => {});
}

async function processarEntradaSemPrefixo(sock, msg, from, remetente, body, isGrupo) {
  const txt = (body || '').trim();
  if (!txt) return false;
  const n1 = numLimpo(remetente), n2 = numLimpo(msg?.key?.participantAlt || msg?.key?.remoteJidAlt || '');
  if (isGrupo && PARTIDAS_STOP.has(from)) {
    const st = PARTIDAS_STOP.get(from);
    if (st.fase === 'dedos' && /^(10|[1-9])$/.test(txt)) {
      const keyJ = st.jidsMap.has(n1) ? n1 : (st.jidsMap.has(n2) ? n2 : null);
      if (keyJ && !st.dedos.has(keyJ)) {
        st.dedos.set(keyJ, parseInt(txt, 10));
        await sock.sendMessage(from, { react: { text: '🎲', key: msg.key } }).catch(() => {});
        if (st.dedos.size >= st.jidsMap.size) await iniciarRodadaStop(sock, from);
        return true;
      }
    }
  }
  if (isGrupo && GARTIC_ATIVOS.has(from)) {
    const g = GARTIC_ATIVOS.get(from);
    if (remetente !== g.desenhista && txt.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') === g.palavra.toLowerCase()) {
      GARTIC_ATIVOS.delete(from); clearTimeout(g.timer);
      const db = lerDbRapido();
      if (db[remetente]) { db[remetente].sangue = (db[remetente].sangue || 0) + 1500; somarVitoriaDia(db, remetente); }
      if (db[g.desenhista]) db[g.desenhista].sangue = (db[g.desenhista].sangue || 0) + 1000;
      salvarDbRapido(db);
      await sock.sendMessage(from, { text: '🎨🎉 *ACERTOU!* @' + remetente.split('@')[0] + ' descobriu: *' + g.palavra.toUpperCase() + '*!\n🩸 *+1.500 🩸* (acertou) | *+1.000 🩸* (artista)', mentions: [remetente, g.desenhista] }, { quoted: msg });
      return true;
    }
  }
  if (!isGrupo) {
    const sessao = SESSOES_PV_JOGO.get(n1) || SESSOES_PV_JOGO.get(n2);
    if (!sessao) return false;
    if (sessao.tipo === 'stop') {
      const st = PARTIDAS_STOP.get(sessao.grupoId);
      if (!st || st.fase !== 'respostas') { SESSOES_PV_JOGO.delete(n1); SESSOES_PV_JOGO.delete(n2); return false; }
      const itens = txt.split(/[,|\n]+/).map(x => x.trim()).filter(Boolean).slice(0, 5);
      if (itens.length < 2) { await sock.sendMessage(remetente, { text: '⚠️ Separe por vírgula! Ex: *Ana, Anta, Anel, Alemanha, Arroz*' }, { quoted: msg }); return true; }
      const infoJ = st.jidsMap.get(n1) || st.jidsMap.get(n2) || { jid: remetente, nome: msg.pushName || 'Jogador' };
      st.respostas.set(infoJ.jid, { jid: infoJ.jid, nome: infoJ.nome, itens });
      SESSOES_PV_JOGO.delete(n1); SESSOES_PV_JOGO.delete(n2);
      await sock.sendMessage(remetente, { text: '✅ *Respostas salvas!* Aguarde o placar no grupo.' }, { quoted: msg });
      if (st.respostas.size >= st.jidsMap.size) await encerrarStopGrupo(sock, sessao.grupoId);
      return true;
    }
    if (sessao.tipo === 'cidade') {
      const cd = CIDADES_ATIVAS.get(sessao.grupoId);
      if (!cd || cd.fase !== 'noite') return false;
      const jog = cd.jogadores.find(j => j.num === n1 || j.num === n2);
      const m = txt.match(/^(matar|investigar|salvar)\s+(\d+)$/i);
      if (!jog || !jog.vivo || !m) return true;
      const alvo = cd.jogadores[parseInt(m[2], 10) - 1];
      if (!alvo || !alvo.vivo) { await sock.sendMessage(remetente, { text: '❌ Número inválido!' }); return true; }
      if (jog.papel === 'Assassino' && m[1].toLowerCase() === 'matar') { cd.acaoAssassino = alvo.jid; await sock.sendMessage(remetente, { text: '🔪 Alvo: *' + alvo.nome + '*' }); }
      if (jog.papel === 'Anjo' && m[1].toLowerCase() === 'salvar') { cd.acaoAnjo = alvo.jid; await sock.sendMessage(remetente, { text: '😇 Salvo: *' + alvo.nome + '*' }); }
      if (jog.papel === 'Detetive' && m[1].toLowerCase() === 'investigar') { await sock.sendMessage(remetente, { text: '🔍 *' + alvo.nome + '* é *' + (alvo.papel === 'Assassino' ? 'ASSASSINO 🔪' : 'INOCENTE') + '*!' }); }
      return true;
    }
  }
  return false;
}

async function resolverNoiteCidade(sock, gId) {
  const cd = CIDADES_ATIVAS.get(gId);
  if (!cd || cd.fase !== 'noite') return;
  cd.fase = 'dia'; cd.votos = {};
  let rel = '☀️ *AMANHECEU!*\n';
  if (cd.acaoAssassino && cd.acaoAssassino !== cd.acaoAnjo) {
    const vit = cd.jogadores.find(j => j.jid === cd.acaoAssassino);
    if (vit) { vit.vivo = false; rel += '💀 *' + vit.nome + '* foi eliminado(a)!\n'; }
  } else if (cd.acaoAssassino) rel += '😇 O *Anjo* salvou a vítima!\n';
  else rel += '🕊️ Ninguém morreu.\n';
  const vivos = cd.jogadores.filter(j => j.vivo), ass = vivos.filter(j => j.papel === 'Assassino'), ino = vivos.filter(j => j.papel !== 'Assassino');
  if (!ass.length || ass.length >= ino.length) {
    CIDADES_ATIVAS.delete(gId);
    for (const j of cd.jogadores) SESSOES_PV_JOGO.delete(j.num);
    return sock.sendMessage(gId, { text: rel + (ass.length ? '🔪🩸 *ASSASSINOS VENCERAM!*' : '🏆😇 *CIDADÃOS VENCERAM!*') }).catch(() => {});
  }
  const lista = cd.jogadores.map((j, i) => j.vivo ? '*' + (i + 1) + '.* ' + j.nome : '💀 ~' + j.nome + '~').join('\n');
  await sock.sendMessage(gId, { text: rel + '\n🗳️ *VOTAÇÃO:*\n' + lista + '\n👉 *' + (config.prefixo || '*') + 'votar [número]*' }).catch(() => {});
}

async function iniciarNoiteCidade(sock, gId) {
  const cd = CIDADES_ATIVAS.get(gId);
  if (!cd) return;
  cd.fase = 'noite'; cd.acaoAssassino = null; cd.acaoAnjo = null;
  const lista = cd.jogadores.map((j, i) => (i + 1) + '. ' + (j.vivo ? j.nome : '[MORTO]')).join('\n');
  for (const j of cd.jogadores) {
    if (!j.vivo) continue;
    SESSOES_PV_JOGO.set(j.num, { tipo: 'cidade', grupoId: gId });
    const mPv = j.papel === 'Assassino' ? '🔪 *matar N*:\n' + lista : j.papel === 'Detetive' ? '🔍 *investigar N*:\n' + lista : j.papel === 'Anjo' ? '😇 *salvar N*:\n' + lista : '🌙 Aguarde amanhecer.';
    sock.sendMessage(j.pvJid, { text: mPv }).catch(() => {});
  }
  await sock.sendMessage(gId, { text: '🌙💤 *CIDADE DORME (35s)!* Ajam no *PV*!' }).catch(() => {});
  setTimeout(() => resolverNoiteCidade(sock, gId), 35000);
}

async function comandoJogosSigiloPv({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo || '*';
  if (!['stop', 'abcdario', 'adedonha', 'cidadedorme', 'mafia', 'entrarcidade', 'iniciarcidade', 'votar', 'gartic', 'desenhar'].includes(comando)) return false;
  if (!from.endsWith('@g.us')) return responder('🎮 Use em grupos!');

  if (['stop', 'abcdario', 'adedonha'].includes(comando)) {
    if (PARTIDAS_STOP.has(from)) return responder('🛑 Já há um *STOP* ativo!');
    const mencoes = (msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid || []).slice(0, 9);
    const todos = [...new Set([remetente, ...mencoes])];
    if (todos.length < 2) return responder('🛑 Marque de 1 a 9 amigos! Ex: *' + p + 'stop @amigo1 @amigo2*');
    const jidsMap = new Map();
    for (const jid of todos) jidsMap.set(numLimpo(jid), { jid, pvJid: jidParaPv(jid, jid === remetente ? msg?.key?.participantAlt : ''), nome: jid === remetente ? (msg.pushName || 'Jogador') : jid.split('@')[0] });
    const timer = setTimeout(() => iniciarRodadaStop(sock, from), 20000);
    PARTIDAS_STOP.set(from, { fase: 'dedos', jidsMap, dedos: new Map(), respostas: new Map(), timer });
    return sock.sendMessage(from, { text: '🛑🎲 *STOP (' + todos.length + '/10) — SORTEIO (20s)*\n👉 Cada jogador digite um número de *1 a 10* aqui no grupo!', mentions: todos }, { quoted: msg });
  }

  if (comando === 'gartic' || comando === 'desenhar') {
    if (GARTIC_ATIVOS.has(from)) return responder('🎨 Já há um *Gartic* ativo!');
    const palavra = PALAVRAS_GARTIC[crypto.randomInt(0, PALAVRAS_GARTIC.length)];
    const telaPath = './dados/gartic_' + Date.now() + '.png';
    try {
      execFileSync('ffmpeg', ['-y', '-f', 'lavfi', '-i', 'color=c=white:s=512x512', '-frames:v', '1', telaPath]);
      await sock.sendMessage(jidParaPv(remetente, msg?.key?.participantAlt), { image: fs.readFileSync(telaPath), caption: '🎨 *PALAVRA:* *' + palavra.toUpperCase() + '*\nDesenhe nesta tela com o lápis do WhatsApp e envie no grupo!' });
    } catch {} finally { if (fs.existsSync(telaPath)) fs.unlinkSync(telaPath); }
    const timer = setTimeout(() => { if (GARTIC_ATIVOS.get(from)?.palavra === palavra) { GARTIC_ATIVOS.delete(from); sock.sendMessage(from, { text: '⌛ *GARTIC ACABOU!* Era: *' + palavra.toUpperCase() + '*' }).catch(() => {}); } }, 90000);
    GARTIC_ATIVOS.set(from, { desenhista: remetente, palavra, timer });
    return sock.sendMessage(from, { text: '🎨🖌️ *GARTIC INICIADO (90s)!* @' + remetente.split('@')[0] + ', olhe seu *PV* e mande o desenho aqui!', mentions: [remetente] }, { quoted: msg });
  }

  if (comando === 'cidadedorme' || comando === 'mafia') {
    if (CIDADES_ATIVAS.has(from)) return responder('🏙️ Já há lobby aberto! Use *' + p + 'entrarcidade*.');
    CIDADES_ATIVAS.set(from, { fase: 'lobby', jogadores: [{ jid: remetente, pvJid: jidParaPv(remetente, msg?.key?.participantAlt), num: numLimpo(remetente), nome: msg.pushName || 'Jogador 1', papel: 'Aldeão', vivo: true }], votos: {} });
    return responder('🏙️🌙 *CIDADE DORME ABERTO!* (4 a 12 jogadores)\n👉 *' + p + 'entrarcidade* | *' + p + 'iniciarcidade*');
  }
  const cd = CIDADES_ATIVAS.get(from);
  if (comando === 'entrarcidade') {
    if (!cd || cd.fase !== 'lobby' || cd.jogadores.length >= 12) return responder('⚠️ Lobby fechado ou lotado (12 max).');
    if (cd.jogadores.some(j => j.jid === remetente)) return responder('✅ Já entrou!');
    cd.jogadores.push({ jid: remetente, pvJid: jidParaPv(remetente, msg?.key?.participantAlt), num: numLimpo(remetente), nome: msg.pushName || ('Jogador ' + (cd.jogadores.length + 1)), papel: 'Aldeão', vivo: true });
    return responder('🏙️ Entrou! (*' + cd.jogadores.length + '/12*)');
  }
  if (comando === 'iniciarcidade') {
    if (!cd || cd.fase !== 'lobby' || cd.jogadores.length < 4) return responder('⚠️ Mínimo *4 jogadores*!');
    const papeis = cd.jogadores.length >= 8 ? ['Assassino', 'Assassino', 'Detetive', 'Anjo'] : ['Assassino', 'Detetive', 'Anjo'];
    while (papeis.length < cd.jogadores.length) papeis.push('Aldeão');
    papeis.sort(() => Math.random() - 0.5);
    cd.jogadores.forEach((j, i) => { j.papel = papeis[i]; sock.sendMessage(j.pvJid, { text: '🎭 *SEU PAPEL:* *' + j.papel.toUpperCase() + '*' }).catch(() => {}); });
    await responder('🏙️🎭 *PAPÉIS ENVIADOS NO PV!*');
    await iniciarNoiteCidade(sock, from);
    return true;
  }
  if (comando === 'votar') {
    if (!cd || cd.fase !== 'dia') return responder('ℹ️ Não estamos em votação.');
    const eu = cd.jogadores.find(j => j.jid === remetente && j.vivo), alvo = cd.jogadores[parseInt(args[0], 10) - 1];
    if (!eu || !alvo || !alvo.vivo) return responder('❌ Voto inválido!');
    cd.votos[remetente] = alvo.jid;
    const vivos = cd.jogadores.filter(j => j.vivo);
    if (Object.keys(cd.votos).length < vivos.length) return responder('🗳️ Votou em *' + alvo.nome + '* (' + Object.keys(cd.votos).length + '/' + vivos.length + ')');
    const cnt = {};
    for (const v of Object.values(cd.votos)) cnt[v] = (cnt[v] || 0) + 1;
    const ord = Object.entries(cnt).sort((a, b) => b[1] - a[1]);
    if (ord.length > 1 && ord[0][1] === ord[1][1]) { await responder("⚖️ *EMPATE NA VOTAÇÃO!* Ninguém foi eliminado hoje. Anoitecendo..."); await iniciarNoiteCidade(sock, from); return true; }
    const elim = cd.jogadores.find(j => j.jid === ord[0][0]);
    elim.vivo = false;
    const rV = cd.jogadores.filter(j => j.vivo), ass = rV.filter(j => j.papel === 'Assassino'), ino = rV.filter(j => j.papel !== 'Assassino');
    if (!ass.length || ass.length >= ino.length) {
      CIDADES_ATIVAS.delete(from);
      for (const j of cd.jogadores) SESSOES_PV_JOGO.delete(j.num);
      return responder('⚖️ *' + elim.nome + '* era *' + elim.papel + '*!\n' + (ass.length ? '🔪🩸 *ASSASSINOS VENCERAM!*' : '🏆😇 *CIDADÃOS VENCERAM!*'));
    }
    await responder('⚖️ *' + elim.nome + '* eliminado (*' + elim.papel + '*)! Anoitecendo...');
    await iniciarNoiteCidade(sock, from);
    return true;
  }
  return false;
}
module.exports = { comandoJogosSigiloPv, temSessaoPvJogo, processarEntradaSemPrefixo };
