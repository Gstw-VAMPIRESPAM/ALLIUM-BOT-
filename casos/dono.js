const config = require('../config');
const os = require('os');

async function comandosDono(sock, msg, comando, args, texto, from, remetente, nomeUsuario, isDono, isVip, responder, reagir) {
  const p = config.prefixo;

  if (comando === 'dono' || comando === 'criador') {
    await reagir('👑');
    const numLimpo = String(config.numeroDono || '').replace(/[^0-9]/g, '');
    const vcard = 'BEGIN:VCARD\n' +
      'VERSION:3.0\n' +
      'FN:' + config.nomeDono + '\n' +
      'TEL;type=CELL;type=VOICE;waid=' + numLimpo + ':+' + numLimpo + '\n' +
      'END:VCARD';

    await responder('👑 *CRIADOR DO ' + config.nomeBot.toUpperCase() + '*\n\n' +
      '🦇 *Dono:* ' + config.nomeDono + '\n' +
      '📱 *Contato:* wa.me/' + numLimpo + '\n' +
      '💎 _Para adquirir VIP, tirar dúvidas ou parcerias, chame no contato abaixo:_');

    if (numLimpo) {
      await sock.sendMessage(from, {
        contacts: {
          displayName: config.nomeDono,
          contacts: [{ vcard }]
        }
      }, { quoted: msg });
    }
    return true;
  }

  if (comando === 'relatorio' || comando === 'reportar' || comando === 'bug' || comando === 'sugestao') {
    if (!texto) {
      await reagir('❌');
      return responder('📝 Descreva o bug ou sugestão! Ex: *' + p + 'relatorio O comando tal deu erro no grupo*');
    }

    await reagir('📨');
    let origem = 'Privado (PV)';
    if (from.endsWith('@g.us')) {
      try {
        const meta = await sock.groupMetadata(from);
        origem = 'Grupo: *' + meta.subject + '*';
      } catch {
        origem = 'Grupo (' + from + ')';
      }
    }

    const numRem = remetente.split('@')[0];
    const avisoDono = '🚨 *NOVO RELATÓRIO RECEBIDO* 🚨\n\n' +
      '📍 *Origem:* ' + origem + '\n' +
      '👤 *Autor:* ' + nomeUsuario + ' (@' + numRem + ')\n' +
      '🕒 *Hora:* ' + new Date().toLocaleString('pt-BR') + '\n\n' +
      '📋 *Assunto:*\n' + texto;

    const destinos = [];
    if (config.lidDono) destinos.push(config.lidDono + '@lid');
    if (config.numeroDono) destinos.push(String(config.numeroDono).replace(/[^0-9]/g, '') + '@s.whatsapp.net');

    for (const dest of destinos) {
      try {
        await sock.sendMessage(dest, { text: avisoDono, mentions: [remetente] });
        break;
      } catch {}
    }

    return responder('✅ *Relatório enviado com sucesso para o PV do Criador!* Obrigado pelo aviso.');
  }

  if (comando === 'menudono') {
    if (!isDono) {
      await reagir('🚫');
      return responder('🚫 *Acesso negado!* Apenas o Criador (*' + config.nomeDono + '*) pode abrir o *' + p + 'menudono*.');
    }
    await reagir('👑');
    return responder(
      '👑 *MENU EXCLUSIVO DO DONO (' + config.nomeDono.toUpperCase() + ')* 👑\n\n' +
      '⚙️ *SISTEMA & CONTROLE*\n' +
      '• *' + p + 'status* — Uso de RAM, CPU e status do bot\n' +
      '• *' + p + 'meuid* — Mostra seu ID/LID atual\n' +
      '• *' + p + 'rd 1/0* — Captura mídia de visualização única no seu PV\n' +
      '• *' + p + 'grupos* — Lista grupos em que o bot está\n' +
      '• *' + p + 'join <link>* — Faz o bot entrar em um grupo\n' +
      '• *' + p + 'criartoken [permanente | 7d | 12h | 30m]* — Gera token de grupo\n' +
      '• *' + p + 'listatokens* / *' + p + 'apagartoken [chave]* — Gerencia licenças\n' +
      '• *' + p + 'addkey [chave]* / *' + p + 'verkeys* / *' + p + 'delkey [1-4]* — Rodízio de 4 chaves IA\n\n' +
      '💎 *GESTÃO DE CARGOS & BLOQUEIOS*\n' +
      '• *' + p + 'addvip @u* / *' + p + 'delvip @u* — Dá ou remove VIP\n' +
      '• *' + p + 'addsubdono @u* — Adiciona Subdono\n' +
      '• *' + p + 'bloq @u* / *' + p + 'desbloq @u* — Bloqueia usuário no bot\n' +
      '• *' + p + 'blacklist @u* — Lista negra global'
    );
  }

  if (comando === 'menuvip') {
    if (!isVip) {
      await reagir('💎');
      return responder('💎 *Menu exclusivo para VIPs, Subdonos e Dono!* Use *' + p + 'dono* para falar com o criador.');
    }
    await reagir('💎');
    return responder(
      '💎 *MENU EXCLUSIVO VIP — ' + config.nomeBot.toUpperCase() + '* 💎\n\n' +
      '📩 *PRIVADO LIBERADO*\n' +
      '• Uso total de todos os comandos do bot no *Privado (PV)*!\n\n' +
      '🤖 *INTELIGÊNCIA ARTIFICIAL & MÍDIA*\n' +
      '• *' + p + 'ia [pergunta]* — Pergunte qualquer coisa para a IA\n' +
      '• *' + p + 'ver* / *' + p + 'lerimg* — Analisa imagens e lê textos de fotos\n' +
      '• *' + p + 'resumir* / *' + p + 'corrigir* / *' + p + 'sinopse* / *' + p + 'historia* / *' + p + 'codigo* / *' + p + 'conselho*\n' +
      '• *' + p + 'vinil* — Transforma áudio em bolinha de vídeo com disco girando\n\n' +
      '🎛️ *ESTÚDIO DE EFEITOS DE ÁUDIO*\n' +
      '• *' + p + 'bass* — Grave estourado\n' +
      '• *' + p + 'nightcore* — Voz acelerada aguda\n' +
      '• *' + p + 'slowed* — Áudio lento e grave\n' +
      '• *' + p + 'esquilo* — Voz fina de esquilo\n' +
      '• *' + p + 'robo* — Voz robótica\n' +
      '• *' + p + 'reverso* — Áudio de trás para frente'
    );
  }

  if (comando === 'meuid') {
    await reagir('🧄');
    await responder('🆔 *Seu ID atual:* ' + remetente + '\n📱 *Número configurado:* ' + config.numeroDono);
    return true;
  }

  if (comando === 'status') {
    if (!isDono) {
      await reagir('❌');
      return responder('🚫 Apenas meu criador pode usar este comando.');
    }
    await reagir('🧄');
    const memoria = (process.memoryUsage().rss / 1024 / 1024).toFixed(2);
    const cpu = os.cpus()[0]?.model || 'Android ARM';
    await responder('📊 *Status do ' + config.nomeBot + '*\n\n👑 *Dono:* ' + config.nomeDono + '\n🧠 *RAM:* ' + memoria + ' MB\n⚙️ *CPU:* ' + cpu);
    return true;
  }

  return false;
}

module.exports = { comandosDono };
