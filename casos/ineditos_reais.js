const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const config = require('../config');

function curlAsync(args, timeout = 12000) {
  return new Promise(resolve => {
    execFile('curl', ['-4', '-s', '-L', '-k', '--max-time', '10', ...args], { timeout }, (err, stdout) => {
      resolve(err ? '' : String(stdout || ''));
    });
  });
}

async function comandoIneditosReais({ sock, from, remetente, msg, comando, args, responder, reagir }) {
  const p = config.prefixo || '*';
  const rawTxt = (msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '').trim();
  const resto = rawTxt.replace(/^\S+\s*/, '').trim();

  // 1. *toimg — Converte figurinha respondida em Imagem PNG!
  if (comando === 'toimg' || comando === 'figimg') {
    const quoted = msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const stickerMsg = quoted?.stickerMessage;
    if (!stickerMsg) return responder('🖼️ Responda a uma *figurinha* com *' + p + 'toimg* para converter em foto!');
    await reagir('🖼️');
    const id = Date.now();
    const inWebp = path.join('./dados', 'st_' + id + '.webp');
    const outPng = path.join('./dados', 'st_' + id + '.png');
    try {
      const stream = await downloadContentFromMessage(stickerMsg, 'sticker');
      let buf = Buffer.from([]);
      for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);
      fs.writeFileSync(inWebp, buf);

      await new Promise(r => execFile('ffmpeg', ['-y', '-i', inWebp, outPng], { timeout: 15000 }, r));
      if (fs.existsSync(outPng) && fs.statSync(outPng).size > 500) {
        await sock.sendMessage(from, { image: fs.readFileSync(outPng), caption: '🖼️ *Figurinha convertida em imagem!*' }, { quoted: msg });
        return true;
      }
      return responder('❌ Não consegui converter essa figurinha.');
    } finally {
      [inWebp, outPng].forEach(f => { try { if (fs.existsSync(f)) fs.unlinkSync(f); } catch {} });
    }
  }

  // 2. *ytbusca [termo] — Busca os Top 5 vídeos do YouTube com links
  if (comando === 'ytbusca' || comando === 'buscarvideo') {
    if (!resto) return responder('🔎 Use: *' + p + 'ytbusca [nome do vídeo ou música]*');
    await reagir('🔎');
    const proto = 'https:' + '//';
    const url = proto + 'www.youtube.' + 'com/results?search_query=' + encodeURIComponent(resto);
    const html = await curlAsync(['-A', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36', url], 15000);
    const matches = [...html.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"[\s\S]{0,500}?"title":\{"runs":\[\{"text":"([^"]+)"/g)];
    const vistos = new Set();
    const lista = [];
    for (const m of matches) {
      if (vistos.has(m[1])) continue;
      vistos.add(m[1]);
      const tit = m[2].replace(/\\u0026/g, '&').replace(/\\"/g, '"');
      lista.push('*' + (lista.length + 1) + '.* *' + tit + '*\n   🔗 ' + proto + 'youtu.' + 'be/' + m[1]);
      if (lista.length >= 5) break;
    }
    if (!lista.length) return responder('❌ Nenhum vídeo encontrado para *"' + resto + '"*.');
    return responder('🎬 *TOP 5 RESULTADOS NO YOUTUBE:*\n\n' + lista.join('\n\n'));
  }

  // 3. *clima5 [cidade] — Previsão estendida dos próximos 5 dias
  if (comando === 'clima5' || comando === 'semana') {
    if (!resto) return responder('🌦️ Use: *' + p + 'clima5 [cidade]* (ex: *' + p + 'clima5 Manaus*)');
    await reagir('🌦️');
    const proto = 'https:' + '//';
    const geoRaw = await curlAsync([proto + 'geocoding-api.open-meteo.' + 'com/v1/search?name=' + encodeURIComponent(resto) + '&count=1&language=pt&format=json']);
    try {
      const geo = JSON.parse(geoRaw || '{}')?.results?.[0];
      if (!geo) return responder('❌ Cidade *"' + resto + '"* não encontrada.');
      const metRaw = await curlAsync([proto + 'api.open-meteo.' + 'com/v1/forecast?latitude=' + geo.latitude + '&longitude=' + geo.longitude + '&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=5']);
      const d = JSON.parse(metRaw || '{}')?.daily;
      if (d?.time?.length) {
        const linhas = d.time.map((dt, i) => {
          const [y, m, dia] = dt.split('-');
          return '📅 *' + dia + '/' + m + '* ➔ 🌡️ *' + Math.round(d.temperature_2m_min[i]) + '°C* a *' + Math.round(d.temperature_2m_max[i]) + '°C* | 🌧️ Chuva: *' + (d.precipitation_probability_max[i] || 0) + '%*';
        });
        return responder('🌦️ *PREVISÃO DE 5 DIAS — ' + geo.name.toUpperCase() + ' (' + (geo.admin1 || geo.country) + ')*\n\n' + linhas.join('\n'));
      }
    } catch {}
    return responder('❌ Não consegui obter a previsão de 5 dias agora.');
  }

  // 4. *cronometro [segundos] — Contagem regressiva no grupo
  if (comando === 'cronometro' || comando === 'timer') {
    const segs = parseInt(args[0], 10);
    if (!segs || segs < 5 || segs > 600) return responder('⏱️ Use: *' + p + 'cronometro [5 a 600 segundos]*');
    setTimeout(() => {
      sock.sendMessage(from, { text: '⏰🔔 *TEMPO ESGOTADO (' + segs + 's)!* @' + remetente.split('@')[0], mentions: [remetente] }).catch(() => {});
    }, segs * 1000);
    return responder('⏱️ Cronômetro iniciado para *' + segs + ' segundo(s)*!');
  }

  return false;
}

module.exports = { comandoIneditosReais };
