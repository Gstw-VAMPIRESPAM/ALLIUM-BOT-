const QUIZ_HIST = new Map();
const BANCO_Q = [
  { p: 'Qual é o maior planeta do Sistema Solar?', op: ['Júpiter', 'Saturno', 'Netuno', 'Urano'] },
  { p: 'Em que ano o homem pisou na Lua pela primeira vez?', op: ['1969', '1965', '1971', '1959'] },
  { p: 'Qual elemento químico tem o símbolo Au?', op: ['Ouro', 'Prata', 'Alumínio', 'Argônio'] },
  { p: 'Qual país tem mais Copas do Mundo FIFA?', op: ['Brasil', 'Alemanha', 'Itália', 'Argentina'] },
  { p: 'Qual é o osso mais longo do corpo humano?', op: ['Fêmur', 'Tíbia', 'Úmero', 'Rádio'] },
  { p: 'Qual jogo é o mais vendido de todos os tempos?', op: ['Minecraft', 'GTA V', 'Tetris', 'Fortnite'] },
  { p: 'Qual é a capital da Austrália?', op: ['Canberra', 'Sydney', 'Melbourne', 'Perth'] },
  { p: 'Quem pintou "A Noite Estrelada"?', op: ['Vincent van Gogh', 'Pablo Picasso', 'Leonardo da Vinci', 'Claude Monet'] },
  { p: 'Quantos ossos tem um ser humano adulto?', op: ['206', '186', '215', '198'] },
  { p: 'Qual empresa criou o PlayStation?', op: ['Sony', 'Nintendo', 'Sega', 'Microsoft'] },
  { p: 'Qual é o oceano mais profundo do mundo?', op: ['Oceano Pacífico', 'Oceano Atlântico', 'Oceano Índico', 'Oceano Ártico'] },
  { p: 'Quem escreveu "Dom Casmurro"?', op: ['Machado de Assis', 'José de Alencar', 'Clarice Lispector', 'Carlos Drummond'] },
  { p: 'Qual Brawler inicial todo jogador ganha no Brawl Stars?', op: ['Shelly', 'Colt', 'Nita', 'El Primo'] },
  { p: 'Qual é o menor país do mundo em área territorial?', op: ['Vaticano', 'Mônaco', 'San Marino', 'Malta'] },
  { p: 'Qual vitamina o corpo produz ao tomar sol?', op: ['Vitamina D', 'Vitamina C', 'Vitamina B12', 'Vitamina A'] }
];

const config = require('../config');
const crypto = require('crypto');

async function comandosDiversao(sock, msg, comando, args, texto, from, nomeUsuario, responder, reagir) {
  switch (comando) {
    case 'falar':
      if (!texto) return responder('❌ Digite algo. Ex: *' + config.prefixo + 'falar Oi!*');
      await reagir('🧄');
      await responder(texto);
      return true;

    case 'dado':
    case 'd6':
      await reagir('🧄');
      await responder('🎲 O dado caiu no número *' + crypto.randomInt(1, 7) + '*!');
      return true;

    case 'moeda':
    case 'caraoucoroa':
      await reagir('🧄');
      const lado = crypto.randomInt(0, 2) === 0 ? 'Cara 🪙' : 'Coroa 👑';
      await responder('Jogando a moeda... Deu *' + lado + '*!');
      return true;

    case 'escolha':
      if (!texto) return responder('❌ Separe as opções com *ou* ou vírgula. Ex: *' + config.prefixo + 'escolha pizza ou hambúrguer*');
      const opcoes = texto.split(/,| ou /i).map(o => o.trim()).filter(Boolean);
      if (opcoes.length < 2) return responder('❌ Coloque pelo menos 2 opções!');
      await reagir('🧄');
      const escolhida = opcoes[crypto.randomInt(0, opcoes.length)];
      await responder('🤔 Entre essas opções, eu escolho: *' + escolhida + '*!');
      return true;

    case 'chance':
      if (!texto) return responder('❌ Digite a pergunta. Ex: *' + config.prefixo + 'chance de chover*');
      await reagir('🧄');
      await responder('🔮 A chance de *' + texto + '* é de *' + crypto.randomInt(0, 101) + '%*!');
      return true;

    case 'ship':
      const mencoes = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
      if (mencoes.length < 2) return responder('💘 Marque duas pessoas! Ex: *' + config.prefixo + 'ship @u1 @u2*');
      await reagir('🧄');
      await sock.sendMessage(from, {
        text: '💘 *MEDIDOR DE SHIP*\n\n❤️ @' + mencoes[0].split('@')[0] + ' + @' + mencoes[1].split('@')[0] + '\n📊 Compatibilidade: *' + crypto.randomInt(0, 101) + '%*!',
        mentions: mencoes
      }, { quoted: msg });
      return true;

    default:
      return false;
  }
}

module.exports = { comandosDiversao };
