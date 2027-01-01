const { verificarConquistasUsuario } = require('./conquistas_titulos');
const crypto = require('crypto');
const config = require('../config');
const { fmtNum, parseValorAposta } = require('./parser_apostas');
const { VARAS_PESCA, VARA_GRAMA, initPescaUser } = require('./pesca_loja');
const { PEIXES_COMPLETOS, getMundoPesca, calcularProfundidade, fmtPesoPesca } = require('./pesca_mundo');
const { lerDbRapido, salvarDbRapido } = require('./cache_db');

const SORTEIOS_ATIVOS = new Map();

function posRankingPesca(db, semAtual, jid) {
  const ord = Object.entries(db)
    .filter(([, x]) => x.pescaSem === semAtual && (x.maiorPeixeKg || 0) > 0)
    .sort((a, b) => (b[1].maiorPeixeKg || 0) - (a[1].maiorPeixeKg || 0));
  const idx = ord.findIndex(([id]) => id === jid);
  return idx >= 0 ? idx + 1 : null;
}

async function comandoPescaSorteio({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo || '*';
  const db = lerDbRapido();
  if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
  const u = db[remetente];
  if (msg?.pushName && msg.pushName !== 'Usuário') u.nome = msg.pushName;

  if (['pescar', 'pesca', 'rankpesca', 'toppesca', 'listapeixes'].includes(comando)) {
    const semAtual = Math.floor(Date.now() / (7 * 86400000));

    if (comando === 'listapeixes') {
      const gruposRar = {};
      for (const px of PEIXES_COMPLETOS) {
        if (!gruposRar[px.rar]) gruposRar[px.rar] = [];
        gruposRar[px.rar].push(`${px.nome} (${fmtNum(px.val)} 🩸)`);
      }
      const txtR = Object.entries(gruposRar).map(([r, l]) => `*${r} (${l.length})*\n${l.slice(0, 6).join(', ')}${l.length > 6 ? ` ... (+${l.length - 6})` : ''}`).join('\n\n');
      return responder(`📖🐟 *BESTIÁRIO AQUÁTICO (${PEIXES_COMPLETOS.length} ESPÉCIES)*\n\n${txtR}\n\n👉 _Veja suas capturas em *${p}albumpesca*!_`);
    }

    if (comando === 'rankpesca' || comando === 'toppesca') {
      const topP = Object.entries(db)
        .filter(([, x]) => x.pescaSem === semAtual && (x.maiorPeixeKg || 0) > 0)
        .sort((a, b) => (b[1].maiorPeixeKg || 0) - (a[1].maiorPeixeKg || 0))
        .slice(0, 10);
      if (!topP.length) return responder(`🎣 Nenhum recorde semanal ainda! Use *${p}pescar*.`);
      const linhas = topP.map(([jid, x], i) => `*${i + 1}º* *${x.nome || jid.split('@')[0]}* — *${fmtPesoPesca(x.maiorPeixeKg)}* (${x.maiorPeixeNome})`).join('\n');
      return responder(`🏆🎣 *RANKING SEMANAL DE PESCA (TOP 10)*\n\n${linhas}`);
    }

    const cdAtivo = u.pescaCdAte || ((u.ultimaPesca || 0) + 10000);
    if (Date.now() < cdAtivo) {
      const segs = Math.ceil((cdAtivo - Date.now()) / 1000);
      return responder(`🎣 Aguarde *${segs}s* para lançar a linha novamente!`);
    }
    u.ultimaPesca = Date.now();
    u.pescaCdAte = Date.now() + 10000;

    const gear = initPescaUser(u);
    const varaAtual = gear.vara ? (Object.values(VARAS_PESCA).find(v => v.id === gear.vara) || VARA_GRAMA) : VARA_GRAMA;
    const ehVaraGrama = varaAtual.id === 'grama';
    const mundo = getMundoPesca();
    const { metros, zona } = calcularProfundidade(varaAtual, gear);

    const temLuxo = (gear.iscasLuxo || 0) > 0;
    const temIsca = !temLuxo && (gear.iscas || 0) > 0;
    if (temLuxo) gear.iscasLuxo -= 1;
    else if (temIsca) gear.iscas -= 1;

    // Rolagem 1 a 100:
    // 1..10 (10%) = Mandi
    // 11..15 (5%) = Bota
    // 16..20 (5%) = Enroscar em algas
    // 21..25 (5%) = Quebrar a linha
    // 26..30 (5%) = Peixe pegou a isca e fugiu
    // 31..100 (70%) = Pesca bem-sucedida!
    const rollEvento = crypto.randomInt(1, 101);

    // 10% Mandi (com cooldown acumulativo por ferroadas!)
    if (rollEvento <= 10) {
      u.totalMandis = (u.totalMandis || 0) + 1;
      u.totalPescas = (u.totalPescas || 0) + 1;
      u.mandiStreakCd = (u.mandiStreakCd || 0) + 1;
      const extraMandiSegs = u.mandiStreakCd * 5;
      u.sangue = Math.max(0, (u.sangue || 0) - 100);
      u.pescaCdAte = Date.now() + 10000 + (extraMandiSegs * 1000);

      let detalheAnzol = 'e levou ferroada!';
      if (gear.anzol && !gear.rede) {
        gear.anzol = false;
        detalheAnzol = 'e *perdeu seu Anzol Dourado 🪝*!';
      } else if (gear.rede) {
        detalheAnzol = 'mas sua *Rede de Malha Fina 🕸️* salvou seu anzol!';
      }
      const alertasMandi = verificarConquistasUsuario(u, db);
      salvarDbRapido(db);
      const txtM = alertasMandi.length ? '\n\n' + alertasMandi.join('\n') : '';
      return responder(
        `🐟⚡ *FERROADA DE MANDI!!* _(${u.mandiStreakCd}ª ferroada acumulada)_\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `Você pescou um *Mandi* (${metros}m) ${detalheAnzol}\n` +
        `🩸 *Prejuízo:* *-100 🩸* | ⏳ *Cooldown Acumulado:* *+${extraMandiSegs}s* _(10s + ${extraMandiSegs}s)_` + txtM
      );
    }

    // 5% Bota
    if (rollEvento <= 15) {
      salvarDbRapido(db);
      return responder(`🥾 *PESCA FRACASSADA (5%):* Você puxou uma *bota velha encharcada* a *${metros}m*! (0 🩸)`);
    }
    // 5% Algas
    if (rollEvento <= 20) {
      salvarDbRapido(db);
      return responder(`🌿 *PESCA FRACASSADA (5%):* Seu anzol *enroscou em algas densas* a *${metros}m*! (0 🩸)`);
    }
    // 5% Quebrar a linha
    if (rollEvento <= 25) {
      let msgL = '💨 *LINHA ESTOURADA (5%):* A linha arrebentou a *' + metros + 'm* e o peixe escapou!';
      if (gear.linha) {
        gear.linha = false;
        msgL = '🧵💥 *LINHA DE AÇO QUEBRADA (5%):* A tensão a *' + metros + 'm* arrebentou sua *Linha de Aço*!';
      }
      salvarDbRapido(db);
      return responder(msgL);
    }
    // 5% Peixe pegou a isca e fugiu
    if (rollEvento <= 30) {
      salvarDbRapido(db);
      return responder(`🐟💨 *ESCAPOU COM A ISCA (5%):* Um peixe mordeu a isca a *${metros}m* e fugiu levando tudo! (0 🩸)`);
    }

    // 70% Sucesso! Primeiro checa Debuff exclusivo da Vara de Grama (Carpa-Come-Grama: 14% quando usando Vara de Grama)
    if (ehVaraGrama && crypto.randomInt(1, 101) <= 14) {
      u.sangue = Math.max(0, (u.sangue || 0) - 500);
      u.pescaCdAte = Date.now() + 70000; // 10s base + 60s debuff
      u.totalPescas = (u.totalPescas || 0) + 1;
      salvarDbRapido(db);
      return responder(
        `🌱🐟 *ARMADILHA DA GRAMA!!*\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `Você pegou uma *Carpa Come-Grama* e perdeu sua *Vara de Grama*!\n` +
        `⏳ *Cooldown:* *+60s* | 🩸 *Prejuízo:* *-500 🩸*`
      );
    }

    // Sorteio ponderado pela profundidade: raridades menores nunca zeram, apenas diminuem de peso no fundo!
    const multRar = (1 + (varaAtual.raridade || 0) + (gear.anzol ? 0.25 : 0) + (temIsca ? 0.20 : 0) + (temLuxo ? 0.55 : 0)) * mundo.bRar * mundo.evento.multRar;
    const pesosAjustados = PEIXES_COMPLETOS.map(px => {
      const distTier = Math.abs(px.tier - zona.tierIdeal);
      const fatorProf = px.tier < zona.tierIdeal
        ? Math.max(0.18, 1 - distTier * 0.14) // Raridades baixas diminuem no fundo, mas nunca chegam a 0!
        : (px.tier === zona.tierIdeal ? 1.8 * multRar : Math.max(0.05, (1 / Math.pow(distTier + 1, 1.35)) * multRar));
      return Math.max(0.01, px.peso * fatorProf);
    });

    const somaPesos = pesosAjustados.reduce((s, w) => s + w, 0);
    let r = Math.random() * somaPesos;
    let pEscolhido = PEIXES_COMPLETOS[0];
    for (let i = 0; i < PEIXES_COMPLETOS.length; i++) {
      if (r < pesosAjustados[i]) { pEscolhido = PEIXES_COMPLETOS[i]; break; }
      r -= pesosAjustados[i];
    }

    // Debuff do Peixe-Boi Amazônico com Vara de Grama ou Vara de Madeira!
    if (pEscolhido.nome.includes('Peixe-Boi') && (varaAtual.id === 'grama' || varaAtual.id === 'madeira')) {
      const nomeVaraComida = varaAtual.nome;
      gear.vara = null;
      u.pescaCdAte = Date.now() + 55000; // 10s + 45s
      u.totalPescas = (u.totalPescas || 0) + 1;
      salvarDbRapido(db);
      return responder(
        `🐂🌿 *VARA DEVORADA!!*\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `Você fisgou um *Peixe-Boi Amazônico* a *${metros}m*, mas ele devorou sua *${nomeVaraComida}* inteira e ela quebrou!\n` +
        `⏳ *Cooldown:* *+45s* _(Voltou para Vara de Grama 🌱)_`
      );
    }

    const rankAntes = posRankingPesca(db, semAtual, remetente);

    const lev = (u.petsEquipados || []).find(x => x.id === 'leviata');
    const multPet = lev ? 1.35 : 1;
    const multChumbo = (gear.chumbo ? 1.30 : 1) * (u.profissao === '5' ? 1.30 : 1);
    const fatorTam = (crypto.randomInt(70, 210) / 100) * zona.multPeso * mundo.bPeso * mundo.evento.multPeso * multChumbo * multPet;
    const kgNum = Number((pEscolhido.kgBase * fatorTam).toFixed(1));

    let ehNovoRecorde = false;
    if (u.pescaSem !== semAtual || kgNum > (u.maiorPeixeKg || 0)) {
      u.pescaSem = semAtual;
      u.maiorPeixeKg = kgNum;
      u.maiorPeixeNome = pEscolhido.nome;
      ehNovoRecorde = true;
    }

    const rankDepois = posRankingPesca(db, semAtual, remetente);
    let alertaRank = '';
    if (rankDepois && (!rankAntes || rankDepois < rankAntes)) {
      alertaRank = `\n🏆📈 *SUBIU NO RANKING:* Agora você é *#${rankDepois}º* no *${p}rankpesca*!`;
    }

    const multCarretel = gear.carretel ? 1.25 : 1;
    const ganhoPeixe = Math.floor(pEscolhido.val * zona.multVal * mundo.evento.multVal * multChumbo * multCarretel * multPet * (1 + Math.min(60, u.nivel || 1) * 0.02));
    const xpPeixe = Math.round(pEscolhido.xp * zona.multVal * (gear.carretel ? 1.15 : 1) * 0.6);

    u.sangue = (u.sangue || 0) + ganhoPeixe;
    u.xp = (u.xp || 0) + xpPeixe;
    u.totalPescas = (u.totalPescas || 0) + 1;
    u.mandiStreakCd = 0; // Pesca bem-sucedida reseta o acúmulo de ferroadas de Mandi


    if (!u.albumPesca) u.albumPesca = {};
    const regAlb = u.albumPesca[pEscolhido.nome] || { maxKg: 0, qtd: 0 };
    u.albumPesca[pEscolhido.nome] = { maxKg: Math.max(regAlb.maxKg, kgNum), qtd: regAlb.qtd + 1 };

    let avisoQuebra = '';
    if (varaAtual.quebra > 0) {
      const chQuebra = Math.max(0.01, varaAtual.quebra - (gear.linha ? 0.20 : 0));
      if (Math.random() < chQuebra) {
        u.pescaGear = { vara: null, linha: false, anzol: false, chumbo: false, carretel: false, sonar: false, rede: false, iscas: gear.iscas || 0, iscasLuxo: gear.iscasLuxo || 0 };
        avisoQuebra = `\n💥⚠️ *SUA ${varaAtual.nome.toUpperCase()} QUEBROU!* Voltou para a *Vara de Grama 🌱*.`;
      }
    }

    const alertasSec = verificarConquistasUsuario(u, db);
    salvarDbRapido(db);
    const txtAlertas = alertasSec.length ? '\n' + alertasSec.join('\n') : '';

    return responder(
      `🎣🌊 *EXPEDIÇÃO DE PESCA*\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `📍 *Zona:* ${zona.nome} (*${fmtNum(metros)}m*) • *${zona.multVal}x*\n` +
      `🕒 *Hora Local:* ${mundo.horaStr} — ${mundo.periodo}\n` +
      `🌦️ *Clima:* *${mundo.evento.nome}*\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `🐟 *Criatura:* *${pEscolhido.nome}*\n` +
      `💎 *Raridade:* *${pEscolhido.rar}*\n` +
      `⚖️ *Peso:* *${fmtPesoPesca(kgNum)}*${ehNovoRecorde ? ' _(Recorde Pessoal!)_' : ''}\n` +
      `🩸 *Venda:* *+${fmtNum(ganhoPeixe)} 🩸* | ⭐ *+${fmtNum(xpPeixe)} XP*\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `🪄 *Vara:* ${varaAtual.nome} | 📖 *${p}albumpesca* | 🏆 *${p}rankpesca*` +
      alertaRank + avisoQuebra + txtAlertas
    );
  }

  if (comando === 'sorteio' || comando === 'entrarsorteio') {
    if (comando === 'sorteio') {
      if (SORTEIOS_ATIVOS.has(from)) return responder(`🎁 Já existe um sorteio aberto! Entre com *${p}entrarsorteio*!`);
      const val = parseValorAposta(args[0], u.sangue || 0);
      if (!val || val < 500 || (u.sangue || 0) < val) return responder(`🩸 Use: *${p}sorteio [valor] [segundos]* (mínimo 500 🩸)`);
      const segs = Math.max(15, Math.min(180, parseInt(args[1], 10) || 30));
      u.sangue -= val; salvarDbRapido(db);
      SORTEIOS_ATIVOS.set(from, { criador: remetente, premio: val, lista: [] });
      setTimeout(async () => {
        const s = SORTEIOS_ATIVOS.get(from); SORTEIOS_ATIVOS.delete(from);
        if (!s || !s.lista.length) {
          const dbR = lerDbRapido();
          if (s?.criador && dbR[s.criador]) { dbR[s.criador].sangue = (dbR[s.criador].sangue || 0) + (s.premio || 0); salvarDbRapido(dbR); }
          return sock.sendMessage(from, { text: '💨 *Sorteio cancelado* (ninguém participou). Valor devolvido!' }).catch(() => {});
        }
        const win = s.lista[crypto.randomInt(0, s.lista.length)];
        const dbW = lerDbRapido();
        if (dbW[win]) dbW[win].sangue = (dbW[win].sangue || 0) + s.premio;
        salvarDbRapido(dbW);
        await sock.sendMessage(from, { text: `🎉🎁 *VENCEDOR DO SORTEIO:* @${win.split('@')[0]} (*+${fmtNum(s.premio)} 🩸*)!`, mentions: [win] }).catch(() => {});
      }, segs * 1000);
      return sock.sendMessage(from, { text: `🎁✨ *SORTEIO INICIADO POR @${remetente.split('@')[0]}!*\n💰 *Prêmio:* *${fmtNum(val)} 🩸* (${segs}s)\n👉 Digite *${p}entrarsorteio*!`, mentions: [remetente] }, { quoted: msg });
    }
    const s = SORTEIOS_ATIVOS.get(from);
    if (!s) return responder('ℹ️ Nenhum sorteio ativo!');
    if (s.lista.includes(remetente)) return responder('✅ Você já está participando!');
    s.lista.push(remetente);
    return responder(`🎟️ Confirmado! (*${s.lista.length} participante(s)*)`);
  }
  return false;
}
module.exports = { comandoPescaSorteio };
