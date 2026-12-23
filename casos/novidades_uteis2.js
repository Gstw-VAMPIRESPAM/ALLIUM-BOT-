const crypto = require('crypto');
const { execFile } = require('child_process');
const config = require('../config');

function curlAsync(args, timeout = 12000) {
  return new Promise(resolve => {
    execFile('curl', ['-4', '-s', '-L', '-k', '--max-time', '10', ...args], { timeout }, (err, stdout) => {
      resolve(err ? '' : String(stdout || ''));
    });
  });
}

async function comandoNovidadesUteis2({ sock, from, remetente, msg, comando, args, responder, reagir }) {
  const p = config.prefixo || '*';
  const rawTxt = (msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '').trim();
  const resto = rawTxt.replace(/^\S+\s*/, '').trim();

  // 1. *sorteartime [qtd_times] [nome1, nome2, ...] — Divide jogadores em times aleatórios
  if (comando === 'sorteartime' || comando === 'times') {
    const qtdTimes = parseInt(args[0], 10);
    const listaStr = rawTxt.replace(/^\S+\s+\d+\s*/, '').trim();
    const nomes = listaStr.split(',').map(x => x.trim()).filter(Boolean);
    if (isNaN(qtdTimes) || qtdTimes < 2 || nomes.length < qtdTimes) {
      return responder('⚽ Use: *' + p + 'sorteartime [qtd_times] [nome1, nome2, nome3, ...]*\nEx: *' + p + 'sorteartime 2 João, Pedro, Lucas, Marcos*');
    }
    const embaralhados = [...nomes].sort(() => crypto.randomInt(-1, 2));
    const times = Array.from({ length: qtdTimes }, () => []);
    embaralhados.forEach((n, i) => times[i % qtdTimes].push(n));

    const txt = times.map((t, idx) => '🛡️ *Time ' + (idx + 1) + ':* ' + t.join(', ')).join('\n');
    return responder('🏆 *SORTEIO DE TIMES:*\n\n' + txt);
  }

  // 2. *fuso [cidade] — Hora exata em qualquer cidade/país do mundo
  if (comando === 'fuso' || comando === 'hora') {
    if (!resto) return responder('🕒 Use: *' + p + 'fuso [cidade]* (ex: *' + p + 'fuso Tokyo*, *' + p + 'fuso Lisboa*, *' + p + 'fuso Manaus*)');
    await reagir('🕒');
    const proto = 'https:' + '//';
    const geoRaw = await curlAsync([proto + 'geocoding-api.open-meteo.' + 'com/v1/search?name=' + encodeURIComponent(resto) + '&count=1&language=pt&format=json']);
    try {
      const geo = JSON.parse(geoRaw || '{}')?.results?.[0];
      if (!geo?.timezone) return responder('❌ Cidade *"' + resto + '"* não encontrada.');
      const agora = new Date();
      const horaLocal = agora.toLocaleTimeString('pt-BR', { timeZone: geo.timezone, hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const dataLocal = agora.toLocaleDateString('pt-BR', { timeZone: geo.timezone });
      return responder(
        '🌍 *HORÁRIO MUNDIAL — ' + geo.name.toUpperCase() + ' (' + geo.country + ')*\n\n' +
        '🕒 *Hora local:* *' + horaLocal + '*\n' +
        '📅 *Data:* ' + dataLocal + '\n' +
        '🧭 *Fuso:* `' + geo.timezone + '`'
      );
    } catch {}
    return responder('❌ Não consegui consultar o fuso horário agora.');
  }

  // 3. *palindromo [texto] — Verifica palíndromo e mostra o texto invertido
  if (comando === 'palindromo' || comando === 'invertertexto') {
    if (!resto) return responder('🔄 Use: *' + p + 'palindromo subi no onibus*');
    const limpo = resto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
    const inv = resto.split('').reverse().join('');
    const ehPal = limpo.length > 1 && limpo === limpo.split('').reverse().join('');
    return responder(
      '🔄 *ANÁLISE REVERSA:*\n' +
      '• *Invertido:* `' + inv + '`\n' +
      '• *É Palíndromo?* ' + (ehPal ? '✅ *SIM!* (Lê-se igual de trás para frente)' : '❌ *Não*')
    );
  }

  // 4. *lembrar [minutos] [mensagem] — Lembrete público no grupo
  if (comando === 'lembrar' || comando === 'alarme') {
    const mins = parseInt(args[0], 10);
    const textoLemb = args.slice(1).join(' ').trim();
    if (!mins || mins < 1 || mins > 720 || !textoLemb) {
      return responder('⏰ Use: *' + p + 'lembrar [1 a 720 min] [mensagem]*\nEx: *' + p + 'lembrar 15 Revisar código do bot*');
    }
    setTimeout(() => {
      sock.sendMessage(from, {
        text: '⏰🔔 *LEMBRETE PARA @' + remetente.split('@')[0] + ':*\n📌 _' + textoLemb + '_',
        mentions: [remetente]
      }).catch(() => {});
    }, mins * 60000);
    return responder('⏰ *Lembrete agendado!* Vou te marcar aqui daqui a *' + mins + ' minuto(s)*.');
  }

  return false;
}

module.exports = { comandoNovidadesUteis2 };
