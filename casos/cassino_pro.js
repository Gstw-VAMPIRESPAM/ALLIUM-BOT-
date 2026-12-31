const { lerDbRapido: _lerCache, salvarDbRapido: _salvarCache } = require("./cache_db");
const { tentarDispararCartinhaAuto, BUFFS_GRUPO_TIGRE } = require("./pets_habilidades");
const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const { fmtNum, parseValorAposta, BUFFS_GLOBAIS, ehDonoOuBot } = require('./parser_apostas');
const { comandoRoletaPro } = require('./roleta_pro');
const { TABELA_NIVEL_PET } = require('./familiares_dados');
const caminhoDb = './dados/usuarios.json';
const caminhoClas = './dados/clas.json';

function lerDb() { return lerDbRapido(); }
function salvarDb(db) { salvarDbRapido(db); }
function lerClas() { return fs.existsSync(caminhoClas) ? JSON.parse(fs.readFileSync(caminhoClas)) : {}; }

function calcularBonusJogador(user) {
  const agora = Date.now();
  let sorteExtra = 0, jackpotExtra = 0, lucroExtraPct = 0;
  const ativos = [];

  if (BUFFS_GLOBAIS.sorte?.expira > agora) { sorteExtra += BUFFS_GLOBAIS.sorte.pct || 0; ativos.push('🍀 Evento +' + BUFFS_GLOBAIS.sorte.pct + '%'); }
  if (BUFFS_GLOBAIS.jackpot?.expira > agora) { jackpotExtra += BUFFS_GLOBAIS.jackpot.pct || 0; ativos.push('🐯 Cartinha Global +' + BUFFS_GLOBAIS.jackpot.pct + '%'); }
  if ((user.buffTigrinhoAte || 0) > agora) { jackpotExtra += 80; ativos.push('🐯 Cartinha Pessoal +80%'); }
  if (user.buffTrevoAte > agora) { sorteExtra += user.buffTrevoPct || 15; ativos.push('🍀 Trevo'); }
  if (user.buffTaroAte > agora) { sorteExtra += user.buffTaroPct || 15; ativos.push('🔮 Tarô'); }
  if (user.luaCheiaPetAte > agora) { sorteExtra += 20; ativos.push('🌕 Lua Cheia'); }
  if (user.profissao === '3') { sorteExtra += 8; ativos.push('🎰 Mestre Cassino'); } if ((user.buffPermSorte || 0) > 0) { sorteExtra += user.buffPermSorte; ativos.push('🍀 Leilão +' + user.buffPermSorte + '%'); } if ((user.buffPermLucro || 0) > 0) { lucroExtraPct += user.buffPermLucro; ativos.push('💰 Leilão +' + user.buffPermLucro + '%'); }

  if (user.cla) {
    const meuCla = lerClas()[user.cla.toLowerCase()];
    if (meuCla?.buffAte > agora) { sorteExtra += 10; lucroExtraPct += 15; ativos.push('🏰 Ritual Clã'); }
  }

  const eq = Array.isArray(user.petsEquipados) ? user.petsEquipados : [];
  for (const pt of eq) {
    const st = TABELA_NIVEL_PET[pt.nivel] || TABELA_NIVEL_PET[1];
    sorteExtra += (st.sorte || 0);
    lucroExtraPct += (st.lucro || 0);
  }
  if (eq.some(x => x.id === 'dragao')) lucroExtraPct += 15;
  if (eq.some(x => x.id === 'ceifador')) lucroExtraPct += 20;

  return { sorteExtra, jackpotExtra, lucroExtraPct, ativos };
}

function registrarResultadoJogo(user, { venceu, jackpot }) {
  user.totalApostas = Number(user.totalApostas || 0) + 1;
  if (!venceu) {
    user.vitoriasSeguidas = 0; user.jackpotsSeguidos = 0;
    user.derrotasSeguidas = Number(user.derrotasSeguidas || 0) + 1;
    if (user.derrotasSeguidas > Number(user.maxDerrotasSeguidas || 0)) user.maxDerrotasSeguidas = user.derrotasSeguidas;
    return;
  }
  user.derrotasSeguidas = 0;
  const _hj = new Date().toISOString().slice(0, 10);
  if (user.vitDiaData !== _hj) { user.vitDiaData = _hj; user.vitoriasDia = 0; }
  user.vitoriasDia = (user.vitoriasDia || 0) + 1;
  if (jackpot) {
    user.vitoriasSeguidas = 0;
    user.jackpotsSeguidos = Number(user.jackpotsSeguidos || 0) + 1;
    user.totalJackpots = Number(user.totalJackpots || 0) + 1;
    if (user.jackpotsSeguidos > Number(user.maxJackpotsSeguidos || 0)) user.maxJackpotsSeguidos = user.jackpotsSeguidos;
  } else {
    user.jackpotsSeguidos = 0;
    user.vitoriasSeguidas = Number(user.vitoriasSeguidas || 0) + 1;
    if (user.vitoriasSeguidas > Number(user.maxVitoriasSeguidas || 0)) user.maxVitoriasSeguidas = user.vitoriasSeguidas;
  }
}

