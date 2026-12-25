const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const { fmtNum, parseValorAposta } = require('./parser_apostas');
const caminhoDb = './dados/usuarios.json';

function lerDb() { return fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {}; }
function salvarDb(db) { fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2)); }

const PEIXES = [
  { nome: '🐟 Sardinha das Trevas', val: 3500, xp: 40, peso: 40 },
  { nome: '🐠 Carpa Carmesim', val: 12000, xp: 90, peso: 30 },
  { nome: '🐍 Enguia Elétrica Abissal', val: 35000, xp: 180, peso: 16 },
  { nome: '🦈 Tubarão Fantasma', val: 95000, xp: 350, peso: 10 },
  { nome: '🐉 Leviatã Ancestral (MÍTICO)', val: 400000, xp: 1000, peso: 4 }
];

const PALAVRAS_ANAGRAMA = [
  { p: 'COROA', dif: 'Fácil', base: 2000 },
  { p: 'ABISMO', dif: 'Média', base: 3000 },
  { p: 'SANGUE', dif: 'Média', base: 3000 },
  { p: 'VAMPIRO', dif: 'Difícil', base: 4500 },
  { p: 'ECLIPSE', dif: 'Difícil', base: 4500 },
  { p: 'DRACULA', dif: 'Difícil', base: 4500 },
  { p: 'SOMBRAS', dif: 'Difícil', base: 4500 },
  { p: 'CASSINO', dif: 'Difícil', base: 4500 },
  { p: 'TESOURO', dif: 'Difícil', base: 4500 },
  { p: 'MORCEGO', dif: 'Difícil', base: 4500 },
  { p: 'FEITICO', dif: 'Difícil', base: 4500 },
  { p: 'IMORTAL', dif: 'Difícil', base: 4500 },
  { p: 'CASTELO', dif: 'Difícil', base: 4500 },
  { p: 'RELIQUIA', dif: 'Extrema', base: 6500 },
  { p: 'ALQUIMIA', dif: 'Extrema', base: 6500 },
  { p: 'MISTERIO', dif: 'Extrema', base: 6500 },
  { p: 'LENDARIO', dif: 'Extrema', base: 6500 },
  { p: 'GUARDIAO', dif: 'Extrema', base: 6500 },
  { p: 'EQUILIBRIO', dif: 'Mítica', base: 8500 },
  { p: 'LABIRINTO', dif: 'Mítica', base: 8500 }
];

const ANAGRAMAS_ATIVOS = new Map();
const SORTEIOS_ATIVOS = new Map();

