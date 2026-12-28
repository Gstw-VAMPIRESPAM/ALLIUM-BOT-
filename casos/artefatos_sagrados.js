const fs = require('fs');
const config = require('../config');
const { fmtNum, parseValorAposta, ehDonoOuBot } = require('./parser_apostas');
const caminhoDb = './dados/usuarios.json';
const caminhoPrecos = './dados/precos_artefatos.json';

function lerDb() { return fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {}; }
function salvarDb(db) { fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2)); }

function lerPrecos() {
  const padrao = {
    cruz: 50000,
    crucifixo: 150000,
    terco: 350000,
    tomo: 120000,
    espelho: 250000
  };
  if (!fs.existsSync(caminhoPrecos)) return padrao;
  return { ...padrao, ...JSON.parse(fs.readFileSync(caminhoPrecos)) };
}
function salvarPrecos(pr) { fs.writeFileSync(caminhoPrecos, JSON.stringify(pr, null, 2)); }

async function comandoArtefatosSagrados({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo || '*';
  const db = lerDb();
  if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
  const u = db[remetente];
  const precos = lerPrecos();

  // 1. Dono altera o preço de qualquer artefato (*precoitem [nome] [valor])
  if (comando === 'precoitem') {
    if (!ehDonoOuBot(msg, remetente)) return responder('🔱 Comando exclusivo do Dono!');
    const item = String(args[0] || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const val = parseValorAposta(args[1], 1e24);
    if (!['cruz', 'crucifixo', 'terco', 'tomo', 'espelho'].includes(item) || !val || val < 100) {
      return responder(
        '🏷️ *TABELA DE PREÇOS DOS ARTEFATOS:*\n' +
        '• Cruz: *' + fmtNum(precos.cruz) + ' 🩸*\n' +
        '• Crucifixo: *' + fmtNum(precos.crucifixo) + ' 🩸*\n' +
        '• Terço: *' + fmtNum(precos.terco) + ' 🩸*\n' +
        '• Tomo: *' + fmtNum(precos.tomo) + ' 🩸*\n' +
        '• Espelho: *' + fmtNum(precos.espelho) + ' 🩸*\n\n' +
        '👉 Alterar: *' + p + 'precoitem [cruz|crucifixo|terco|tomo|espelho] [valor]*'
      );
    }
    precos[item] = val;
    salvarPrecos(precos);
    return responder('✅ Preço de *' + item.toUpperCase() + '* atualizado para *' + fmtNum(val) + ' 🩸*!');
  }

  // 2. *tomo — Zera imediatamente todos os cooldowns do jogador!
    if (comando === 'tomo') {
    if ((u.tomos || 0) <= 0) {
      if ((u.sangue || 0) < precos.tomo) {
        return responder('📕 Você não tem *Tomo Sombrio* na mochila (custa *' + fmtNum(precos.tomo) + ' 🩸* para usar direto).');
      }
      u.sangue -= precos.tomo;
    } else {
      u.tomos -= 1;
    }
    for (const k of Object.keys(u)) {
      if (/^(ultim|cooldown|cd|espera)/i.test(k) && typeof u[k] === 'number') {
        u[k] = 0;
      }
    }
    salvarDb(db);
    return responder('📕🔥 *TOMO SOMBRIO INVOCADO!*\nTodos os seus tempos de espera (*caçar*, *pets*, *diário*, *roubo*, *pesca*, *roleta*) foram zerados na hora!');
  }

  if (comando === 'trevo' || (comando === 'usar' && String(args[0] || '').toLowerCase() === 'trevo')) {
    if ((u.trevos || 0) <= 0) return responder('🍀 Você não possui *Trevo de 4 Folhas* na mochila!');
    u.trevos -= 1;
    u.buffTrevoPct = 20;
    u.buffTrevoAte = Date.now() + 15 * 60000;
    salvarDb(db);
    return responder('🍀✨ *TREVO DE 4 FOLHAS ATIVADO!*\nVocê ganhou *+20% de Sorte* em todas as apostas e caçadas por *15 minutos*! (Restam: *' + u.trevos + '*)');
  }

  if (comando === 'coroa') {
    if ((u.coroas || 0) <= 0) return responder('👑 Você tem *0/5 Coroas Vazias* na mochila! Consiga em caixas, streak ou leilões.');
    u.coroas -= 1;
    const ganhoCoroa = 250000;
    u.sangue = (u.sangue || 0) + ganhoCoroa;
    u.xp = (u.xp || 0) + 1500;
    salvarDb(db);
    return responder('👑✨ *COROA VAZIA ABSORVIDA!*\nVocê recebeu *+' + fmtNum(ganhoCoroa) + ' 🩸* e *+1.500 XP*! (Coroas: *' + u.coroas + '/5*)');
  }

  // 3. *espelho — Compra/ativa o Espelho de Obsidiana Negra (reflete Cruz, Crucifixo e Terço!)
  if (comando === 'espelho' && !msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.length) {
    if (String(args[0] || '').toLowerCase() === 'comprar') {
      if ((u.sangue || 0) < precos.espelho) return responder('🪞 O *Espelho de Obsidiana Negra* custa *' + fmtNum(precos.espelho) + ' 🩸*!');
      u.sangue -= precos.espelho;
      u.espelhos = (u.espelhos || 0) + 1;
      salvarDb(db);
      return responder('🪞🖤 *ESPELHO DE OBSIDIANA NEGRA ADQUIRIDO!* (Cargas: *' + u.espelhos + '*)\nEle refletirá automaticamente o próximo ataque de *Cruz*, *Crucifixo* ou *Terço*!');
    }
    return responder(
      '🪞🖤 *ESPELHO DE OBSIDIANA NEGRA*\n' +
      '📦 *Suas cargas:* *' + (u.espelhos || 0) + '*\n' +
      '💰 *Preço:* *' + fmtNum(precos.espelho) + ' 🩸*\n' +
      '🛡️ *Efeito:* Quando alguém lançar *Cruz*, *Crucifixo* ou *Terço* em você, o espelho reflete o selo de volta para o atacante!\n\n' +
      '👉 Comprar carga: *' + p + 'espelho comprar*'
    );
  }

  // 4. Intercepta *cruz, *crucifixo e *terco (1 hora acumulativa, sem tirar sangue!)
  if (['cruz', 'crucifixo', 'terco'].includes(comando)) {
    const alvo = msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || msg?.message?.extendedTextMessage?.contextInfo?.participant;

    if (comando === 'terco' && !alvo) {
      if (String(args[0] || '').toLowerCase() === 'comprar') {
        if ((u.sangue || 0) < precos.terco) return responder('📿 O *Terço Abençoado* custa *' + fmtNum(precos.terco) + ' 🩸*!');
        u.sangue -= precos.terco;
        u.tercos = (u.tercos || 0) + 1;
        salvarDb(db);
        return responder('📿✨ *TERÇO ABENÇOADO ADQUIRIDO!* (Estoque: *' + u.tercos + '*)\nUse *' + p + 'terco @usuario* para selar por 1 hora (acumulativo)!');
      }
      return responder(
        '📿✨ *TERÇO ABENÇOADO*\n' +
        '📦 *Seu estoque:* *' + (u.tercos || 0) + '* | 💰 *Preço:* *' + fmtNum(precos.terco) + ' 🩸*\n' +
        '⚡ *Efeito:* Sela o alvo por *1 hora (60 min)* acumulativos contra tudo que envolva sangue!\n\n' +
        '👉 Comprar: *' + p + 'terco comprar* | Usar: *' + p + 'terco @usuario*'
      );
    }

    if (alvo && alvo !== remetente) {
      if (!db[alvo]) db[alvo] = { nome: 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };

      if ((db[alvo].espelhos || 0) > 0) {
        db[alvo].espelhos -= 1;
        const tempoReflexo = comando === 'terco' ? 60 : comando === 'crucifixo' ? 30 : 10;
        u.seladoAte = Math.max(Date.now(), u.seladoAte || 0) + tempoReflexo * 60000;
        salvarDb(db);
        return sock.sendMessage(from, {
          text:
            '🪞🖤 *ESPELHO DE OBSIDIANA NEGRA ATIVADO!!*\n' +
            'O espelho de @' + alvo.split('@')[0] + ' refletiu o poder sagrado de volta para @' + remetente.split('@')[0] + ', deixando-o *SELADO por +' + tempoReflexo + ' minutos*!',
          mentions: [alvo, remetente]
        }, { quoted: msg });
      }

      if (comando === 'terco') {
        if ((u.tercos || 0) <= 0) {
          if ((u.sangue || 0) < precos.terco) return responder('📿 Você não tem *Terço Abençoado* (custa *' + fmtNum(precos.terco) + ' 🩸*)!');
          u.sangue -= precos.terco;
        } else {
          u.tercos -= 1;
        }
        const baseTempo = Math.max(Date.now(), db[alvo].seladoAte || 0);
        db[alvo].seladoAte = baseTempo + 60 * 60000;
        salvarDb(db);

        return sock.sendMessage(from, {
          text:
            '📿✨ *TERÇO ABENÇOADO LANÇADO!!*\n' +
            '@' + remetente.split('@')[0] + ' selou @' + alvo.split('@')[0] + ' por *+1 hora (60 min)* contra qualquer comando que envolva sangue!',
          mentions: [remetente, alvo]
        }, { quoted: msg });
      }
    }
  }

  return false;
}

module.exports = { comandoArtefatosSagrados };
