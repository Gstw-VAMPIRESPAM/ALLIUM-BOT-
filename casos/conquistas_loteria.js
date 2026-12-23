const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const { fmtNum, parseValorAposta } = require('./parser_apostas');
const caminhoDb = './dados/usuarios.json';

function lerDb() { return fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {}; }
function salvarDb(db) { fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2)); }

const LISTA_CONQUISTAS = [
  { id: 'milionario', nome: '💰 Primeiro Milhão', desc: 'Acumular 1.000.000 🩸 na carteira', premio: 100000, check: u => (u.sangue || 0) >= 1000000 },
  { id: 'bilionario', nome: '💎 Magnata Bilionário', desc: 'Acumular 1.000.000.000 🩸', premio: 25000000, check: u => (u.sangue || 0) >= 1000000000 },
  { id: 'apostador50', nome: '🎲 Viciado no Cassino', desc: 'Realizar 50 apostas no total', premio: 50000, check: u => (u.totalApostas || 0) >= 50 },
  { id: 'jackpot5', nome: '🎰 Mestre do Jackpot', desc: 'Acertar 5 Jackpots no total', premio: 250000, check: u => (u.totalJackpots || 0) >= 5 },
  { id: 'pets3', nome: '🐾 Domador de Sombras', desc: 'Possuir 3 ou mais Familiares', premio: 150000, check: u => ((u.petsEquipados?.length || 0) + (u.petsGuardados?.length || 0)) >= 3 },
  { id: 'habs5', nome: '🎌 Mestre das Técnicas', desc: 'Aprender 5 habilidades de anime', premio: 200000, check: u => (u.habilidades?.length || 0) >= 5 },
  { id: 'pvp3', nome: '⚔️ Gladiador da Arena', desc: 'Vencer 3 duelos na Arena PvP', premio: 300000, check: u => (u.vitoriasPvp || 0) >= 3 },
  { id: 'casado', nome: '💍 Aliança Eterna', desc: 'Casar-se com outro jogador', premio: 100000, check: u => Boolean(u.conjuge) },
  { id: 'streak7', nome: '🔥 Presença Implacável', desc: 'Atingir 7 dias seguidos no *streak', premio: 500000, check: u => (u.streakDias || 0) >= 7 }
];

const EMPRESTIMOS_PEND = new Map();