async function comandoPescaSorteio({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo || '*';
  const db = lerDb();
  if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
  const u = db[remetente];

  // 1. PESCA NOTURNA (*pescar — cooldown 10 min)
  if (comando === 'pescar' || comando === 'pesca') {
    const cd = 10 * 60000;
    if (Date.now() - (u.ultimaPesca || 0) < cd) {
      const m = Math.ceil((cd - (Date.now() - u.ultimaPesca)) / 60000);
      return responder('🎣 Você já pescou no Lago Abissal! Volte em *' + m + ' min*.');
    }
    u.ultimaPesca = Date.now();
    const totalPeso = PEIXES.reduce((s, x) => s + x.peso, 0);
    let r = crypto.randomInt(0, totalPeso);
    let pEscolhido = PEIXES[0];
    for (const px of PEIXES) {
      if (r < px.peso) { pEscolhido = px; break; }
      r -= px.peso;
    }
    u.sangue = (u.sangue || 0) + pEscolhido.val;
    u.xp = (u.xp || 0) + pEscolhido.xp;
    salvarDb(db);
    return responder(
      '🎣🌊 *PESCA NO LAGO ABISSAL!*\n' +
      '🐟 *Você fisgou:* *' + pEscolhido.nome + '*\n' +
      '🩸 *Venda:* *+' + fmtNum(pEscolhido.val) + ' 🩸* | ⭐ *+' + pEscolhido.xp + ' XP*'
    );
  }

  // 2. ANAGRAMA RELÂMPAGO (30s com aviso ao terminar + recompensa por dificuldade/tempo)
  if (comando === 'anagrama' || comando === 'palavra') {
    const a = ANAGRAMAS_ATIVOS.get(from);
    const argChute = String(args[0] || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();

    if (comando === 'anagrama' && !argChute) {
      if (a && Date.now() < a.expira) {
        const rest = Math.max(1, Math.ceil((a.expira - Date.now()) / 1000));
        return responder('🔤 Já existe um anagrama ativo (*' + rest + 's* restantes)!\n👉 *' + a.emb + '*\nResponda com *' + p + 'palavra [resposta]* ou *' + p + 'anagrama [resposta]*!');
      }
      const item = PALAVRAS_ANAGRAMA[crypto.randomInt(0, PALAVRAS_ANAGRAMA.length)];
      let emb = item.p.split('').sort(() => Math.random() - 0.5).join(' ');
      if (emb.replace(/\s+/g, '') === item.p) emb = item.p.split('').reverse().join(' ');

      const timer = setTimeout(() => {
        const atual = ANAGRAMAS_ATIVOS.get(from);
        if (atual && atual.orig === item.p) {
          ANAGRAMAS_ATIVOS.delete(from);
          sock.sendMessage(from, {
            text: '⌛ *TEMPO ESGOTADO NO ANAGRAMA!*\n❌ Ninguém acertou a tempo. A palavra era: *' + item.p + '* (' + item.dif + ')'
          }).catch(() => {});
        }
      }, 30000);

      ANAGRAMAS_ATIVOS.set(from, { orig: item.p, dif: item.dif, base: item.base, emb, inicio: Date.now(), expira: Date.now() + 30000, timer });
      return responder(
        '🔤⚡ *ANAGRAMA RELÂMPAGO (30s)!*\n' +
        '📊 *Dificuldade:* *' + item.dif + '* (' + item.p.length + ' letras)\n\n' +
        '👉 *' + emb + '*\n\n' +
        'Responda com *' + p + 'palavra [resposta]* ou *' + p + 'anagrama [resposta]*!'
      );
    }

    if (!a || Date.now() > a.expira) {
      if (a?.timer) clearTimeout(a.timer);
      ANAGRAMAS_ATIVOS.delete(from);
      return responder('⏳ Nenhum anagrama ativo (ou o tempo acabou)! Inicie com *' + p + 'anagrama*.');
    }

    if (!argChute || argChute !== a.orig) {
      const rest = Math.max(1, Math.ceil((a.expira - Date.now()) / 1000));
      return responder('❌ Não é essa palavra! Ainda restam *' + rest + 's*!');
    }

    clearTimeout(a.timer);
    ANAGRAMAS_ATIVOS.delete(from);
    const segs = Math.max(1, Math.round((Date.now() - a.inicio) / 1000));
    const bonusVel = segs <= 8 ? 2000 : segs <= 15 ? 1000 : 300;
    const totalGanho = a.base + bonusVel;

    u.sangue = (u.sangue || 0) + totalGanho;
    u.xp = (u.xp || 0) + 150;
    salvarDb(db);

    return sock.sendMessage(from, {
      text:
        '🔤🎉 *ANAGRAMA DESEMBARALHADO!* (' + segs + 's)\n\n' +
        '👑 *Vencedor:* @' + remetente.split('@')[0] + '\n' +
        '📖 *Palavra:* *' + a.orig + '* _(' + a.dif + ')_\n' +
        '🩸 *Prêmio Base:* +' + fmtNum(a.base) + ' 🩸\n' +
        '⚡ *Bônus Velocidade:* +' + fmtNum(bonusVel) + ' 🩸\n' +
        '💰 *TOTAL GANHO:* *+' + fmtNum(totalGanho) + ' 🩸* e *+150 XP*!',
      mentions: [remetente]
    }, { quoted: msg });
  }

  // 3. SORTEIO RELÂMPAGO NO GRUPO (*sorteio [valor] [segundos] | *entrarsorteio)
  if (comando === 'sorteio' || comando === 'entrarsorteio') {
    if (comando === 'sorteio') {
      if (SORTEIOS_ATIVOS.has(from)) return responder('🎁 Já existe um sorteio aberto! Entre com *' + p + 'entrarsorteio*!');
      const val = parseValorAposta(args[0], u.sangue || 0);
      if (!val || val < 500 || (u.sangue || 0) < val) return responder('🩸 Use: *' + p + 'sorteio [valor] [segundos]* (mínimo 500 🩸)');
      const segs = Math.max(15, Math.min(180, parseInt(args[1], 10) || 30));

      u.sangue -= val;
      salvarDb(db);
      SORTEIOS_ATIVOS.set(from, { criador: remetente, premio: val, lista: [] });

      setTimeout(async () => {
        const s = SORTEIOS_ATIVOS.get(from);
        SORTEIOS_ATIVOS.delete(from);
        if (!s || !s.lista.length) {
          const dbR = lerDb();
          if (s?.criador && dbR[s.criador]) {
            dbR[s.criador].sangue = (dbR[s.criador].sangue || 0) + (s.premio || 0);
            salvarDb(dbR);
          }
          return sock.sendMessage(from, { text: '💨 *Sorteio cancelado* (ninguém participou). Valor devolvido ao criador!' }).catch(() => {});
        }
        const win = s.lista[crypto.randomInt(0, s.lista.length)];
        const dbW = lerDb();
        if (dbW[win]) dbW[win].sangue = (dbW[win].sangue || 0) + s.premio;
        salvarDb(dbW);
        await sock.sendMessage(from, {
          text: '🎉🎁 *RESULTADO DO SORTEIO!*\n👑 *Vencedor:* @' + win.split('@')[0] + '\n💰 *Prêmio:* *+' + fmtNum(s.premio) + ' 🩸*!',
          mentions: [win]
        }).catch(() => {});
      }, segs * 1000);

      return sock.sendMessage(from, {
        text:
          '🎁✨ *SORTEIO OFICIAL INICIADO POR @' + remetente.split('@')[0] + '!*\n' +
          '💰 *Prêmio:* *' + fmtNum(val) + ' 🩸* | ⏱️ *Tempo:* *' + segs + 's*\n' +
          '👉 Digite *' + p + 'entrarsorteio* para participar grátis!',
        mentions: [remetente]
      }, { quoted: msg });
    }

    const s = SORTEIOS_ATIVOS.get(from);
    if (!s) return responder('ℹ️ Nenhum sorteio ativo no momento!');
    if (s.lista.includes(remetente)) return responder('✅ Você já está participando deste sorteio!');
    s.lista.push(remetente);
    return responder('🎟️ Participação confirmada no sorteio! (*' + s.lista.length + ' participante(s)*)');
  }

  return false;
}

module.exports = { comandoPescaSorteio };