function barraTermometro(num) {
  const pos = Math.min(9, Math.max(0, Math.floor((num - 1) / 10)));
  let b = '';
  for (let i = 0; i < 10; i++) b += i === pos ? '🎯' : (i === 0 ? '🔥' : (i <= 4 ? '🟢' : '⬛'));
  return '[' + b + ']';
}

async function comandoCassinoPro({ sock, from, remetente, msg, comando, args, responder }) {
  if (await comandoRoletaPro({ from, remetente, msg, comando, args, responder })) return true;
  const p = config.prefixo;

  if (comando === 'conceder' || comando === 'remover') {
    if (!ehDonoOuBot(msg, remetente)) return responder('🔱 *Acesso Negado!* Apenas o Dono ou o próprio Bot.');
    const db = lerDb();
    const alvo = msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || msg?.message?.extendedTextMessage?.contextInfo?.participant || remetente;
    if (!db[alvo]) db[alvo] = { nome: 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
    const valStr = args.find(a => !a.startsWith('@'));
    const saldoAlvo = db[alvo].sangue || 0;
    const quantia = comando === 'remover' ? parseValorAposta(valStr, saldoAlvo) : parseValorAposta(valStr, 1e24);
    if (!quantia || quantia <= 0) return responder('🔱 Use: *' + p + comando + ' @usuario [quantia, %, fração ou tudo]*');

    if (comando === 'conceder') {
      db[alvo].sangue = saldoAlvo + quantia;
      salvarDb(db);
      return sock.sendMessage(from, { text: '🔱 *SANGUE CONCEDIDO!*\n👤 *Para:* @' + alvo.split('@')[0] + '\n🩸 *Quantia:* *+' + fmtNum(quantia) + ' 🩸*\n🏦 *Saldo:* *' + fmtNum(db[alvo].sangue) + ' 🩸*', mentions: [alvo] }, { quoted: msg });
    }
    const removido = Math.min(saldoAlvo, quantia);
    db[alvo].sangue = Math.max(0, saldoAlvo - removido);
    salvarDb(db);
    return sock.sendMessage(from, { text: '🔱 *SANGUE REMOVIDO!*\n👤 *Alvo:* @' + alvo.split('@')[0] + '\n🩸 *Removido:* *-' + fmtNum(removido) + ' 🩸*\n🏦 *Saldo:* *' + fmtNum(db[alvo].sangue) + ' 🩸*', mentions: [alvo] }, { quoted: msg });
  }

  if (comando === 'buffsorte' || comando === 'buffjackpot') {
    if (!ehDonoOuBot(msg, remetente)) return responder('🔱 Comando exclusivo do Dono!');
    const mins = Math.max(1, Math.min(180, parseInt(args[0], 10) || 10));
    const pct = Math.max(1, Math.min(100, parseInt(String(args[1] || '25').replace('%', ''), 10) || 25));
    const durMs = mins * 60000;
    if (comando === 'buffsorte') {
      BUFFS_GLOBAIS.sorte = { pct, expira: Date.now() + durMs };
      if (global._tmBuffSorte) clearTimeout(global._tmBuffSorte);
      global._tmBuffSorte = setTimeout(() => sock.sendMessage(from, { text: '⏰🍀 *O Evento Global de Sorte (+' + pct + '%) encerrou!*' }).catch(() => {}), durMs);
      return responder('🍀 *EVENTO GLOBAL DE SORTE!* +' + pct + '% por ' + mins + ' min!');
    }
    BUFFS_GLOBAIS.jackpot = { pct, expira: Date.now() + durMs };
    if (global._tmBuffJackpot) clearTimeout(global._tmBuffJackpot);
    global._tmBuffJackpot = setTimeout(() => sock.sendMessage(from, { text: '⏰🎰 *O Evento Global de Jackpot (+' + pct + '%) encerrou!*' }).catch(() => {}), durMs);
    return responder('🎰 *EVENTO GLOBAL DE JACKPOT!* +' + pct + '% por ' + mins + ' min!');
  }
  if (comando === 'apostar') {
    const db = lerDb();
    if (!db[remetente]) { db[remetente] = { nome: 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] }; salvarDb(db); }
    const user = db[remetente];
    const saldo = Number(user.sangue || 0);
    if (!args[0]) {
      return responder('🎲 *APOSTA CARMESIM (1 a 100)*\n• *1–2:* 🌌 Jackpot Ancestral (*12x*)\n• *3–6:* 🔥 Jackpot Carmesim (*6x*)\n• *7–46:* 🎰 Vitória (*2x*)\n• *47–100:* 💀 Derrota\n\n👉 Use: *' + p + 'apostar [valor, %, ½, ¾ ou tudo]*');
    }
    const aposta = parseValorAposta(args[0], saldo);
    if (!aposta || aposta < 10) return responder('⚠️ *Aposta mínima:* *10 🩸*! (Seu saldo: *' + fmtNum(saldo) + ' 🩸*)');
    if (aposta > saldo) return responder('❌ *Saldo insuficiente!* Você apostou *' + fmtNum(aposta) + ' 🩸*, mas tem *' + fmtNum(saldo) + ' 🩸*.');
    if (false) {
      return responder('🎲 *APOSTA CARMESIM (1 a 100)*\n• *1–2:* 🌌 Jackpot Ancestral (*12x*)\n• *3–6:* 🔥 Jackpot Carmesim (*6x*)\n• *7–46:* 🎰 Vitória (*2x*)\n• *47–100:* 💀 Derrota\n\n👉 Use: *' + p + 'apostar [valor, %, ½, ¾ ou tudo]*');
    }

    const bonus = calcularBonusJogador(user);
    let itemUsado = '';
    if ((user.candelabros || 0) > 0) { user.candelabros -= 1; bonus.jackpotExtra += 20; itemUsado = '🕯️ Candelabro'; }
    else if ((user.trevos || 0) > 0) { user.trevos -= 1; bonus.sorteExtra += 15; itemUsado = '🍀 Trevo'; }

    const limAnc = Math.min(5, 2 + Math.floor(bonus.jackpotExtra / 15));
    const limCar = Math.min(11, 6 + Math.floor(bonus.jackpotExtra / 8));
    const limWin = Math.min(62, 46 + Math.floor(bonus.sorteExtra * 0.22));

    const num = crypto.randomInt(1, 101);
    const term = barraTermometro(num);
    const buffsLinha = [itemUsado, ...bonus.ativos].filter(Boolean).join(' • ');

    if (num <= limAnc) {
      const lucro = Math.floor(aposta * 11 * (1 + bonus.lucroExtraPct / 100));
      user.sangue += lucro;
      registrarResultadoJogo(user, { venceu: true, jackpot: true });
      salvarDb(db);
      const _avT = tentarDispararCartinhaAuto(remetente, from, user); return responder(_avT + '\n🎲 ━━━「 *APOSTA CARMESIM* 」━━━ 🎲\n\n🎯 *Dado:* *[ ' + String(num).padStart(2, '0') + ' / 100 ]* (1–' + limAnc + ')\n' + term + '\n\n🌌 *JACKPOT ANCESTRAL (12x)!!*\n🩸 *Apostado:* ' + fmtNum(aposta) + ' 🩸\n💰 *Lucro:* *+' + fmtNum(lucro) + ' 🩸*\n🏦 *Saldo:* *' + fmtNum(user.sangue) + ' 🩸*\n' + (buffsLinha ? '✨ _' + buffsLinha + '_\n' : '') + '📊 *Sequência:* 🎰 ' + user.jackpotsSeguidos + 'x Jackpot');
    }

    if (num <= limCar) {
      const lucro = Math.floor(aposta * 5 * (1 + bonus.lucroExtraPct / 100));
      user.sangue += lucro;
      registrarResultadoJogo(user, { venceu: true, jackpot: true });
      salvarDb(db);
      return responder('🎲 ━━━「 *APOSTA CARMESIM* 」━━━ 🎲\n\n🎯 *Dado:* *[ ' + String(num).padStart(2, '0') + ' / 100 ]* (' + (limAnc + 1) + '–' + limCar + ')\n' + term + '\n\n🔥 *JACKPOT CARMESIM (6x)!!*\n🩸 *Apostado:* ' + fmtNum(aposta) + ' 🩸\n💰 *Lucro:* *+' + fmtNum(lucro) + ' 🩸*\n🏦 *Saldo:* *' + fmtNum(user.sangue) + ' 🩸*\n' + (buffsLinha ? '✨ _' + buffsLinha + '_\n' : '') + '📊 *Sequência:* 🎰 ' + user.jackpotsSeguidos + 'x Jackpot');
    }

    if (num <= limWin) {
      const lucro = Math.floor(aposta * (1 + bonus.lucroExtraPct / 100));
      user.sangue += lucro;
      registrarResultadoJogo(user, { venceu: true, jackpot: false });
      salvarDb(db);
      return responder('🎲 ━━━「 *APOSTA CARMESIM* 」━━━ 🎲\n\n🎯 *Dado:* *[ ' + String(num).padStart(2, '0') + ' / 100 ]* (' + (limCar + 1) + '–' + limWin + ')\n' + term + '\n\n🎰 *VITÓRIA (2x)!*\n🩸 *Apostado:* ' + fmtNum(aposta) + ' 🩸\n💰 *Lucro:* *+' + fmtNum(lucro) + ' 🩸*\n🏦 *Saldo:* *' + fmtNum(user.sangue) + ' 🩸*\n' + (buffsLinha ? '✨ _' + buffsLinha + '_\n' : '') + '📊 *Sequência:* 🔥 ' + user.vitoriasSeguidas + 'x Vitória(s)');
    }

    let perdaReal = aposta, extraDerrota = '';
    if ((user.pactos || 0) > 0) {
      user.pactos -= 1;
      const dev = Math.floor(aposta * 0.5);
      perdaReal -= dev;
      extraDerrota += '\n📜 *Pacto de Sangue* devolveu *+' + fmtNum(dev) + ' 🩸*!';
    }
    const eq = Array.isArray(user.petsEquipados) ? user.petsEquipados : [];
    if (eq.some(x => x.id === 'banshee')) {
      const rec = Math.floor(perdaReal * 0.15);
      perdaReal -= rec;
      extraDerrota += '\n👻 *Banshee* recuperou *+' + fmtNum(rec) + ' 🩸*!';
    }
    user.sangue = Math.max(0, saldo - perdaReal);
    if (user.sangue === 0) {
      user.vezesZerado = (user.vezesZerado || 0) + 1;
      if ((user.elixires || 0) > 0) {
        user.elixires -= 1;
        user.sangue = Math.max(500, Math.floor(saldo * 0.25));
        extraDerrota += '\n🧪 *Elixir da Imortalidade* salvou seu saldo (*' + fmtNum(user.sangue) + ' 🩸*)!';
      }
    }
    registrarResultadoJogo(user, { venceu: false, jackpot: false });
    salvarDb(db);
    return responder('🎲 ━━━「 *APOSTA CARMESIM* 」━━━ 🎲\n\n🎯 *Dado:* *[ ' + String(num).padStart(2, '0') + ' / 100 ]* (' + (limWin + 1) + '–100)\n' + term + '\n\n💀 *DERROTA!*\n🩸 *Perdeu:* *-' + fmtNum(perdaReal) + ' 🩸*' + extraDerrota + '\n🏦 *Saldo:* *' + fmtNum(user.sangue) + ' 🩸*\n' + (buffsLinha ? '✨ _' + buffsLinha + '_\n' : '') + '📊 *Sequência:* 💀 ' + user.derrotasSeguidas + 'x Derrota(s)');
  }

  if (comando === 'doar' || comando === 'transferir') {
    const db = lerDb();
    if (!db[remetente]) { db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] }; salvarDb(db); }
    const user = db[remetente];
    const ctxD = msg?.message?.extendedTextMessage?.contextInfo;
    const rawAlvo = ctxD?.mentionedJid?.[0] || ctxD?.participant;
    if (!rawAlvo) return responder('🤝 Marque ou responda um jogador! Ex: *' + p + 'doar @u 50%*');
    const alvoNum = rawAlvo.split(':')[0].split('@')[0];
    const alvo = db[rawAlvo] ? rawAlvo : (Object.keys(db).find(k => k.split(':')[0].split('@')[0] === alvoNum) || rawAlvo);
    if (alvo === remetente) return responder('❌ Você não pode doar para si mesmo!');
    if (!db[alvo]) db[alvo] = { nome: 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
    const valStr = args.find(a => !a.startsWith('@'));
    const quantia = parseValorAposta(valStr, Number(user.sangue || 0));
    if (!quantia || quantia < 1) return responder('❌ Informe um valor válido! Ex: *' + p + 'doar @u 500* ou *50%*');
    if (quantia > Number(user.sangue || 0)) return responder('❌ *Saldo insuficiente!* Você tem *' + fmtNum(user.sangue || 0) + ' 🩸*.');
    user.sangue = Number(user.sangue || 0) - quantia;
    db[alvo].sangue = Number(db[alvo].sangue || 0) + quantia;
    user.doacoesFeitas = (user.doacoesFeitas || 0) + 1;
    salvarDb(db);
    return sock.sendMessage(from, { text: '🤝 *TRANSFERÊNCIA REALIZADA!*\n👤 *Para:* @' + alvo.split('@')[0] + '\n🩸 *Valor:* *' + fmtNum(quantia) + ' 🩸*\n🏦 *Seu saldo:* *' + fmtNum(user.sangue) + ' 🩸*', mentions: [alvo] }, { quoted: msg });
  }

  if (['slots', 'slot', 'cniquel', 'cassino'].includes(comando)) {
    const db = lerDb();
    if (!db[remetente]) { db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] }; salvarDb(db); }
    const user = db[remetente];
    const saldo = Number(user.sangue || 0);
    if (!args[0]) {
      return responder('🎰 *CAÇA-NÍQUEL DAS TREVAS*\n• 👑👑👑 ➔ *25x* | 💎💎💎 ➔ *10x*\n• 🩸🩸🩸 / 🦇🦇🦇 ➔ *4x* | ⚰️⚰️⚰️ / 🧄🧄🧄 ➔ *2.5x*\n• *Dupla central* ➔ *1.35x*\n\n👉 Use: *' + p + 'slots [valor, %, ½, ¾ ou tudo]*');
    }
    const aposta = parseValorAposta(args[0], saldo);
    if (!aposta || aposta < 10) return responder('⚠️ *Aposta mínima:* *10 🩸*! (Seu saldo: *' + fmtNum(saldo) + ' 🩸*)');
    if (aposta > saldo) return responder('❌ *Saldo insuficiente!* Você apostou *' + fmtNum(aposta) + ' 🩸*, mas tem *' + fmtNum(saldo) + ' 🩸*.');
    if (false) {
      return responder('🎰 *CAÇA-NÍQUEL DAS TREVAS*\n• 👑👑👑 ➔ *25x* | 💎💎💎 ➔ *10x*\n• 🩸🩸🩸 / 🦇🦇🦇 ➔ *4x* | ⚰️⚰️⚰️ / 🧄🧄🧄 ➔ *2.5x*\n• *Dupla central* ➔ *1.35x*\n\n👉 Use: *' + p + 'slots [valor, %, ½, ¾ ou tudo]*');
    }

    const bonus = calcularBonusJogador(user);
    let cSup = 0.005 + (bonus.jackpotExtra / 1200);
    let cJack = 0.015 + (bonus.jackpotExtra / 600);
    let cTrioA = 0.045 + (bonus.sorteExtra / 500);
    let cTrioB = 0.055 + (bonus.sorteExtra / 450);
    let cDup = 0.22 + (bonus.sorteExtra / 300);

    let itemUsado = '';
    if ((user.candelabros || 0) > 0) { user.candelabros -= 1; cSup += 0.007; cJack += 0.02; itemUsado = '🕯️ Candelabro'; }
    else if ((user.trevos || 0) > 0) { user.trevos -= 1; cTrioA += 0.03; cDup += 0.06; itemUsado = '🍀 Trevo'; }

    const simbAll = ['🩸', '🦇', '⚰️', '🧄', '💎', '👑'];
    const randSimb = (exc = []) => { const f = simbAll.filter(x => !exc.includes(x)); return f[crypto.randomInt(0, f.length)]; };
    const roll = Math.random();
    let m1, m2, m3, mult = 0, titulo = '💀 *NADA COMBINOU!*', ehJackpot = false;

    if (roll < cSup) { m1 = m2 = m3 = '👑'; mult = 25; ehJackpot = true; titulo = '🌌 *JACKPOT SUPREMO (25x)!!*'; }
    else if (roll < cSup + cJack) { m1 = m2 = m3 = '💎'; mult = 10; ehJackpot = true; titulo = '🔥 *JACKPOT CARMESIM (10x)!!*'; }
    else if (roll < cSup + cJack + cTrioA) { m1 = m2 = m3 = ['🩸', '🦇'][crypto.randomInt(0, 2)]; mult = 4; titulo = '🩸 *TRIO VAMPÍRICO (4x)!*'; }
    else if (roll < cSup + cJack + cTrioA + cTrioB) { m1 = m2 = m3 = ['⚰️', '🧄'][crypto.randomInt(0, 2)]; mult = 2.5; titulo = '⚰️ *TRIO SOMBRIO (2.5x)!*'; }
    else if (roll < cSup + cJack + cTrioA + cTrioB + cDup) {
      const s = ['🩸', '🦇', '⚰️', '🧄', '💎'][crypto.randomInt(0, 5)];
      const outro = randSimb([s]);
      if (crypto.randomInt(0, 2) === 0) { m1 = s; m2 = s; m3 = outro; } else { m1 = outro; m2 = s; m3 = s; }
      mult = 1.35; titulo = '✨ *DUPLA PREMIADA (1.35x)!*';
    } else { m1 = randSimb(); m2 = randSimb([m1]); m3 = randSimb([m1, m2]); }

    const visor = '🎰 ━━「 *CAÇA-NÍQUEL DAS TREVAS* 」━━ 🎰\n\n       ┃ ' + randSimb() + ' ┃ ' + randSimb() + ' ┃ ' + randSimb() + ' ┃\n   ▶  ┃ ' + m1 + ' ┃ ' + m2 + ' ┃ ' + m3 + ' ┃  ◀\n       ┃ ' + randSimb() + ' ┃ ' + randSimb() + ' ┃ ' + randSimb() + ' ┃\n\n';
    const buffsLinha = [itemUsado, ...bonus.ativos].filter(Boolean).join(' • ');

    if (mult > 0) {
      const lucroBase = Math.floor(aposta * mult) - aposta;
      const lucroFinal = Math.floor(lucroBase * (1 + bonus.lucroExtraPct / 100));
      user.sangue = saldo + lucroFinal;
      registrarResultadoJogo(user, { venceu: true, jackpot: ehJackpot });
      salvarDb(db);
      return responder(visor + titulo + '\n🩸 *Apostado:* ' + fmtNum(aposta) + ' 🩸\n💰 *Lucro:* *+' + fmtNum(lucroFinal) + ' 🩸*\n🏦 *Saldo:* *' + fmtNum(user.sangue) + ' 🩸*\n' + (buffsLinha ? '✨ _' + buffsLinha + '_\n' : '') + '📊 *Sequência:* 🔥 ' + user.vitoriasSeguidas + 'x | 🎰 ' + user.jackpotsSeguidos + 'x');
    }

    let perdaReal = aposta, extraPerda = '';
    if ((user.pactos || 0) > 0) { user.pactos -= 1; const dev = Math.floor(aposta * 0.5); perdaReal -= dev; extraPerda += '\n📜 *Pacto de Sangue* devolveu *+' + fmtNum(dev) + ' 🩸*!'; }
    const eq = Array.isArray(user.petsEquipados) ? user.petsEquipados : [];
    if (eq.some(x => x.id === 'banshee')) { const rec = Math.floor(perdaReal * 0.15); perdaReal -= rec; extraPerda += '\n👻 *Banshee* recuperou *+' + fmtNum(rec) + ' 🩸*!'; }
    user.sangue = Math.max(0, saldo - perdaReal);
    if (user.sangue === 0) user.vezesZerado = (user.vezesZerado || 0) + 1;
    registrarResultadoJogo(user, { venceu: false, jackpot: false });
    salvarDb(db);
return responder(visor + titulo + '\n🩸 Perdeu: -' + fmtNum(perdaReal) + ' 🩸' + extraPerda + '\n🏦 Saldo: ' + fmtNum(user.sangue) + ' 🩸\n' + (buffsLinha ? '✨ ' + buffsLinha + '\n' : '') + '📊 Derrotas seguidas: 💀 ' + user.derrotasSeguidas + 'x');
}
return false;
}
module.exports = { comandoCassinoPro };
