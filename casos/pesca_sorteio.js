const { lerDbRapido: _lerCache, salvarDbRapido: _salvarCache } = require("./cache_db");
const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const { fmtNum, parseValorAposta } = require('./parser_apostas');
const caminhoDb = './dados/usuarios.json';

function lerDb() { return lerDbRapido(); }
function salvarDb(db) { salvarDbRapido(db); }

const PEIXES = [
  { nome: '🐟 Sardinha das Trevas', val: 4500, xp: 40, peso: 22 },
  { nome: '🦀 Caranguejo de Osso', val: 8000, xp: 55, peso: 18 },
  { nome: '🐠 Carpa Carmesim', val: 14000, xp: 80, peso: 15 },
  { nome: '🦑 Lula Espectral', val: 24000, xp: 110, peso: 12 },
  { nome: '🐡 Baiacu Venenoso', val: 35000, xp: 140, peso: 10 },
  { nome: '🐍 Enguia Elétrica Abissal', val: 52000, xp: 180, peso: 8 },
  { nome: '🐊 Jacaré de Obsidiana', val: 78000, xp: 240, peso: 6 },
  { nome: '🦈 Tubarão Fantasma', val: 120000, xp: 320, peso: 4.5 },
  { nome: '🐋 Baleia Esqueleto', val: 185000, xp: 450, peso: 3 },
  { nome: '🐙 Kraken Jovem', val: 290000, xp: 600, peso: 2 },
  { nome: '🧜‍♂️ Tritão Amaldiçoado', val: 450000, xp: 800, peso: 1.5 },
  { nome: '🐉 Leviatã Ancestral (MÍTICO)', val: 750000, xp: 1200, peso: 1 },
  { nome: '🌊 Serpente de Midgard (LENDÁRIO)', val: 1400000, xp: 2000, peso: 0.6 },
  { nome: '👁️ Olho do Abismo (DIVINO)', val: 2800000, xp: 3500, peso: 0.3 },
  { nome: '👑 Cthulhu: Terror Primordial (OCULTO)', val: 6000000, xp: 6000, peso: 0.1 }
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
      if (['pescar', 'pesca', 'rankpesca', 'toppesca'].includes(comando)) {
    const semAtual = Math.floor(Date.now() / (7 * 86400000));
    if (comando === 'rankpesca' || comando === 'toppesca') {
      const topP = Object.entries(db)
        .filter(([, x]) => x.pescaSem === semAtual && (x.maiorPeixeKg || 0) > 0)
        .sort((a, b) => (b[1].maiorPeixeKg || 0) - (a[1].maiorPeixeKg || 0))
        .slice(0, 7);
      if (!topP.length) return responder('🎣 Nenhum recorde de pesca registrado nesta semana ainda! Use *' + p + 'pescar*.');
      const linhas = topP.map(([jid, x], i) => '*' + (i + 1) + 'º* ' + (x.nome || 'Vampiro') + ' (@' + jid.split('@')[0] + ') — *' + String(x.maiorPeixeKg.toFixed(1)).replace('.', ',') + ' kg* (' + x.maiorPeixeNome + ')').join('\n');
      return sock.sendMessage(from, { text: '🏆🎣 *RANKING SEMANAL DE PESCA*\n\n' + linhas, mentions: topP.map(x => x[0]) }, { quoted: msg });
    }
    const { lerCfgRapido } = require("./cache_db"); const _cP = lerCfgRapido(); const _stP = remetente.includes(config.numeroDono) || remetente.includes(config.lidDono) || (_cP.subdonos || []).includes(remetente); const cd = _stP ? 15000 : 45 * 60000; if (Date.now() - (u.ultimaPesca || 0) < cd) { const _msP = cd - (Date.now() - u.ultimaPesca); const _tP = _msP < 60000 ? Math.ceil(_msP / 1000) + " seg" : Math.ceil(_msP / 60000) + " min"; return responder("🎣 Você já pescou! Volte em *" + _tP + "*."); }
    u.ultimaPesca = Date.now();
    if (crypto.randomInt(1, 101) <= 25) {
      salvarDb(db);
      const falhas = ['🥾 Uma bota velha furada!', '🌿 Só algas enroscadas no anzol!', '💨 O peixe arrebentou a linha e fugiu!'];
      return responder('🎣 *PESCA FRACASSADA!* ' + falhas[crypto.randomInt(0, falhas.length)] + ' (0 🩸)');
    }
    const totalPeso = Math.round(PEIXES.reduce((s, x) => s + x.peso * 100, 0));
    let r = crypto.randomInt(0, totalPeso) / 100;
    let pEscolhido = PEIXES[0];
    for (const px of PEIXES) { if (r < px.peso) { pEscolhido = px; break; } r -= px.peso; }
    const fatorTam = crypto.randomInt(55, 221) / 100;
    const kgNum = Number((Math.max(1, Math.round(Math.pow(pEscolhido.val / 1000, 0.72) * 2)) * fatorTam).toFixed(1));
    if (u.pescaSem !== semAtual || kgNum > (u.maiorPeixeKg || 0)) {
      u.pescaSem = semAtual; u.maiorPeixeKg = kgNum; u.maiorPeixeNome = pEscolhido.nome;
    }
    const ganhoPeixe = Math.floor((pEscolhido.val * 0.65) * fatorTam * (1 + Math.min(80, u.nivel || 1) * 0.04));
    const xpPeixe = Math.round((pEscolhido.xp * 0.7) * fatorTam);
    u.sangue = (u.sangue || 0) + ganhoPeixe;
    u.xp = (u.xp || 0) + xpPeixe;
    salvarDb(db);
    return responder('🎣🌊 *PESCA NO LAGO ABISSAL!*\n🐟 *Criatura:* *' + pEscolhido.nome + '*\n⚖️ *Peso:* *' + String(kgNum).replace('.', ',') + ' kg* (*' + fatorTam.toFixed(2) + 'x*)\n🩸 *Venda:* *+' + fmtNum(ganhoPeixe) + ' 🩸* | ⭐ *+' + xpPeixe + ' XP*\n🏆 _Ranking semanal: *' + p + 'rankpesca*_');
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
