const fs = require('fs');
const config = require('../config');
const caminhoGrupos = './dados/grupos.json';

function lerGrupos() {
  if (!fs.existsSync(caminhoGrupos)) fs.writeFileSync(caminhoGrupos, JSON.stringify({}));
  return JSON.parse(fs.readFileSync(caminhoGrupos));
}

async function comandosGrupo(sock, msg, comando, args, texto, from, nomeUsuario, responder, reagir) {
  const isGrupo = from.endsWith('@g.us');
  const mencionado = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];

  switch (comando) {
    case 'bemvindo':
      if (!isGrupo) return responder('❌ Só funciona em grupos.');
      const grupos = lerGrupos();
      if (args[0] === '1') {
        grupos[from] = true;
        fs.writeFileSync(caminhoGrupos, JSON.stringify(grupos));
        await reagir('🧄');
        return responder('✅ *Boas-vindas ativadas* neste grupo!');
      } else if (args[0] === '0') {
        grupos[from] = false;
        fs.writeFileSync(caminhoGrupos, JSON.stringify(grupos));
        await reagir('🧄');
        return responder('🔕 *Boas-vindas desativadas* neste grupo.');
      }
      return responder('Use *' + config.prefixo + 'bemvindo 1* para ativar ou *' + config.prefixo + 'bemvindo 0* para desativar.');

    case 'marcar':
      if (!isGrupo) return responder('❌ Só funciona em grupos.');
      await reagir('🧄');
      const meta = await sock.groupMetadata(from);
      const participantes = meta.participants.map(p => p.id);
      const aviso = texto ? '📢 *Aviso:* ' + texto + '\n\n' : '📢 *Chamando todos!*\n\n';
      await sock.sendMessage(from, { text: aviso + participantes.map(p => '@' + p.split('@')[0]).join(' '), mentions: participantes });
      return true;

    case 'abrir':
      if (!isGrupo) return responder('❌ Só funciona em grupos.');
      await reagir('🧄');
      await sock.groupSettingUpdate(from, 'not_announcement');
      await responder('🔓 *Grupo aberto!*');
      return true;

    case 'fechar':
      if (!isGrupo) return responder('❌ Só funciona em grupos.');
      await reagir('🧄');
      await sock.groupSettingUpdate(from, 'announcement');
      await responder('🔒 *Grupo fechado!*');
      return true;

    case 'ban':
      if (!isGrupo || !mencionado) return responder('❌ Marque alguém: *' + config.prefixo + 'ban @user*');
      await reagir('🧄');
      await sock.groupParticipantsUpdate(from, [mencionado], 'remove');
      await responder('👢 Membro removido.');
      return true;

    case 'promover':
      if (!isGrupo || !mencionado) return responder('❌ Marque alguém: *' + config.prefixo + 'promover @user*');
      await reagir('🧄');
      await sock.groupParticipantsUpdate(from, [mencionado], 'promote');
      await responder('👑 Membro promovido a Administrador!');
      return true;

    case 'rebaixar':
      if (!isGrupo || !mencionado) return responder('❌ Marque alguém: *' + config.prefixo + 'rebaixar @user*');
      await reagir('🧄');
      await sock.groupParticipantsUpdate(from, [mencionado], 'demote');
      await responder('⬇️ Administrador rebaixado a membro comum.');
      return true;

    default:
      return false;
  }
}

module.exports = { comandosGrupo };
