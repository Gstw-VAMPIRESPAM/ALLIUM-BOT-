const { decryptPollVote } = require('@whiskeysockets/baileys');
const crypto = require('crypto');
const config = require('../config');

const enquetesSalvas = new Map();
const p = config.prefixo;

const categoriasLista = [
  {
    titulo: '🎬 Figurinhas & Estúdio de Áudio',
    texto: '🎬 *FIGURINHAS & ESTÚDIO DE ÁUDIO*\n\n' +
      '• *' + p + 'fig* / *' + p + 's* | *' + p + 'wikifig [tema]* — Cria ou busca packs de figurinhas\n' +
      '• *' + p + 'som* / *' + p + 'fs* — Figurinha animada com som\n' +
      '• *' + p + 'ea* — Extrai áudio | *' + p + 'cortar 2:36 | 2:56* — Recorta áudio/vídeo\n' +
      '• *' + p + 'transcrever* — Converte áudio falado em texto\n' +
      '• *' + p + 'audio* — Cola som na fig | *' + p + 'vinil* — CD vídeo | *' + p + 'steal* — Renomeia fig\n' +
      '• *' + p + 'voz [tom] [texto]* — Áudio falado IA | *' + p + 'bass*, *' + p + 'nightcore*, *' + p + 'slowed*, *' + p + 'esquilo*'
  },
  {
    titulo: '🧠 IA, Visão & Pesquisas',
    texto: '🧠 *INTELIGÊNCIA ARTIFICIAL & PESQUISAS*\n\n' +
      '• *' + p + 'ia [pergunta]* | *' + p + 'grok [pergunta]* — Assistente IA\n' +
      '• *' + p + 'ver [pergunta]* — Analisa fotos e resolve questões\n' +
      '• *' + p + 'lerimg* — Extrai texto de fotos (OCR)\n' +
      '• *' + p + 'resumir* | *' + p + 'corrigir* | *' + p + 'sinopse* | *' + p + 'historia* | *' + p + 'codigo* | *' + p + 'conselho*\n' +
      '• *' + p + 'shazam* — Descobre a música do áudio | *' + p + 'nome [nome]* — Censo IBGE\n' +
      '• *' + p + 'roblox [user]* | *' + p + 'placar* | *' + p + 'wiki* | *' + p + 'img* | *' + p + 'skin* | *' + p + 'traduzir*'
  },
  {
    titulo: '🎵 Músicas, Memes & Downloads',
    texto: '🎵 *MÚSICAS, MEMES & DOWNLOADS*\n\n' +
      '• *' + p + 'play* / *' + p + 'play2* / *' + p + 'play3* [música] — Áudio ou clipe\n' +
      '• *' + p + 'baixar <link>* / *' + p + 'mp3 <link>* — YouTube, Pinterest, X, TikTok, IG\n' +
      '• *' + p + 'tiktok <link>* / *' + p + 'insta <link>* / *' + p + 'story @user* — Vídeos e stories\n' +
      '• *' + p + 'meme [som]* — Áudios de memes e efeitos sonoros\n' +
      '• *' + p + 'letra [música]* — Letra completa'
  },
  {
    titulo: '🩸 Jogo de Sangue, Loja & Apostas',
    texto: '🩸 *JOGO DE SANGUE, LOJA & APOSTAS*\n\n' +
      '• *' + p + 'saldo* | *' + p + 'perfil* | *' + p + 'rank* | *' + p + 'topricos* | *' + p + 'ranknivel* | *' + p + 'diario* | *' + p + 'caçar*\n' +
      '• *' + p + 'apostar* | *' + p + 'cassino* | *' + p + 'aviator* | *' + p + 'roletarussa* | *' + p + 'blackjack* | *' + p + 'bau [1-3]*\n' +
      '• *' + p + 'caraoucoroa* | *' + p + 'dadoaposta* | *' + p + 'apostacasada @u* (*' + p + 'aceitar* / *' + p + 'jogo*)\n' +
      '• *' + p + 'roubar @u* | *' + p + 'assaltar @u* (1-10%) | *' + p + 'doar @u*\n' +
      '• *' + p + 'mercado* | *' + p + 'comprar* | *' + p + 'equipar* | *' + p + 'titulos* | *' + p + 'bolsa* | *' + p + 'daritem @u*\n' +
      '• *' + p + 'cruz @u* (+10m) | *' + p + 'crucifixo @u* (+30m) | *' + p + 'curar* | *' + p + 'libertar @u* | *' + p + 'coletardrop*'
  },
  {
    titulo: '🎮 Jogos de Grupo, Utilidades & Staff',
    texto: '🎮 *JOGOS DE GRUPO, UTILIDADES & STAFF*\n\n' +
      '• *' + p + 'velha @u* (*' + p + 'jogar 1-9*) | *' + p + 'forca* (*' + p + 'letra* / *' + p + 'chutar*)\n' +
      '• *' + p + 'quiz* | *' + p + 'vf* (*' + p + 'resp*) | *' + p + 'akinator* | *' + p + 'duolingo* | *' + p + 'duovoz* | *' + p + 'duostatus*\n' +
      '• *' + p + 'qr* | *' + p + 'encurtar* | *' + p + 'senha* | *' + p + 'cpf* | *' + p + 'ip* | *' + p + 'cep* | *' + p + 'ddd* | *' + p + 'feriados*\n' +
      '• *' + p + 'calc* | *' + p + 'idade* | *' + p + 'contar* | *' + p + 'morse* | *' + p + 'binario* | *' + p + 'lembrete* | *' + p + 'enquete*\n' +
      '• *' + p + 'atividade* | *' + p + 'atividadediaria* | *' + p + 'sorteio* | *' + p + 'ativartoken* | *' + p + 'statustoken*\n' +
      '• *' + p + 'dono* | *' + p + 'relatorio* | *' + p + 'menuvip* | *' + p + 'menudono* | *' + p + 'ajuda*'
  }
];

const idsMenu2 = new Set();

async function comandoMenuEnquete(sock, msg, comando, args, from, responder, reagir) {
  if (comando !== 'menu2' && comando !== 'categorias') return false;
  await reagir('🧄');

  const idx = parseInt(args[0]) - 1;
  if (!isNaN(idx) && categoriasLista[idx]) {
    await responder(categoriasLista[idx].texto);
    return true;
  }

  const listaOpcoes = categoriasLista.map((c, i) => '*' + (i + 1) + '.* ' + c.titulo).join('\n');
  const sent = await sock.sendMessage(from, {
    text: '🧄 *ALLIUM BOT — MENU POR CATEGORIAS*\n\n' +
      listaOpcoes + '\n\n' +
      '👉 *Responda esta mensagem com o número (1 a 5)* ou use *' + p + 'menu2 1* a *5*!'
  }, { quoted: msg });

  if (sent?.key?.id) idsMenu2.add(sent.key.id);
  return true;
}

async function verificarRespostaMenu2(sock, msg, from, body) {
  const ctx = msg.message?.extendedTextMessage?.contextInfo;
  const quotedId = ctx?.stanzaId;
  if (!quotedId || !idsMenu2.has(quotedId)) return false;

  const num = parseInt((body || '').trim()) - 1;
  if (isNaN(num) || !categoriasLista[num]) return false;

  await sock.sendMessage(from, { text: categoriasLista[num].texto }, { quoted: msg });
  return true;
}

module.exports = { comandoMenuEnquete, processarVotoEnquete: async () => {}, verificarRespostaMenu2 };