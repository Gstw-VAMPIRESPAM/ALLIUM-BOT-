const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const config = require('../config');
const { textoBlocoAjuda } = require('./ajuda_blocos');

let _idxAlliumKey = 0;

function respostaLocalInteligente(q, p) {
  const t = q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  if (/tik|tok|tt|insta|ig|reels|youtube|yt|baixar|download|video|musica|play/.test(t)) {
    return (
      `📥 *COMO BAIXAR VÍDEOS E MÚSICAS:*\n\n` +
      `• *TikTok:* Envie *${p}tt <link>* ou *${p}tiktok <link>*.\n` +
      `• *Instagram / Reels:* Envie *${p}ig <link>* ou *${p}insta <link>*.\n` +
      `• *YouTube (Músicas/Vídeos):* Envie *${p}play [nome da música]* e responda *${p}1* (MP3 c/ capa e nome) ou *${p}2* (Vídeo MP4). Também pode usar *${p}yt <link>*.`
    );
  }
  if (/pet|familiar|caixapet|urubu|lobo|corvo|slot/.test(t)) {
    return (
      `🐾 *FAMILIARES (20 PETS EVOLUTIVOS):*\n\n` +
      `• *Comprar Caixa:* *${p}caixapet comum* (1M), *epica* (50M), *lendaria* (2.5B) ou *mitica* (100B).\n` +
      `• *Ver Todos:* *${p}listapets* | *Equipar:* *${p}equiparpet [nº]* | *Evoluir:* *${p}evoluirpet [1/2]*.\n` +
      `• *Habilidades:* *${p}coletarpet*, *${p}luacheiapet* e *${p}urubudopix* (responda vitória de aposta).`
    );
  }
  if (/habilidade|anime|atacar|mana|vida|hp|senzu|comprarhab/.test(t)) {
    return (
      `⚔️ *COMBATE & 225+ HABILIDADES DE ANIME:*\n\n` +
      `• *Seu Status:* *${p}vida* (mostra seus *1.000 HP* e *100 Mana*).\n` +
      `• *Catálogo:* *${p}habilidades* (escolha de *1 a 18* animes), compre com *${p}comprarhab [CÓDIGO]* (ex: *${p}comprarhab J14*) e ataque com *${p}atacar [CÓDIGO] @usuario*.\n` +
      `• *Cura:* *${p}senzu* (100k) restaura 100% HP/Mana e tira o nocaute.`
    );
  }
  if (/apostar|rr|slots|21|minas|casada|duelomoedas|cassino/.test(t)) {
    return (
      `🎰 *CASSINO & DUELOS PVP:*\n\n` +
      `• Use valores, sufixos (*k, m, b, t, sx*), porcentagens (*50%*) ou frações (*½, ¾, tudo*).\n` +
      `• *Jogos Solo:* *${p}apostar*, *${p}rr [val] [1-5 balas]*, *${p}slots*, *${p}21* (*${p}pedir*/*${p}parar*), *${p}minas* (*${p}cavar*/*${p}sacarminas*).\n` +
      `• *Duelos PvP:* *${p}casada @u [val]* (*${p}rolar*) e *${p}duelomoedas @u [val]* (*${p}d10*).`
    );
  }
  if (/cla|clã|guerra|bolsa|acao|acoes|investir/.test(t)) {
    return (
      `🏰 *CLÃS, BOLSA & INVESTIMENTOS:*\n\n` +
      `• *Clãs:* *${p}cla criar Nome* (50k), *${p}cla doar [val]* e *${p}guerra @lider [val]*.\n` +
      `• *Bolsa:* *${p}bolsa* | *${p}compraracao [SIGLA] [qtd]* | *${p}venderacao*.\n` +
      `• *Banco:* *${p}investir [val]* rende +12% por hora (*${p}resgatar*).`
    );
  }
  if (/vinil|capa|catbox|compactar|sticker|figurinha|meme/.test(t)) {
    return (
      `🎧 *MÍDIA, VINIL & STICKERS:*\n\n` +
      `• *${p}vinil:* Responda a um áudio/música para criar bolinha de vídeo com capa e disco girando.\n` +
      `• *${p}capa:* Mande *${p}capa* numa foto e depois *${p}capa* num áudio para embutir a capa.\n` +
      `• *${p}catbox:* Responda qualquer mídia para gerar link permanente | *${p}compactar:* reduz peso de vídeos.`
    );
  }
  if (/correio|anonim|quiz|rapido|termo|previsao|livro/.test(t)) {
    return (
      `🎮 *JOGOS, CORREIO & CONSULTAS:*\n\n` +
      `• *${p}correio @u/55... [msg]* ou *${p}correio grupo Nome | msg* (envia mensagem anônima).\n` +
      `• *${p}quiz* (10s), *${p}rapido* (10s), *${p}termo*, *${p}previsao [bairro/cidade]*, *${p}livro [nome]* (PDF).`
    );
  }
  return null;
}

async function comandoAlliumHelper({ msg, comando, responder, reagir }) {
  if (!['allium', 'alliumbot', 'suporte'].includes(comando)) return false;

  const p = config.prefixo || '*';
  const rawTxt = (msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '').trim();
  const pergunta = rawTxt.replace(/^\S+\s*/, '').trim();

  if (!pergunta) {
    return responder(`🦇 *ASSISTENTE ALLIUM*\nPergunte qualquer dúvida sobre o bot!\nEx: *${p}allium como baixo vídeos do tiktok?*`);
  }

  await reagir('🦇');
  const local = respostaLocalInteligente(pergunta, p);

  const keys = (process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || process.env.API_KEY || '')
    .split(',').map(k => k.trim()).filter(Boolean);

  if (keys.length) {
    const manual = [1, 2, 3, 4].map(n => textoBlocoAjuda(n, p)).join('\n\n');
    const prompt = `Você é o Allium, assistente oficial deste bot de WhatsApp (prefixo "${p}"). Responda a dúvida do usuário de forma clara e direta usando o manual:\n\n${manual}\n\nPergunta: ${pergunta}`;
    const proto = 'https:' + '//';
    const tmp = path.join('./dados', 'allium_q_' + Date.now() + '.json');
    fs.writeFileSync(tmp, JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }));
    try {
      for (let i = 0; i < Math.min(keys.length, 4); i++) {
        const key = keys[(_idxAlliumKey + i) % keys.length];
        const url = proto + 'generativelanguage.googleapis.' + 'com/v1beta/models/gemini-2.5-flash:generateContent?key=' + key;
        try {
          const out = execFileSync('curl', ['-4', '-s', '-k', '--max-time', '12', '-H', 'Content-Type: application/json', '-X', 'POST', '--data-binary', '@' + tmp, url], { encoding: 'utf8' });
          const j = JSON.parse(out || '{}');
          const resp = j?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (resp) {
            _idxAlliumKey = (_idxAlliumKey + i + 1) % keys.length;
            return responder('🦇 *ALLIUM RESPONDE:*\n\n' + resp.trim());
          }
        } catch {}
      }
    } finally {
      try { if (fs.existsSync(tmp)) fs.unlinkSync(tmp); } catch {}
    }
  }

  if (local) return responder(local);
  return responder(`🦇 *ALLIUM:* Pergunte sobre *downloads (tiktok/ig/play)*, *pets*, *habilidades de anime*, *apostas*, *clãs*, *bolsa*, *vinil* ou *correio anônimo*!`);
}

module.exports = { comandoAlliumHelper };
