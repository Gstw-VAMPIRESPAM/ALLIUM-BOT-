const { checarConquistas } = require('./economia');
const { lerDbRapido, salvarDbRapido } = require('./cache_db');
const config = require('../config');
const caminhoDb = './dados/usuarios.json';

async function comandoDoar(sock, msg, comando, args, from, remetente, responder, reagir) {
  if (comando !== 'doar' && comando !== 'transferir' && comando !== 'emprestar') return false;

  const ctx = msg.message?.extendedTextMessage?.contextInfo;
  const alvo = ctx?.mentionedJid?.[0] || ctx?.participant;
  const valor = parseInt(args.find(a => !a.startsWith('@')));

  if (!alvo || alvo === remetente || !valor || valor <= 0) {
    await reagir('❌');
    return responder('🩸 Use: *' + config.prefixo + 'doar @usuario 100* (ou responda a mensagem da pessoa com *' + config.prefixo + 'doar 100*).');
  }

  const db = lerDbRapido();
  const doador = db[remetente];
  const recebedor = db[alvo];

  if (!doador || doador.sangue < valor) {
    await reagir('❌');
    return responder('🩸 Você não tem *' + valor + ' 🩸* disponíveis para doar!');
  }
  if (!recebedor) {
    await reagir('❌');
    return responder('🩸 Essa pessoa ainda não tem perfil no bot (peça para ela usar *' + config.prefixo + 'perfil* primeiro).');
  }

  doador.sangue -= valor;
  recebedor.sangue += valor;
  doador.doacoesFeitas = (doador.doacoesFeitas || 0) + 1;
  const msgConq = checarConquistas(doador) + checarConquistas(recebedor);
  salvarDbRapido(db);

  await reagir('🧄');
  await sock.sendMessage(from, {
    text: '🩸 *DOAÇÃO DE SANGUE!*\n\n🧛 @' + remetente.split('@')[0] + ' doou *' + valor + ' 🩸* para @' + alvo.split('@')[0] + '! (Doações: ' + doador.doacoesFeitas + ')' + msgConq,
    mentions: [remetente, alvo]
  }, { quoted: msg });
  return true;
}

module.exports = { comandoDoar };
