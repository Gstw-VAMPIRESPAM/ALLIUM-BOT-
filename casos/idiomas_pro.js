const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

let idxIdKey = 0;

const LANG_TTS = {
  alemao: 'de', de: 'de',
  ingles: 'en', en: 'en',
  espanhol: 'es', es: 'es',
  frances: 'fr', fr: 'fr',
  italiano: 'it', it: 'it',
  japones: 'ja', ja: 'ja',
  coreano: 'ko', ko: 'ko',
  russo: 'ru', ru: 'ru'
};

function chamarGeminiIdiomas(prompt) {
  const keys = (process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || process.env.API_KEY || '')
    .split(',').map(k => k.trim()).filter(Boolean);
  if (!keys.length) throw new Error('Nenhuma GEMINI_API_KEY no .env');

  const proto = 'https:/' + '/';
  const payload = JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }] });
  const tmp = path.join('./dados', 'idp_' + Date.now() + '.json');
  fs.writeFileSync(tmp, payload);

  let ult = 'Erro na API';
  try {
    for (let i = 0; i < keys.length; i++) {
      const key = keys[(idxIdKey + i) % keys.length];
      const url = proto + 'generativelanguage.googleapis' + '.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + key;
      try {
        const out = execFileSync('curl', [
          '-4', '-s', '-k', '--max-time', '25',
          '-H', 'Content-Type: application/json',
          '-X', 'POST',
          '--data-binary', '@' + tmp,
          url
        ], { encoding: 'utf8' });
        const j = JSON.parse(out || '{}');
        const txt = j?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (txt) {
          idxIdKey = (idxIdKey + i + 1) % keys.length;
          return txt;
        }
        ult = j?.error?.message || 'Limite atingido';
      } catch (e) { ult = e.message; }
    }
    throw new Error(ult);
  } finally {
    try { fs.unlinkSync(tmp); } catch {}
  }
}

function baixarTts(frase, tl, lento = false) {
  const proto = 'https:/' + '/';
  const speed = lento ? '0.24' : '1';
  const u = proto + 'translate.google' + '.com/translate_tts?ie=UTF-8&q=' + encodeURIComponent(frase.slice(0, 200)) + '&tl=' + tl + '&ttsspeed=' + speed + '&client=tw-ob';
  const out = path.join('./dados', 'idtts_' + (lento ? 's_' : 'n_') + Date.now() + '.mp3');
  execFileSync('curl', ['-4', '-s', '-L', '-k', '-A', 'Mozilla/5.0', u, '-o', out]);
  return out;
}

