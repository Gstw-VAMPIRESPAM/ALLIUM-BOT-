const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');

function verificarVipOuDono(remetente) {
  const num = (remetente || '').replace(/\D/g, '');
  if (!num) return false;
  try {
    const cfg = require('../config');
    const dono = (cfg.numeroDono || cfg.dono || '').replace(/\D/g, '');
    if (dono && num.includes(dono)) return true;
    if (Array.isArray(cfg.vips) && cfg.vips.some(v => String(v).replace(/\D/g, '') === num)) return true;
  } catch {}
  try {
    const pathDados = './dados';
    for (const arq of fs.readdirSync(pathDados)) {
      if (!arq.endsWith('.json')) continue;
      const conteudo = fs.readFileSync(pathDados + '/' + arq, 'utf8');
      if (conteudo.includes(num)) {
        const j = JSON.parse(conteudo);
        if (Array.isArray(j) && j.some(x => String(x).replace(/\D/g, '') === num)) return true;
        if (j && typeof j === 'object') {
          const u = j[remetente] || j[num + '@s.whatsapp.net'] || j[num];
          if (u && (u.vip === true || u.isVip === true || (typeof u.vipExpira === 'number' && u.vipExpira > Date.now()))) return true;
          if (Array.isArray(j.vips) && j.vips.some(v => String(v).replace(/\D/g, '') === num)) return true;
        }
      }
    }
  } catch {}
  return false;
}

const SESSOES_PROF = new Map();

const MAPA_IDIOMAS = {
  alemao: { nome: 'alemão', tts: 'de' },
  de: { nome: 'alemão', tts: 'de' },
  ingles: { nome: 'inglês', tts: 'en' },
  en: { nome: 'inglês', tts: 'en' },
  espanhol: { nome: 'espanhol', tts: 'es' },
  es: { nome: 'espanhol', tts: 'es' },
  frances: { nome: 'francês', tts: 'fr' },
  fr: { nome: 'francês', tts: 'fr' },
  italiano: { nome: 'italiano', tts: 'it' },
  it: { nome: 'italiano', tts: 'it' },
  japones: { nome: 'japonês', tts: 'ja' },
  ja: { nome: 'japonês', tts: 'ja' },
  coreano: { nome: 'coreano', tts: 'ko' },
  ko: { nome: 'coreano', tts: 'ko' }
};

function getGeminiKey() {
  return (process.env.PROFESSOR_GEMINI_KEY || process.env.GEMINI_API_KEY || process.env.API_KEY || '').trim();
}

function chamarGemini(parts, sessaoObj = null) {
  const key = getGeminiKey();
  if (!key) throw new Error('SEM_KEY');
  const proto = 'https:/' + '/';
  const url = proto + 'generativelanguage.googleapis' + '.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + key;
  const payload = JSON.stringify({ contents: [{ role: 'user', parts }] });
  const tmpJson = path.join('./dados', 'gem_' + Date.now() + '.json');
  fs.writeFileSync(tmpJson, payload);
  try {
    const out = execFileSync('curl', [
      '-4', '-s', '-k', '--max-time', '25',
      '-H', 'Content-Type: application/json',
      '-X', 'POST',
      '--data-binary', '@' + tmpJson,
      url
    ], { encoding: 'utf8' });
    const j = JSON.parse(out || '{}');
    const txt = j?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!txt) throw new Error(j?.error?.message || 'Resposta vazia do Gemini');
    return txt;
  } finally {
    try { fs.unlinkSync(tmpJson); } catch {}
  }
}

function gerarAudioTts(textoFrase, langCode, lento) {
  const proto = 'https:/' + '/';
  const speed = lento ? '0.24' : '1';
  const url = proto + 'translate.google' + '.com/translate_tts?ie=UTF-8&q=' + encodeURIComponent(textoFrase) + '&tl=' + langCode + '&ttsspeed=' + speed + '&client=tw-ob';
  const outMp3 = path.join('./dados', 'tts_' + (lento ? 'slow_' : 'norm_') + Date.now() + '.mp3');
  execFileSync('curl', ['-4', '-s', '-L', '-k', '-A', 'Mozilla/5.0', url, '-o', outMp3]);
  return outMp3;
}

