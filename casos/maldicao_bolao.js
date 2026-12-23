const fs = require('fs');
const config = require('../config');
const { fmtNum, parseValorAposta, ehDonoOuBot } = require('./parser_apostas');
const caminhoDb = './dados/usuarios.json';

function lerDb() { return fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {}; }
function salvarDb(db) { fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2)); }

const BOLOES_ATIVOS = new Map();

async function comandoMaldicaoBolao({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo || '*';
  const db = lerDb();
  if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
  const u = db[remetente];

  // 1. *extrato — Patrimônio Total Consolidado
  if (comando === 'extrato' || comando === 'patrimonio') {
    const cart = u.sangue || 0;
    const cofre = u.cofrePessoal || 0;
    const inv = u.investido || 0;
    const total = cart + cofre + inv;
    return responder(
      '📊 *EXTRATO PATRIMONIAL COMPLETO*\n\n' +
      '👛 *Carteira Livre:* *' + fmtNum(cart) + ' 🩸*\n' +
      '🔐 *Cofre Blindado:* *' + fmtNum(cofre) + ' 🩸*\n' +
      '🏦 *Banco Carmesim (+12%/h):* *' + fmtNum(inv) + ' 🩸*\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      '💎 *PATRIMÔNIO TOTAL:* *' + fmtNum(total) + ' 🩸*'
    );
  }

  // 2. *amaldicoar @usuario | *purificar
  if (comando === 'amaldicoar' || comando === 'purificar') {
    if (comando === 'purificar') {
      if (!u.amaldicoadoAte || Date.now() > u.amaldicoadoAte) return responder('✨ Você não está sob nenhuma maldição no momento!');
      if ((u.sangue || 0) < 25000) return responder('🩸 Purificar uma maldição custa *25.000 🩸*!');
      u.sangue -= 25000;
      u.amaldicoadoAte = 0;
      salvarDb(db);
      return responder('✨🕯️ *MALDIÇÃO PURIFICADA!* Sua aura sombria foi restaurada!');
    }

    const alvo = msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || msg?.message?.extendedTextMessage?.contextInfo?.participant;
    if (!alvo || alvo === remetente) return responder('🔮 Marque um alvo! Ex: *' + p + 'amaldicoar @usuario* (custa 50.000 🩸)');
    if ((u.sangue || 0) < 50000) return responder('🩸 Lançar uma maldição custa *50.000 🩸*!');
    if (!db[alvo]) db[alvo] = { nome: 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };

    u.sangue -= 50000;
    db[alvo].amaldicoadoAte = Date.now() + 10 * 60000;
    salvarDb(db);
    return sock.sendMessage(from, {
      text: '🔮💀 *MALDIÇÃO LANÇADA!* @' + remetente.split('@')[0] + ' amaldiçoou @' + alvo.split('@')[0] + ' por *10 minutos*!\n👉 Use *' + p + 'purificar* (25.000 🩸) para quebrar o feitiço!',
      mentions: [remetente, alvo]
    }, { quoted: msg });
  }

  // 3. *bolao [pergunta] | *votarbolao [sim/nao] [valor] | *encerrarbolao [sim/nao]
  if (['bolao', 'votarbolao', 'encerrarbolao'].includes(comando)) {
    if (comando === 'bolao') {
      const b = BOLOES_ATIVOS.get(from);
      const pergunta = args.join(' ').trim();
      if (!pergunta) {
        if (!b) return responder('📊 Nenhum bolão aberto! O Dono pode abrir com *' + p + 'bolao [pergunta]* (ex: *' + p + 'bolao Flamengo ganha hoje?*)');
        return responder(
          '📊 *BOLÃO ATIVO:* _"' + b.pergunta + '"_\n\n' +
          '✅ *Pote SIM:* *' + fmtNum(b.totalSim) + ' 🩸* (' + Object.keys(b.sim).length + ' aposta(s))\n' +
          '❌ *Pote NÃO:* *' + fmtNum(b.totalNao) + ' 🩸* (' + Object.keys(b.nao).length + ' aposta(s))\n\n' +
          '👉 Aposte com *' + p + 'votarbolao sim [valor]* ou *' + p + 'votarbolao nao [valor]*!'
        );
      }
      if (!ehDonoOuBot(msg, remetente)) return responder('🔱 Apenas o Dono pode abrir um novo bolão!');
      if (b) return responder('⚠️ Já existe um bolão ativo! Encerre com *' + p + 'encerrarbolao sim* ou *nao*.');
      BOLOES_ATIVOS.set(from, { pergunta, sim: {}, nao: {}, totalSim: 0, totalNao: 0 });
      return responder(
        '📊🔥 *NOVO BOLÃO ABERTO NO GRUPO!*\n\n' +
        '❓ *Evento:* _"' + pergunta + '"_\n\n' +
        '👉 Aposte agora com *' + p + 'votarbolao sim [valor/%]* ou *' + p + 'votarbolao nao [valor/%]*!'
      );
    }

    const b = BOLOES_ATIVOS.get(from);
    if (!b) return responder('ℹ️ Nenhum bolão aberto neste grupo!');

    if (comando === 'votarbolao') {
      const lado = String(args[0] || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (!['sim', 'nao'].includes(lado)) return responder('⚠️ Escolha *sim* ou *nao*! Ex: *' + p + 'votarbolao sim 50000*');
      const val = parseValorAposta(args[1], u.sangue || 0);
      if (!val || val < 100 || (u.sangue || 0) < val) return responder('🩸 Valor inválido ou saldo insuficiente!');

      u.sangue -= val;
      if (lado === 'sim') {
        b.sim[remetente] = (b.sim[remetente] || 0) + val;
        b.totalSim += val;
      } else {
        b.nao[remetente] = (b.nao[remetente] || 0) + val;
        b.totalNao += val;
      }
      salvarDb(db);
      return responder('✅ Apostou *' + fmtNum(val) + ' 🩸* no *' + lado.toUpperCase() + '*!\n📊 Pote SIM: *' + fmtNum(b.totalSim) + ' 🩸* | Pote NÃO: *' + fmtNum(b.totalNao) + ' 🩸*');
    }

    if (comando === 'encerrarbolao') {
      if (!ehDonoOuBot(msg, remetente)) return responder('🔱 Apenas o Dono pode encerrar o bolão!');
      const res = String(args[0] || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (!['sim', 'nao'].includes(res)) return responder('⚠️ Informe o resultado: *' + p + 'encerrarbolao sim* ou *nao*');

      BOLOES_ATIVOS.delete(from);
      const poteTotal = b.totalSim + b.totalNao;
      const ganhadores = res === 'sim' ? b.sim : b.nao;
      const poteVencedor = res === 'sim' ? b.totalSim : b.totalNao;

      if (!poteVencedor || !Object.keys(ganhadores).length) {
        return responder('📊 *BOLÃO ENCERRADO (' + res.toUpperCase() + ')!* Ninguém apostou no lado vencedor.');
      }

      let listaTxt = '';
      for (const [jid, apostado] of Object.entries(ganhadores)) {
        const premio = Math.floor((apostado / poteVencedor) * poteTotal);
        if (db[jid]) db[jid].sangue = (db[jid].sangue || 0) + premio;
        listaTxt += '• @' + jid.split('@')[0] + ' ➔ *+' + fmtNum(premio) + ' 🩸*\n';
      }
      salvarDb(db);

      return sock.sendMessage(from, {
        text:
          '🏆📊 *BOLÃO ENCERRADO! RESULTADO: ' + res.toUpperCase() + '*\n' +
          '💰 *Pote Distribuído:* *' + fmtNum(poteTotal) + ' 🩸*\n\n' +
          '*Vencedores:*\n' + listaTxt,
        mentions: Object.keys(ganhadores)
      }, { quoted: msg });
    }
  }

  return false;
}

module.exports = { comandoMaldicaoBolao };
