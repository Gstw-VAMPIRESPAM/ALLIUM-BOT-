const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const { fmtNum, parseValorAposta, ehDonoOuBot } = require('./parser_apostas');
const caminhoDb = './dados/usuarios.json';
const caminhoCod = './dados/codigos.json';

function lerDb() { return fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {}; }
function salvarDb(db) { fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2)); }

const SORTEIOS_ATIVOS = new Map();
const XP_CHAT_GRUPOS = new Set();

async function comandoNovasIdeias({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo;

  // 1. *bau — Baú Misterioso grátis a cada 4 horas (Comum, Raro, Épico, Lendário)
  if (comando === 'bau' || comando === 'caixamisteriosa') {
    const db = lerDb();
    if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
    const u = db[remetente];
    const cd = 4 * 3600000;
    if (Date.now() - (u.ultimoBau || 0) < cd) {
      const m = Math.ceil((cd - (Date.now() - u.ultimoBau)) / 60000);
      return responder('⏳ Seu próximo *Baú Misterioso* abre em *' + m + ' minutos*!');
    }
    u.ultimoBau = Date.now();
    const r = Math.random();
    let rar = '⚪ Comum', premio = crypto.randomInt(300, 900);
    if (r < 0.05) { rar = '🟡 LENDÁRIO'; premio = crypto.randomInt(15000, 35000); }
    else if (r < 0.20) { rar = '🟣 ÉPICO'; premio = crypto.randomInt(4000, 9000); }
    else if (r < 0.50) { rar = '🔵 RARO'; premio = crypto.randomInt(1200, 2800); }
    u.sangue = (u.sangue || 0) + premio;
    salvarDb(db);
    return responder('🧰 *BAÚ MISTERIOSO ABERTO!*\n✨ *Raridade:* *' + rar + '*\n🩸 *Recompensa:* *+' + fmtNum(premio) + ' 🩸*\n🏦 *Saldo:* *' + fmtNum(u.sangue) + ' 🩸*');
  }

  // 2. XP automático por conversa quando *xpchat estiver ativo
  if (XP_CHAT_GRUPOS.has(from) && !comando && remetente) {
    try {
      const db = lerDb();
      const u = db[remetente];
      if (u) {
        u.xp = (u.xp || 0) + 15;
        if (u.xp >= (u.nivel || 1) * 120) {
          u.xp = 0;
          u.nivel = (u.nivel || 1) + 1;
          const bonus = u.nivel * 500;
          u.sangue = (u.sangue || 0) + bonus;
          salvarDb(db);
          await sock.sendMessage(from, {
            text: '⬆️ *LEVEL UP NO CHAT!* @' + remetente.split('@')[0] + ' subiu para o *Nível ' + u.nivel + '* e ganhou *+' + fmtNum(bonus) + ' 🩸*!',
            mentions: [remetente]
          });
        } else salvarDb(db);
      }
    } catch {}
    return false;
  }

  if (comando === 'xpchat') {
    if (XP_CHAT_GRUPOS.has(from)) {
      XP_CHAT_GRUPOS.delete(from);
      return responder('💤 *XP por conversa DESATIVADO* neste chat.');
    }
    XP_CHAT_GRUPOS.add(from);
    return responder('⚡ *XP por conversa ATIVADO!* Cada Level-Up dá *+500 🩸 × Nível*!');
  }

  // 3. *criarcodigo e *resgatarcodigo
  if (comando === 'criarcodigo') {
    if (!ehDonoOuBot(msg, remetente)) return responder('🔱 Comando exclusivo do Dono!');
    const cod = String(args[0] || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const val = parseValorAposta(args[1], 1e24);
    const usos = Math.min(500, Math.max(1, parseInt(args[2], 10) || 1));
    if (!cod || !val) return responder('🎟️ Use: *' + p + 'criarcodigo [CODIGO] [valor] [usos]*');
    const dbCod = fs.existsSync(caminhoCod) ? JSON.parse(fs.readFileSync(caminhoCod)) : {};
    dbCod[cod] = { valor: val, usosRestantes: usos, resgatadosPor: [] };
    fs.writeFileSync(caminhoCod, JSON.stringify(dbCod, null, 2));
    return responder('🎟️ *CÓDIGO CRIADO:* `' + cod + '` (*' + fmtNum(val) + ' 🩸* | ' + usos + ' usos)');
  }

  if (comando === 'resgatarcodigo' || comando === 'codigo' || comando === 'resgatarcode') {
    const cod = String(args[0] || '').toUpperCase().trim();
    if (!cod) return responder('🎟️ Digite o código! Ex: *' + p + 'resgatarcodigo SANGUEVIP*');
    const dbCod = fs.existsSync(caminhoCod) ? JSON.parse(fs.readFileSync(caminhoCod)) : {};
    const item = dbCod[cod];
    if (!item || item.usosRestantes <= 0) return responder('❌ Código inválido ou esgotado!');
    if (item.resgatadosPor.includes(remetente)) return responder('⚠️ Você já resgatou este código!');
    const db = lerDb();
    if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
    db[remetente].sangue = (db[remetente].sangue || 0) + item.valor;
    item.usosRestantes -= 1;
    item.resgatadosPor.push(remetente);
    salvarDb(db);
    fs.writeFileSync(caminhoCod, JSON.stringify(dbCod, null, 2));
    return responder('🎉 *CÓDIGO RESGATADO!* Ganhou *+' + fmtNum(item.valor) + ' 🩸*!');
  }

  // 4. *sorteio e *participar
  if (comando === 'sorteio') {
    if (!ehDonoOuBot(msg, remetente)) return responder('🔱 Apenas o Dono pode abrir sorteio!');
    const mins = Math.min(60, Math.max(1, parseInt(args[0], 10) || 2));
    const premio = parseValorAposta(args[1], 1e24);
    if (!premio) return responder('🎁 Use: *' + p + 'sorteio [minutos] [prêmio]*');
    const participantes = new Set();
    SORTEIOS_ATIVOS.set(from, { premio, participantes });
    setTimeout(async () => {
      const s = SORTEIOS_ATIVOS.get(from);
      if (!s) return;
      SORTEIOS_ATIVOS.delete(from);
      const lista = [...s.participantes];
      if (!lista.length) return sock.sendMessage(from, { text: '🎁 *SORTEIO ENCERRADO!* Ninguém participou.' }).catch(() => {});
      const ganhador = lista[crypto.randomInt(0, lista.length)];
      const db = lerDb();
      if (!db[ganhador]) db[ganhador] = { nome: 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
      db[ganhador].sangue = (db[ganhador].sangue || 0) + s.premio;
      salvarDb(db);
      await sock.sendMessage(from, { text: '🎊 *VENCEDOR DO SORTEIO:* @' + ganhador.split('@')[0] + ' (*+' + fmtNum(s.premio) + ' 🩸*)!', mentions: [ganhador] }).catch(() => {});
    }, mins * 60000);
    return responder('🎁 *SORTEIO ABERTO!* Prêmio: *' + fmtNum(premio) + ' 🩸* (' + mins + ' min)\n👉 Digite *' + p + 'participar*!');
  }

  if (comando === 'participar') {
    const s = SORTEIOS_ATIVOS.get(from);
    if (!s) return responder('ℹ️ Nenhum sorteio ativo.');
    if (s.participantes.has(remetente)) return responder('✅ Já está participando!');
    s.participantes.add(remetente);
    return responder('🎟️ *Confirmado!* (' + s.participantes.size + ' participantes)');
  }

  return false;
}

module.exports = { comandoNovasIdeias };