async function comandoIdiomasPro({ sock, from, msg, comando, responder, reagir }) {
  const cmds = ['vocabulario', 'dialogo', 'pronuncia', 'gramatica'];
  if (!cmds.includes(comando)) return false;

  const rawMsg = msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '';
  const arg = (rawMsg ? rawMsg.replace(/^\S+\s*/, '') : '').trim();
  const partes = arg.split(/\s+/);
  const idiomaRaw = (partes[0] || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const resto = partes.slice(1).join(' ').trim();
  const tl = LANG_TTS[idiomaRaw] || 'en';

  if (!arg) {
    return responder(
      '📚 *FERRAMENTAS DE IDIOMAS:*\n\n' +
      '• *' + '*pronuncia [idioma] [palavra/frase]* — Guia sílaba por sílaba + 2 áudios\n' +
      '• *' + '*vocabulario [idioma] [tema]* — 8 palavras essenciais + áudio\n' +
      '• *' + '*dialogo [idioma] [situação]* — Conversa realista + áudio\n' +
      '• *' + '*gramatica [idioma] [dúvida]* — Regras fáceis com exemplos'
    );
  }

  await reagir('🗣️');

  try {
    if (comando === 'pronuncia') {
      const alvo = resto || arg;
      const idiomaNome = LANG_TTS[idiomaRaw] ? partes[0] : 'idioma da frase';
      const prompt =
        `Ensine um brasileiro a pronunciar perfeitamente em ${idiomaNome}: "${alvo}".\n` +
        `Responda neste formato curto:\n` +
        `🗣️ *Como soa (PT-BR):* <escreva como se lê em português destacando a SÍLABA TÔNICA em MAIÚSCULO>\n` +
        `👄 *Posição da boca/língua:* <dica prática de como articular os sons difíceis>\n` +
        `🇧🇷 *Significado:* <tradução rápida>`;
      const resp = chamarGeminiIdiomas(prompt);
      await sock.sendMessage(from, { text: '🎯 *GUIA DE PRONÚNCIA — ' + alvo + '*\n\n' + resp }, { quoted: msg });
      try {
        const f1 = baixarTts(alvo, tl, false);
        await sock.sendMessage(from, { audio: fs.readFileSync(f1), mimetype: 'audio/mpeg', ptt: true }, { quoted: msg });
        fs.unlinkSync(f1);
        const f2 = baixarTts(alvo, tl, true);
        await sock.sendMessage(from, { audio: fs.readFileSync(f2), mimetype: 'audio/mpeg', ptt: true }, { quoted: msg });
        fs.unlinkSync(f2);
      } catch {}
      return true;
    }

    if (comando === 'vocabulario') {
      const tema = resto || 'dia a dia';
      const prompt =
        `Crie uma lista prática com 8 palavras ou expressões essenciais em ${partes[0]} sobre o tema "${tema}".\n` +
        `Para cada uma, coloque: palavra original — tradução — (pronúncia aproximada em PT-BR com TÔNICA em maiúsculo).\n` +
        `No final, coloque uma linha separada começando com AUDIO_EXEMPLO: <uma frase curta usando 2 dessas palavras em ${partes[0]}>.`;
      const resp = chamarGeminiIdiomas(prompt);
      const mAudio = resp.match(/AUDIO_EXEMPLO:\s*(.+)/i);
      const textoLimpo = resp.replace(/AUDIO_EXEMPLO:.+/i, '').trim();
      await responder('📖 *VOCABULÁRIO (' + partes[0].toUpperCase() + ' — ' + tema.toUpperCase() + ')*\n\n' + textoLimpo);
      if (mAudio && mAudio[1]) {
        try {
          const mp3 = baixarTts(mAudio[1].replace(/[*_"`]/g, '').trim(), tl, false);
          await sock.sendMessage(from, { audio: fs.readFileSync(mp3), mimetype: 'audio/mpeg', ptt: true }, { quoted: msg });
          fs.unlinkSync(mp3);
        } catch {}
      }
      return true;
    }

    if (comando === 'dialogo') {
      const sit = resto || 'cumprimentos e apresentação';
      const prompt =
        `Crie um diálogo curto e natural (4 falas entre A e B) em ${partes[0]} sobre "${sit}".\n` +
        `Mostre cada fala com: frase original, tradução em português e pronúncia aproximada em PT-BR.\n` +
        `No final, adicione AUDIO_DIALOGO: <apenas as 4 falas originais em ${partes[0]} separadas por ponto>.`;
      const resp = chamarGeminiIdiomas(prompt);
      const mDial = resp.match(/AUDIO_DIALOGO:\s*(.+)/i);
      const textoLimpo = resp.replace(/AUDIO_DIALOGO:.+/i, '').trim();
      await responder('💬 *DIÁLOGO PRÁTICO (' + partes[0].toUpperCase() + ')*\n\n' + textoLimpo);
      if (mDial && mDial[1]) {
        try {
          const mp3 = baixarTts(mDial[1].replace(/[*_"`]/g, '').trim(), tl, false);
          await sock.sendMessage(from, { audio: fs.readFileSync(mp3), mimetype: 'audio/mpeg', ptt: true }, { quoted: msg });
          fs.unlinkSync(mp3);
        } catch {}
      }
      return true;
    }

    if (comando === 'gramatica') {
      const duvida = resto || 'estrutura básica de frases';
      const prompt =
        `Explique de forma simples, direta e sem termos complicados a seguinte regra de ${partes[0]}: "${duvida}".\n` +
        `Dê macetes fáceis para brasileiros e 3 exemplos práticos com tradução e pronúncia aproximada.`;
      const resp = chamarGeminiIdiomas(prompt);
      return responder('📐 *GRAMÁTICA FÁCIL (' + partes[0].toUpperCase() + ')*\n\n' + resp);
    }
  } catch (e) {
    return responder('❌ Erro no módulo de idiomas: ' + e.message);
  }

  return false;
}

module.exports = { comandoIdiomasPro };