async function comandoConquistasLoteria({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo || '*';

  // 1. *conquistas — Verifica e resgata automaticamente todas as conquistas alcançadas!
  if (comando === 'conquistas' || comando === 'medalhas') {
    const db = lerDb();
    if (!db[remetente]) return responder('❌ Crie seu perfil primeiro!');
    const u = db[remetente];
    if (!Array.isArray(u.conquistas)) u.conquistas = [];

    let novas = 0;
    let ganhoTotal = 0;
    const linhas = LISTA_CONQUISTAS.map(c => {
      const ja = u.conquistas.includes(c.id);
      if (!ja && c.check(u)) {
        u.conquistas.push(c.id);
        u.sangue = (u.sangue || 0) + c.premio;
        novas++;
        ganhoTotal += c.premio;
        return '🆕 *' + c.nome + '* — _' + c.desc + '_ (*+' + fmtNum(c.premio) + ' 🩸*)';
      }
      return (ja ? '✅' : '🔒') + ' *' + c.nome + '* — _' + c.desc + '_';
    });

    if (novas > 0) salvarDb(db);
    const resumoNovo = novas > 0 ? '\n\n🎉 *' + novas + ' nova(s) conquista(s) desbloqueada(s):* *+' + fmtNum(ganhoTotal) + ' 🩸*!' : '';
    return responder('🏅 *CONQUISTAS & MEDALHAS (' + u.conquistas.length + '/' + LISTA_CONQUISTAS.length + ')*\n\n' + linhas.join('\n') + resumoNovo);
  }

  // 2. *loteria [1-50] [valor/%] — Acertou exato: 25x | Chegou perto (±2): 3x!
  if (comando === 'loteria') {
    const num = parseInt(args[0], 10);
    if (isNaN(num) || num < 1 || num > 50 || !args[1]) {
      return responder('🎟️ *LOTERIA CARMESIM (1 a 50)*\n• Acertou o número exato: *25x*\n• Chegou perto (±2): *3x*\n👉 Use: *' + p + 'loteria [1-50] [valor/%]* (ex: *' + p + 'loteria 27 1000*)');
    }
    const db = lerDb();
    if (!db[remetente]) return responder('❌ Crie seu perfil primeiro!');
    const u = db[remetente];
    const aposta = parseValorAposta(args[1], u.sangue || 0);
    if (!aposta || aposta < 10 || aposta > (u.sangue || 0)) return responder('🩸 Saldo inválido ou insuficiente!');

    u.sangue -= aposta;
    const sorteado = crypto.randomInt(1, 51);
    const diff = Math.abs(num - sorteado);

    if (diff === 0) {
      const premio = aposta * 25;
      u.sangue += premio;
      salvarDb(db);
      return responder('🎟️🔥 *LOTERIA EXATA (25x)!!*\nNúmero escolhido: *' + num + '* | Sorteado: *' + sorteado + '*\n🩸 Ganhou *+' + fmtNum(premio - aposta) + ' 🩸*! (Saldo: *' + fmtNum(u.sangue) + ' 🩸*)');
    }
    if (diff <= 2) {
      const premio = aposta * 3;
      u.sangue += premio;
      salvarDb(db);
      return responder('🎟️✨ *QUASE NA MOSCA (3x)!*\nNúmero escolhido: *' + num + '* | Sorteado: *' + sorteado + '*\n🩸 Ganhou *+' + fmtNum(premio - aposta) + ' 🩸*! (Saldo: *' + fmtNum(u.sangue) + ' 🩸*)');
    }
    salvarDb(db);
    return responder('🎟️💀 *NÃO FOI DESSA VEZ!*\nNúmero escolhido: *' + num + '* | Sorteado: *' + sorteado + '*\nPerdeu *-' + fmtNum(aposta) + ' 🩸* (Saldo: *' + fmtNum(u.sangue) + ' 🩸*)');
  }

  // 3. *emprestar @u [val] | *aceitaremprestimo | *pagaremprestimo | *dividas
  if (['emprestar', 'aceitaremprestimo', 'pagaremprestimo', 'dividas'].includes(comando)) {
    const db = lerDb();
    if (!db[remetente]) return responder('❌ Crie seu perfil primeiro!');
    const u = db[remetente];

    if (comando === 'dividas') {
      if (!u.divida || u.divida.valor <= 0) return responder('✅ Você não possui nenhuma dívida pendente!');
      return sock.sendMessage(from, {
        text: '📜 *DÍVIDA ATIVA:* Você deve *' + fmtNum(u.divida.valor) + ' 🩸* para @' + u.divida.credor.split('@')[0] + '.\n👉 Quite com *' + p + 'pagaremprestimo*',
        mentions: [u.divida.credor]
      }, { quoted: msg });
    }

    if (comando === 'emprestar') {
      const alvo = msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || msg?.message?.extendedTextMessage?.contextInfo?.participant;
      if (!alvo || alvo === remetente) return responder('💸 Marque alguém! Ex: *' + p + 'emprestar @usuario 50000*');
      const valStr = args.find(a => !a.startsWith('@'));
      const val = parseValorAposta(valStr, u.sangue || 0);
      if (!val || val < 100 || val > (u.sangue || 0)) return responder('🩸 Valor inválido ou saldo insuficiente!');
      if (db[alvo]?.divida?.valor > 0) return responder('⚠️ Essa pessoa já tem uma dívida ativa!');

      EMPRESTIMOS_PEND.set(alvo, { credor: remetente, valor: val, expira: Date.now() + 180000 });
      return sock.sendMessage(from, {
        text: '🤝 *PROPOSTA DE EMPRÉSTIMO:* @' + remetente.split('@')[0] + ' ofereceu *' + fmtNum(val) + ' 🩸* emprestados para @' + alvo.split('@')[0] + '!\n👉 Aceite com *' + p + 'aceitaremprestimo*',
        mentions: [remetente, alvo]
      }, { quoted: msg });
    }

    if (comando === 'aceitaremprestimo') {
      const emp = EMPRESTIMOS_PEND.get(remetente);
      if (!emp || Date.now() > emp.expira) return responder('ℹ️ Nenhum empréstimo pendente para você.');
      EMPRESTIMOS_PEND.delete(remetente);
      if (!db[emp.credor] || (db[emp.credor].sangue || 0) < emp.valor) return responder('❌ O credor não tem mais o saldo!');

      db[emp.credor].sangue -= emp.valor;
      u.sangue = (u.sangue || 0) + emp.valor;
      u.divida = { credor: emp.credor, valor: emp.valor };
      salvarDb(db);
      return sock.sendMessage(from, {
        text: '✅ *EMPRÉSTIMO CONCLUÍDO!* @' + remetente.split('@')[0] + ' recebeu *' + fmtNum(emp.valor) + ' 🩸* de @' + emp.credor.split('@')[0] + '!\n👉 Use *' + p + 'pagaremprestimo* para quitar.',
        mentions: [remetente, emp.credor]
      }, { quoted: msg });
    }

    if (comando === 'pagaremprestimo') {
      if (!u.divida || u.divida.valor <= 0) return responder('✅ Você não tem dívidas para pagar!');
      const v = u.divida.valor;
      if ((u.sangue || 0) < v) return responder('🩸 Precisa de *' + fmtNum(v) + ' 🩸* para quitar sua dívida!');
      u.sangue -= v;
      const credor = u.divida.credor;
      if (db[credor]) db[credor].sangue = (db[credor].sangue || 0) + v;
      delete u.divida;
      salvarDb(db);
      return sock.sendMessage(from, {
        text: '💸✅ *DÍVIDA QUITADA!* @' + remetente.split('@')[0] + ' pagou *' + fmtNum(v) + ' 🩸* de volta para @' + credor.split('@')[0] + '!',
        mentions: [remetente, credor]
      }, { quoted: msg });
    }
  }

  return false;
}

module.exports = { comandoConquistasLoteria };
