const { execFileSync } = require('child_process');

function wmoDesc(code) {
  if (code === 0) return '☀️ Céu limpo';
  if ([1, 2].includes(code)) return '⛅ Parcialmente nublado';
  if (code === 3) return '☁️ Nublado';
  if ([45, 48].includes(code)) return '🌫️ Neblina';
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return '🌧️ Chuva';
  if ([95, 96, 99].includes(code)) return '⛈️ Tempestade com raios';
  return '🌤️ Tempo instável';
}

function buscarCoordenadas(local) {
  const proto = 'https:' + '//';
  // 1. Tenta Open-Meteo Geocoding
  try {
    const uGeo = proto + 'geocoding-api.open-meteo.' + 'com/v1/search?name=' + encodeURIComponent(local) + '&count=1&language=pt&format=json';
    const rGeo = JSON.parse(execFileSync('curl', ['-4', '-s', '-L', '-k', '--max-time', '8', uGeo], { encoding: 'utf8' }) || '{}');
    if (rGeo?.results?.[0]) {
      const l = rGeo.results[0];
      return { lat: l.latitude, lon: l.longitude, nome: [l.name, l.admin1, l.country].filter(Boolean).join(', ') };
    }
  } catch {}

  // 2. Fallback OpenStreetMap (Nominatim) — acha QUALQUER bairro de Manaus ou do Brasil!
  const consultas = [local, local + ', Manaus, Amazonas, Brasil', local + ', Brasil'];
  for (const q of consultas) {
    try {
      const uNom = proto + 'nominatim.openstreetmap.' + 'org/search?q=' + encodeURIComponent(q) + '&format=json&limit=1';
      const rNom = JSON.parse(execFileSync('curl', ['-4', '-s', '-L', '-k', '--max-time', '8', '-A', 'AlliumBot/1.0', uNom], { encoding: 'utf8' }) || '[]');
      if (Array.isArray(rNom) && rNom[0]) {
        return { lat: rNom[0].lat, lon: rNom[0].lon, nome: rNom[0].display_name.split(',').slice(0, 3).join(',').trim() };
      }
    } catch {}
  }
  return null;
}

async function comandoPrevisaoHoje({ msg, comando, texto, responder, reagir }) {
  if (!['previsao', 'previsão', 'amanha', 'amanhã', 'tempohoje', 'climahoje'].includes(comando)) return false;

  const rawMsg = msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '';
  let rawLimpo = (rawMsg ? rawMsg.replace(/^\S+\s*/, '') : (texto || '')).trim();
  const ehAmanha = comando === 'amanha' || comando === 'amanhã' || /^amanh[aã]\b/i.test(rawLimpo);
  const local = rawLimpo.replace(/^amanh[aã]\s*/i, '').trim();
  if (!local) {
    return responder('🌦️ Digite a cidade ou bairro!\nEx: *' + '*previsao Manaus* ou *' + '*previsao Jorge Teixeira*');
  }

  await reagir('🌦️');
  const proto = 'https:' + '//';

  try {
    const lugar = buscarCoordenadas(local);
    if (!lugar) return responder('❌ Não encontrei o local *"' + local + '"*. Tente colocar *Bairro, Manaus*!');

    const uMet = proto + 'api.open-meteo.' + 'com/v1/forecast?latitude=' + lugar.lat + '&longitude=' + lugar.lon +
      '&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code' +
      '&hourly=temperature_2m,precipitation_probability' +
      '&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
      '&timezone=auto&forecast_days=2';
    const met = JSON.parse(execFileSync('curl', ['-4', '-s', '-L', '-k', '--max-time', '10', uMet], { encoding: 'utf8' }) || '{}');

        const cur = met.current || {};
    const day = met.daily || {};
    const hr = met.hourly || {};
    if (ehAmanha) {
      return responder(
        "🌦️ *PREVISÃO DO TEMPO PARA AMANHÃ*\n" +
        "📍 *Local:* " + lugar.nome + "\n\n" +
        "📊 *Mín / Máx Amanhã:* ❄️ " + (day.temperature_2m_min?.[1] ?? "?") + "°C  |  🔥 " + (day.temperature_2m_max?.[1] ?? "?") + "°C\n" +
        "☔ *Chance máx. de chuva:* *" + (day.precipitation_probability_max?.[1] ?? 0) + "%*\n\n" +
        "🕒 *AO LONGO DE AMANHÃ:*\n" +
        "🌅 *Manhã (09h):* " + (hr.temperature_2m?.[33] ?? "?") + "°C _(Chuva: " + (hr.precipitation_probability?.[33] ?? 0) + "%)_\n" +
        "☀️ *Tarde (15h):* " + (hr.temperature_2m?.[39] ?? "?") + "°C _(Chuva: " + (hr.precipitation_probability?.[39] ?? 0) + "%)_\n" +
        "🌙 *Noite (21h):* " + (hr.temperature_2m?.[45] ?? "?") + "°C _(Chuva: " + (hr.precipitation_probability?.[45] ?? 0) + "%)_"
      );
    }

    return responder(
      '🌦️ *PREVISÃO DO TEMPO PARA HOJE*\n' +
      '📍 *Local:* ' + lugar.nome + '\n\n' +
      '🌡️ *Agora (Tempo Real):* *' + cur.temperature_2m + '°C* (Sensação: ' + cur.apparent_temperature + '°C)\n' +
      '💧 *Umidade:* ' + cur.relative_humidity_2m + '% | 💨 *Vento:* ' + cur.wind_speed_10m + ' km/h\n' +
      '☁️ *Condição atual:* ' + wmoDesc(cur.weather_code) + '\n' +
      '📊 *Mín / Máx Hoje:* ❄️ ' + (day.temperature_2m_min?.[0] ?? '?') + '°C  |  🔥 ' + (day.temperature_2m_max?.[0] ?? '?') + '°C\n' +
      '☔ *Chance máx. de chuva hoje:* *' + (day.precipitation_probability_max?.[0] ?? 0) + '%*\n\n' +
      '🕒 *AO LONGO DO DIA:*\n' +
      '🌅 *Manhã (09h):* ' + (hr.temperature_2m?.[9] ?? '?') + '°C _(Chuva: ' + (hr.precipitation_probability?.[9] ?? 0) + '%)_\n' +
      '☀️ *Tarde (15h):* ' + (hr.temperature_2m?.[15] ?? '?') + '°C _(Chuva: ' + (hr.precipitation_probability?.[15] ?? 0) + '%)_\n' +
      '🌙 *Noite (21h):* ' + (hr.temperature_2m?.[21] ?? '?') + '°C _(Chuva: ' + (hr.precipitation_probability?.[21] ?? 0) + '%)_'
    );
  } catch {
    return responder('❌ Erro ao consultar a previsão do tempo agora.');
  }
}

module.exports = { comandoPrevisaoHoje };
