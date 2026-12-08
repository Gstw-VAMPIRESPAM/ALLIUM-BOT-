const AKI_DB = [
  { nome: 'Naruto Uzumaki', real: false, anime: true, game: false, mulher: false, oculos: false, heroi: true, vilao: false, brasil: false, youtube: false, animal: false, poder: true },
  { nome: 'Goku', real: false, anime: true, game: false, mulher: false, oculos: false, heroi: true, vilao: false, brasil: false, youtube: false, animal: false, poder: true },
  { nome: 'Luffy', real: false, anime: true, game: false, mulher: false, oculos: false, heroi: true, vilao: false, brasil: false, youtube: false, animal: false, poder: true },
  { nome: 'Gojo Satoru', real: false, anime: true, game: false, mulher: false, oculos: true, heroi: true, vilao: false, brasil: false, youtube: false, animal: false, poder: true },
  { nome: 'Harry Potter', real: false, anime: false, game: false, mulher: false, oculos: true, heroi: true, vilao: false, brasil: false, youtube: false, animal: false, poder: true },
  { nome: 'Homem-Aranha', real: false, anime: false, game: false, mulher: false, oculos: false, heroi: true, vilao: false, brasil: false, youtube: false, animal: false, poder: true },
  { nome: 'Batman', real: false, anime: false, game: false, mulher: false, oculos: false, heroi: true, vilao: false, brasil: false, youtube: false, animal: false, poder: false },
  { nome: 'Coringa', real: false, anime: false, game: false, mulher: false, oculos: false, heroi: false, vilao: true, brasil: false, youtube: false, animal: false, poder: false },
  { nome: 'Mario', real: false, anime: false, game: true, mulher: false, oculos: false, heroi: true, vilao: false, brasil: false, youtube: false, animal: false, poder: true },
  { nome: 'Sonic', real: false, anime: false, game: true, mulher: false, oculos: false, heroi: true, vilao: false, brasil: false, youtube: false, animal: true, poder: true },
  { nome: 'Pikachu', real: false, anime: true, game: true, mulher: false, oculos: false, heroi: true, vilao: false, brasil: false, youtube: false, animal: true, poder: true },
  { nome: 'Steve (Minecraft)', real: false, anime: false, game: true, mulher: false, oculos: false, heroi: true, vilao: false, brasil: false, youtube: false, animal: false, poder: false },
  { nome: 'Kratos', real: false, anime: false, game: true, mulher: false, oculos: false, heroi: true, vilao: false, brasil: false, youtube: false, animal: false, poder: true },
  { nome: 'Neymar Jr.', real: true, anime: false, game: false, mulher: false, oculos: false, heroi: false, vilao: false, brasil: true, youtube: false, animal: false, poder: false },
  { nome: 'Cristiano Ronaldo', real: true, anime: false, game: false, mulher: false, oculos: false, heroi: false, vilao: false, brasil: false, youtube: false, animal: false, poder: false },
  { nome: 'Felipe Neto', real: true, anime: false, game: false, mulher: false, oculos: true, heroi: false, vilao: false, brasil: true, youtube: true, animal: false, poder: false },
  { nome: 'Alanzoka', real: true, anime: false, game: false, mulher: false, oculos: false, heroi: false, vilao: false, brasil: true, youtube: true, animal: false, poder: false },
  { nome: 'Anitta', real: true, anime: false, game: false, mulher: true, oculos: false, heroi: false, vilao: false, brasil: true, youtube: false, animal: false, poder: false },
  { nome: 'Mulher-Maravilha', real: false, anime: false, game: false, mulher: true, oculos: false, heroi: true, vilao: false, brasil: false, youtube: false, animal: false, poder: true },
  { nome: 'Velma', real: false, anime: false, game: false, mulher: true, oculos: true, heroi: true, vilao: false, brasil: false, youtube: false, animal: false, poder: false },
  { nome: 'Bob Esponja', real: false, anime: false, game: false, mulher: false, oculos: false, heroi: true, vilao: false, brasil: false, youtube: false, animal: true, poder: false }
];
const AKI_Q = [
  { key: 'real', t: 'Seu personagem existe na vida real?' },
  { key: 'mulher', t: 'Seu personagem é do sexo feminino?' },
  { key: 'anime', t: 'Seu personagem é de anime ou mangá?' },
  { key: 'game', t: 'Seu personagem é famoso por videogames?' },
  { key: 'brasil', t: 'Seu personagem é brasileiro(a)?' },
  { key: 'youtube', t: 'Seu personagem é YouTuber ou Streamer?' },
  { key: 'oculos', t: 'Seu personagem usa óculos?' },
  { key: 'heroi', t: 'Seu personagem é um herói?' },
  { key: 'vilao', t: 'Seu personagem é um vilão?' },
  { key: 'animal', t: 'Seu personagem é um animal ou criatura?' },
  { key: 'poder', t: 'Seu personagem tem superpoderes?' }
];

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