async function enviarLicaoComAudios(sock, from, msg, sessao, textoIa) {
  await sock.sendMessage(from, { text: textoIa }, { quoted: msg });
  const mFrase = textoIa.match(/FRASE_ALVO:\s*(.+)/i);
  if (mFrase && mFrase[1]) {
    const fraseLimpa = mFrase[1].replace(/[*_"`]/g, '').trim();
    sessao.ultimaFrase = fraseLimpa;
    try {
      const mp3Normal = gerarAudioTts(fraseLimpa, sessao.tts, false);
      await sock.sendMessage(from, { audio: fs.readFileSync(mp3Normal), mimetype: 'audio/mpeg', ptt: true }, { quoted: msg });
      fs.unlinkSync(mp3Normal);

      const mp3Lento = gerarAudioTts(fraseLimpa, sessao.tts, true);
      await sock.sendMessage(from, { audio: fs.readFileSync(mp3Lento), mimetype: 'audio/mpeg', ptt: true }, { quoted: msg });
      fs.unlinkSync(mp3Lento);
    } catch {}
  }
}

async function gerenciarProfessor({ sock, from, remetente, msg, comando, consulta, responder, reagir }) {
  const isGrupo = (from || '').endsWith('@g.us');
  const chaveSessao = (remetente || from).split(':')[0];

  if (comando === 'sairprof' || comando === 'pararprof') {
    if (SESSOES_PROF.delete(chaveSessao)) {
      return responder('🎓 *Modo Professor Particular encerrado!* Até a próxima aula.');
    }
    return responder('ℹ️ Você não está em uma aula ativa agora.');
  }

  if (comando === 'professor' || comando === 'prof') {
    if (isGrupo) {
      return responder('🎓 *O Professor Particular atende apenas no PV (Privado)!*\nChame o bot no privado e envie *' + '*professor [idioma]* para praticar sem interromper o grupo nem o *' + '*duovoz*.');
    }
    if (!verificarVipOuDono(chaveSessao)) {
      return responder('👑 *Recurso Exclusivo VIP!*\nO Professor Particular de pronúncia no PV é exclusivo para membros *VIP*.');
    }
    const raw = (consulta || 'alemao').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    const infoId = MAPA_IDIOMAS[raw] || { nome: consulta || 'alemão', tts: 'de' };

    if (!getGeminiKey()) {
      return responder('⚠️ Configure sua *GEMINI_API_KEY* (ou *PROFESSOR_GEMINI_KEY*) no .env primeiro!');
    }

    await reagir('🎓');
    const totalKeys = Math.max(1, getListaKeysProf().length);
    const keyFixa = idxProfKey % totalKeys;
    idxProfKey = (idxProfKey + 1) % totalKeys;
    const sessao = { idioma: infoId.nome, tts: infoId.tts, nivel: 1, ultimaFrase: '', keyIdx: keyFixa };
    SESSOES_PROF.set(chaveSessao, sessao);

    const promptInicial =
      `Quero que você aja como meu professor particular de ${sessao.idioma} focado em pronúncia, entonação e compreensão. ` +
      `Comece agora com a Aula 1 (frase curta e útil do dia a dia). Siga EXATAMENTE este formato:\n` +
      `FRASE_ALVO: <apenas a frase em ${sessao.idioma}, sem tradução nesta linha>\n` +
      `🇧🇷 *Tradução:* <tradução em português>\n` +
      `🗣️ *Pronúncia (PT-BR):* <guia aproximado para brasileiros destacando as SÍLABAS TÔNICAS em MAIÚSCULO e pausas com |>\n` +
      `💡 *Dica de entonação:* <dica rápida de como soar natural>\n\n` +
      `Depois avise que vou enviar 2 áudios (normal e bem devagar) e que basta responder com um áudio falando a frase (ou digitar *sairprof para encerrar).`;

    try {
      const resp = chamarGemini([{ text: promptInicial }], sessao);
      await enviarLicaoComAudios(sock, from, msg, sessao, resp);
      return true;
    } catch (e) {
      SESSOES_PROF.delete(chaveSessao);
      return responder('❌ Erro ao iniciar Professor IA: ' + e.message);
    }
  }

  // Intercepta ÁUDIO ou TEXTO enviado durante a aula ativa (sem precisar de prefixo!)
  const sessaoAtiva = SESSOES_PROF.get(chaveSessao);
  const audioMsg = msg?.message?.audioMessage;

  if (!isGrupo && sessaoAtiva && audioMsg && !comando) {
    await reagir('👂');
    try {
      const audioBuf = await downloadMediaMessage(msg, 'buffer', {});
      const b64Audio = audioBuf.toString('base64');

      const promptAvaliacao =
        `Você é meu professor particular de ${sessaoAtiva.idioma} focado em pronúncia, entonação e compreensão. ` +
        `A frase que eu deveria pronunciar era: "${sessaoAtiva.ultimaFrase}". ` +
        `Ouça atentamente o meu áudio anexo e faça:\n` +
        `1. Avalie minha pronúncia palavra por palavra.\n` +
        `2. Diga exatamente quais sons eu errei (se houver) e dê dicas práticas de como posicionar a boca, os lábios ou a língua para corrigir.\n` +
        `3. Dê uma nota de 0 a 10 para minha pronúncia e entonação.\n` +
        `4. Em seguida, envie a PRÓXIMA frase para eu praticar (aumentando um pouco a dificuldade se eu fui bem, ou reforçando se precisei melhorar), seguindo obrigatoriamente este bloco no final:\n` +
        `FRASE_ALVO: <apenas a nova frase em ${sessaoAtiva.idioma}>\n` +
        `🇧🇷 *Tradução:* <tradução>\n` +
        `🗣️ *Pronúncia (PT-BR):* <guia destacando SÍLABAS TÔNICAS em MAIÚSCULO e pausas |>\n` +
        `💡 *Dica de entonação:* <dica prática>`;

      const avaliacao = chamarGemini([
        { text: promptAvaliacao },
        { inlineData: { mimeType: 'audio/ogg', data: b64Audio } }
      ], sessaoAtiva);

      sessaoAtiva.nivel += 1;
      await enviarLicaoComAudios(sock, from, msg, sessaoAtiva, avaliacao);
      return true;
    } catch (e) {
      return responder('❌ Não consegui analisar seu áudio agora (' + e.message + '). Tente gravar novamente!');
    }
  }

  return false;
}

module.exports = { gerenciarProfessor };
