const { lerDbRapido: _lerCache, salvarDbRapido: _salvarCache } = require("./cache_db");
const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const { fmtNum, parseValorAposta } = require('./parser_apostas');
const { CATALOGO_HABS, lerDb, salvarDb } = require('./habilidades_anime');

const TORNEIOS = new Map();
const DESAFIOS_MAT = new Map();

async function comandoTorneioBounty({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo || '*';

  // ==========================================================
  // 1. TORNEIO MATA-MATA (*torneio [aposta] | *entrartorneio)
  // ==========================================================
  if (comando === 'torneio' || comando === 'entrartorneio') {
    const db = lerDb();
    if (!db[remetente]) return responder('❌ Crie seu perfil primeiro!');
    const u = db[remetente];

    if (comando === 'torneio') {
      if (TORNEIOS.has(from)) return responder('🏆 Já existe um torneio aberto! Entre com *' + p + 'entrartorneio*.');
      const aposta = parseValorAposta(args[0], u.sangue || 0) || 10000;
      if (aposta < 500 || (u.sangue || 0) < aposta) return responder('🩸 Aposta mínima de *500 🩸* (ou saldo insuficiente)!');
      u.sangue -= aposta;
      salvarDb(db);

      TORNEIOS.set(from, { aposta, inscritos: [remetente] });

      setTimeout(async () => {
        const t = TORNEIOS.get(from);
        TORNEIOS.delete(from);
        if (!t || t.inscritos.length < 2) {
          const dbR = lerDb();
          if (t?.inscritos?.[0] && dbR[t.inscritos[0]]) {
            dbR[t.inscritos[0]].sangue = (dbR[t.inscritos[0]].sangue || 0) + (t.aposta || 0);
            salvarDb(dbR);
          }
          return sock.sendMessage(from, { text: '⚠️ *Torneio cancelado* (mínimo de 2 lutadores). Inscrição devolvida!' }).catch(() => {});
        }

        const dbT = lerDb();
        let vivos = [...t.inscritos].sort(() => Math.random() - 0.5);
        let log = '🏆 *CHAVE DO TORNEIO DE ANIME (' + vivos.length + ' LUTADORES)*\n\n';

        while (vivos.length > 1) {
          const prox = [];
          for (let i = 0; i < vivos.length; i += 2) {
            if (!vivos[i + 1]) { prox.push(vivos[i]); continue; }
            const a = vivos[i], b = vivos[i + 1];
            const poderA = (dbT[a]?.habilidades?.length || 1) * 120 + crypto.randomInt(100, 600);
            const poderB = (dbT[b]?.habilidades?.length || 1) * 120 + crypto.randomInt(100, 600);
            const win = poderA >= poderB ? a : b;
            const golpeId = (dbT[win]?.habilidades || [])[0];
            const golpeNome = CATALOGO_HABS[golpeId]?.nome || 'Golpe Especial';
            prox.push(win);
            log += '⚔️ @' + a.split('@')[0] + ' vs @' + b.split('@')[0] + ' ➔ *@' + win.split('@')[0] + '* venceu (' + golpeNome + ')!\n';
          }
          vivos = prox;
        }

        const campeao = vivos[0];
        const pote = t.aposta * t.inscritos.length;
        if (dbT[campeao]) {
          dbT[campeao].sangue = (dbT[campeao].sangue || 0) + pote;
          dbT[campeao].vitoriasPvp = (dbT[campeao].vitoriasPvp || 0) + 1;
        }
        salvarDb(dbT);

        await sock.sendMessage(from, {
          text: log + '\n👑 *CAMPEÃO DO TORNEIO:* @' + campeao.split('@')[0] + '\n💰 *Prêmio Total:* *+' + fmtNum(pote) + ' 🩸*!',
          mentions: t.inscritos
        }).catch(() => {});
      }, 45000);

      return sock.sendMessage(from, {
        text:
          '🏆 *TORNEIO MATA-MATA DE ANIME ABERTO!*\n' +
          '💰 *Entrada:* *' + fmtNum(aposta) + ' 🩸* | ⏱️ *Início:* 45 segundos\n' +
          '👉 Entre agora com *' + p + 'entrartorneio*!',
        mentions: [remetente]
      }, { quoted: msg });
    }

    const t = TORNEIOS.get(from);
    if (!t) return responder('ℹ️ Nenhum torneio aberto. Crie com *' + p + 'torneio [valor]*!');
    if (t.inscritos.includes(remetente)) return responder('✅ Você já está inscrito!');
    if (t.inscritos.length >= 8) return responder('⚠️ Limite de 8 lutadores atingido!');
    if ((u.sangue || 0) < t.aposta) return responder('🩸 Precisa de *' + fmtNum(t.aposta) + ' 🩸* para entrar!');

    u.sangue -= t.aposta;
    t.inscritos.push(remetente);
    salvarDb(db);
    return responder('⚔️ Inscrito no torneio! (*' + t.inscritos.length + '/8* | Pote atual: *' + fmtNum(t.aposta * t.inscritos.length) + ' 🩸*)');
  }

  // ==========================================================
  // 2. DESAFIO RELÂMPAGO DE CÁLCULO (*desafio | *resp [num])
  // ==========================================================
  if (comando === 'desafio' || comando === 'resp') {
    if (comando === 'desafio') {
      const a = crypto.randomInt(12, 65);
      const b = crypto.randomInt(11, 49);
      const c = crypto.randomInt(5, 30);
      const respCerta = a * b + c;
      DESAFIOS_MAT.set(from, { resp: respCerta, expira: Date.now() + 15000 });
      return responder('🧠⚡ *DESAFIO RELÂMPAGO (15s)!*\nQuanto é: *' + a + ' × ' + b + ' + ' + c + '* ?\n👉 Responda rápido com *' + p + 'resp [resultado]*!');
    }

    const d = DESAFIOS_MAT.get(from);
    if (!d || Date.now() > d.expira) {
      DESAFIOS_MAT.delete(from);
      return responder('⏳ Tempo esgotado ou nenhum desafio ativo!');
    }
    const chute = parseInt(args[0], 10);
    if (chute !== d.resp) return responder('❌ Incorreto! Tente novamente antes que o tempo acabe!');

    DESAFIOS_MAT.delete(from);
    const premio = crypto.randomInt(1, 6) * 1000;
    const db = lerDb();
    if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
    db[remetente].sangue = (db[remetente].sangue || 0) + premio;
    salvarDb(db);
    return sock.sendMessage(from, {
      text: '🧠🎉 @' + remetente.split('@')[0] + ' acertou (*' + d.resp + '*) e ganhou *+' + fmtNum(premio) + ' 🩸*!',
      mentions: [remetente]
    }, { quoted: msg });
  }

  // ==========================================================
  // 3. CABEÇA A PRÊMIO (*recompensa @usuario [valor] | *procurados)
  // ==========================================================
  if (comando === 'recompensa' || comando === 'procurados') {
    const db = lerDb();
    if (comando === 'procurados') {
      const lista = Object.entries(db)
        .filter(([, u]) => (u.bounty || 0) > 0)
        .sort((a, b) => (b[1].bounty || 0) - (a[1].bounty || 0))
        .slice(0, 8);
      if (!lista.length) return responder('📜 Nenhuma cabeça a prêmio no momento! Coloque com *' + p + 'recompensa @usuario [valor]*.');
      let txt = '☠️ *MURAL DE PROCURADOS (CABEÇA A PRÊMIO)*\n\n';
      lista.forEach(([jid, u], i) => {
        txt += '*' + (i + 1) + 'º* @' + jid.split('@')[0] + ' ➔ *' + fmtNum(u.bounty) + ' 🩸*\n';
      });
      txt += '\n👉 _Nocauteie (0 HP) um procurado com *' + p + 'atacar* para resgatar o prêmio!_';
      return sock.sendMessage(from, { text: txt, mentions: lista.map(x => x[0]) }, { quoted: msg });
    }

    const alvo = msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || msg?.message?.extendedTextMessage?.contextInfo?.participant;
    const valStr = args.find(a => !a.startsWith('@'));
    const u = db[remetente];
    if (!u) return responder('❌ Crie seu perfil primeiro!');
    const val = parseValorAposta(valStr, u.sangue || 0);
    if (!alvo || alvo === remetente || !val || val < 1000 || (u.sangue || 0) < val) {
      return responder('☠️ Use: *' + p + 'recompensa @usuario [valor]* (mínimo 1.000 🩸)');
    }
    if (!db[alvo]) db[alvo] = { nome: 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
    u.sangue -= val;
    db[alvo].bounty = (db[alvo].bounty || 0) + val;
    salvarDb(db);
    return sock.sendMessage(from, {
      text: '☠️💰 *RECOMPENSA PELA CABEÇA!* @' + remetente.split('@')[0] + ' colocou *+' + fmtNum(val) + ' 🩸* pela cabeça de @' + alvo.split('@')[0] + '!\n🏆 *Prêmio acumulado:* *' + fmtNum(db[alvo].bounty) + ' 🩸* (Nocauteie com *' + p + 'atacar* para resgatar!)',
      mentions: [remetente, alvo]
    }, { quoted: msg });
  }

  return false;
}

module.exports = { comandoTorneioBounty };
