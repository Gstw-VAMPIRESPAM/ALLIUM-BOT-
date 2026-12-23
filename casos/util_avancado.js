const { execFile } = require('child_process');
const config = require('../config');

let _idxUtilKey = 0;

function curlAsync(args, timeout = 12000) {
  return new Promise(resolve => {
    execFile('curl', ['-4', '-s', '-L', '-k', '--max-time', '10', ...args], { timeout }, (err, stdout) => {
      resolve(err ? '' : String(stdout || ''));
    });
  });
}

function pedirGeminiRapido(prompt) {
  return new Promise(resolve => {
    const keys = (process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || process.env.API_KEY || '')
      .split(',').map(k => k.trim()).filter(Boolean);
    if (!keys.length) return resolve(null);

    const proto = 'https:' + '//';
    const key = keys[_idxUtilKey++ % keys.length];
    const url = proto + 'generativelanguage.googleapis.' + 'com/v1beta/models/gemini-2.5-flash:generateContent?key=' + key;
    const payload = JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] });

    curlAsync(['-H', 'Content-Type: application/json', '-X', 'POST', '-d', payload, url], 15000).then(out => {
      try {
        const j = JSON.parse(out || '{}');
        resolve(j?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null);
      } catch {
        resolve(null);
      }
    });
  });
}

async function comandoUtilAvancado({ msg, comando, args, responder, reagir }) {
  const p = config.prefixo || '*';
  const rawTxt = (msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '').trim();
  const resto = rawTxt.replace(/^\S+\s*/, '').trim();
  const citada = msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
  const textoCitado = (citada?.conversation || citada?.extendedTextMessage?.text || citada?.imageMessage?.caption || '').trim();

  // 1. *resumir — Resume texto enviado ou mensagem respondida em 3 tópicos
  if (comando === 'resumir') {
    const alvo = resto || textoCitado;
    if (!alvo || alvo.length < 20) return responder('📝 Responda a um texto longo com *' + p + 'resumir* ou envie *' + p + 'resumir [texto]*!');
    await reagir('📝');
    const resp = await pedirGeminiRapido('Resuma o texto abaixo em português em 3 a 4 tópicos curtos e diretos com bullet points:\n\n' + alvo.slice(0, 4000));
    if (resp) return responder('📝 *RESUMO:*\n\n' + resp);
    return responder('❌ Não consegui resumir agora (verifique sua chave Gemini).');
  }

  // 2. *corrigir — Corrige português e pontuação
  if (comando === 'corrigir') {
    const alvo = resto || textoCitado;
    if (!alvo) return responder('✍️ Use: *' + p + 'corrigir [frase ou texto]* (ou responda a uma mensagem)');
    await reagir('✍️');
    const resp = await pedirGeminiRapido('Corrija a gramática, ortografia e pontuação do texto abaixo em português, devolvendo apenas o texto corrigido sem explicações extras:\n\n' + alvo.slice(0, 3000));
    if (resp) return responder('✍️ *TEXTO CORRIGIDO:*\n\n' + resp);
    return responder('❌ Não consegui corrigir agora.');
  }

  // 3. *moeda [valor] [DE] [PARA] — Conversor em tempo real (AwesomeAPI)
  if (comando === 'moeda' || comando === 'converter') {
    const qtd = parseFloat(String(args[0] || '1').replace(',', '.'));
    const de = String(args[1] || 'USD').toUpperCase().replace(/[^A-Z]/g, '');
    const para = String(args[2] || 'BRL').toUpperCase().replace(/[^A-Z]/g, '');
    if (isNaN(qtd) || qtd <= 0 || !de || !para) {
      return responder('💱 Use: *' + p + 'moeda [valor] [DE] [PARA]*\nExemplos: *' + p + 'moeda 100 USD BRL* | *' + p + 'moeda 50 EUR BRL* | *' + p + 'moeda 1 BTC BRL*');
    }
    await reagir('💱');
    const proto = 'https:' + '//';
    const out = await curlAsync([proto + 'https://awesomeapi.com.' + 'br/json/last/' + de + '-' + para]);
    try {
      const j = JSON.parse(out || '{}');
      const par = j[de + para];
      if (par?.bid) {
        const unit = parseFloat(par.bid);
        const total = qtd * unit;
        return responder(
          '💱 *CONVERSOR DE MOEDAS*\n\n' +
          '💵 *' + qtd.toLocaleString('pt-BR') + ' ' + de + '* = *' + total.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 }) + ' ' + para + '*\n' +
          '📈 _Cotação unitária: 1 ' + de + ' = ' + unit.toLocaleString('pt-BR', { maximumFractionDigits: 4 }) + ' ' + para + '_'
        );
      }
    } catch {}
    return responder('❌ Par de moedas não encontrado (*' + de + ' -> ' + para + '*). Tente *USD*, *EUR*, *GBP*, *ARS*, *BTC* ou *ETH*.');
  }

  // 4. *ip [endereço] — Geolocalização e provedor de IP público
  if (comando === 'ip') {
    const alvoIp = String(args[0] || '').trim();
    if (!alvoIp) return responder('🌐 Use: *' + p + 'ip [endereço IP]* (ex: *' + p + 'ip 8.8.8.8*)');
    await reagir('🌐');
    const proto = 'https:' + '//';
    const out = await curlAsync([proto + 'ipwho.' + 'is/' + encodeURIComponent(alvoIp)]);
    try {
      const j = JSON.parse(out || '{}');
      if (j?.success) {
        return responder(
          '🌐 *CONSULTA DE IP — ' + j.ip + '*\n\n' +
          '🏳️ *País:* ' + j.country + ' (' + j.country_code + ')\n' +
          '📍 *Região/Cidade:* ' + j.region + ' — ' + j.city + '\n' +
          '📡 *Provedor (ISP):* ' + (j.connection?.isp || j.connection?.org || 'N/A') + '\n' +
          '🕒 *Fuso:* ' + (j.timezone?.id || 'N/A')
        );
      }
    } catch {}
    return responder('❌ IP inválido ou privado.');
  }

  return false;
}

module.exports = { comandoUtilAvancado };
