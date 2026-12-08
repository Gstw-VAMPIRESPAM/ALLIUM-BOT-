const { execFileSync } = require('child_process');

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

function getCurlJson(url) {
  try {
    const out = execFileSync('curl', ['-4', '-s', '-L', '-k', '--max-time', '10', '-H', 'User-Agent: Mozilla/5.0', url], { encoding: 'utf8' });
    return JSON.parse(out || '{}');
  } catch { return null; }
}

async function comandoUtilRapido({ sock, from, msg, comando, consulta, responder, reagir }) {
  const proto = 'https:/' + '/';

  // 1. *feriados [ano]
  if (comando === 'feriados' || comando === 'feriado') {
    const ano = (consulta || '').replace(/\D/g, '') || '2026';
    const lista = getCurlJson(proto + 'brasilapi.com' + '.br/api/feriados/v1/' + ano);
    if (Array.isArray(lista) && lista.length > 0) {
      const linhas = lista.map(h => {
        const [y, m, d] = h.date.split('-');
        return '📅 *' + d + '/' + m + '/' + y + '* — ' + h.name;
      }).join('\n');
      return responder('🇧🇷 *FERIADOS NACIONAIS (' + ano + ')*\n\n' + linhas);
    }
    return responder(
      '🇧🇷 *FERIADOS NACIONAIS (2026)*\n\n' +
      '📅 *01/01/2026* — Confraternização Universal\n' +
      '📅 *17/02/2026* — Carnaval\n' +
      '📅 *03/04/2026* — Sexta-feira Santa\n' +
      '📅 *21/04/2026* — Tiradentes\n' +
      '📅 *01/05/2026* — Dia do Trabalho\n' +
      '📅 *04/06/2026* — Corpus Christi\n' +
      '📅 *07/09/2026* — Independência do Brasil\n' +
      '📅 *12/10/2026* — Nossa Senhora Aparecida\n' +
      '📅 *02/11/2026* — Finados\n' +
      '📅 *15/11/2026* — Proclamação da República\n' +
      '📅 *20/11/2026* — Consciência Negra\n' +
      '📅 *25/12/2026* — Natal'
    );
  }

  // 2. *quiz
  if (comando === 'quiz' || comando === 'trivia') {
    if (!QUIZ_HIST.has(from)) QUIZ_HIST.set(from, new Set());
    const usadas = QUIZ_HIST.get(from);
    let disp = BANCO_Q.filter((_, i) => !usadas.has(i));
    if (disp.length === 0) { usadas.clear(); disp = [...BANCO_Q]; }
    const esc = disp[Math.floor(Math.random() * disp.length)];
    usadas.add(BANCO_Q.indexOf(esc));
    const certa = esc.op[0];
    const emb = [...esc.op].sort(() => Math.random() - 0.5);
    const letra = ['A', 'B', 'C', 'D'][emb.indexOf(certa)];
    if (global.estadoJogos) global.estadoJogos.set(from + '_quiz', { resposta: letra, textoCorreto: certa });
    return responder('🧠 *QUIZ DO ALLIUM*\n\n*' + esc.p + '*\n\n🅰️ ' + emb[0] + '\n🅱️ ' + emb[1] + '\n🇨 ' + emb[2] + '\n🇩 ' + emb[3] + '\n\n_Responda A, B, C ou D!_');
  }

  // 3. *cotacao
  if (comando === 'cotacao' || comando === 'dolar' || comando === 'moedas') {
    await reagir('💱');
    const fx = getCurlJson(proto + 'open.er-api' + '.com/v6/latest/USD');
    const btc = getCurlJson(proto + 'api.coingecko' + '.com/api/v3/simple/price?ids=bitcoin&vs_currencies=brl');
    const brl = fx?.rates?.BRL;
    if (brl) {
      const eur = fx?.rates?.EUR ? (brl / fx.rates.EUR).toFixed(2).replace('.', ',') : 'N/A';
      const gbp = fx?.rates?.GBP ? (brl / fx.rates.GBP).toFixed(2).replace('.', ',') : 'N/A';
      const btcStr = btc?.bitcoin?.brl ? 'R$ ' + btc.bitcoin.brl.toLocaleString('pt-BR') : 'Indisponível';
      return responder('💱 *COTAÇÃO ATUAL (BRL)*\n\n🇺🇸 *Dólar:* R$ ' + brl.toFixed(2).replace('.', ',') + '\n🇪🇺 *Euro:* R$ ' + eur + '\n🇬🇧 *Libra:* R$ ' + gbp + '\n₿ *Bitcoin:* ' + btcStr);
    }
    return responder('❌ Não consegui consultar a cotação agora.');
  }

  // 4. *clima [cidade] (Nova função!)
  if (comando === 'clima' || comando === 'tempo') {
    const cid = (consulta || 'Manaus').trim();
    await reagir('🌦️');
    const w = getCurlJson(proto + 'wttr' + '.in/' + encodeURIComponent(cid) + '?format=j1');
    const cur = w?.current_condition?.[0];
    if (cur) {
      const desc = cur.lang_pt?.[0]?.value || cur.weatherDesc?.[0]?.value || '';
      return responder(
        '🌦️ *CLIMA EM ' + cid.toUpperCase() + '*\n\n' +
        '🌡️ *Temperatura:* ' + cur.temp_C + '°C (Sensação: ' + cur.FeelsLikeC + '°C)\n' +
        '☁️ *Condição:* ' + desc + '\n' +
        '💧 *Umidade:* ' + cur.humidity + '%\n' +
        '💨 *Vento:* ' + cur.windspeedKmph + ' km/h'
      );
    }
    return responder('❌ Não achei a previsão para *' + cid + '*.');
  }

  // 5. *cep [numero] (Nova função!)
  if (comando === 'cep') {
    const cepNum = (consulta || '').replace(/\D/g, '');
    if (cepNum.length !== 8) return responder('📮 Digite um CEP válido com 8 dígitos! Ex: *' + '*cep 69005010*');
    const d = getCurlJson(proto + 'viacep.com' + '.br/ws/' + cepNum + '/json/');
    if (d && !d.erro) {
      return responder('📮 *CONSULTA DE CEP (' + d.cep + ')*\n\n🛣️ *Rua:* ' + (d.logradouro || 'N/A') + '\n🏘️ *Bairro:* ' + (d.bairro || 'N/A') + '\n🏙️ *Cidade:* ' + d.localidade + ' - ' + d.uf);
    }
    return responder('❌ CEP não encontrado.');
  }

  // 6. *qr [texto/link] (Nova função!)
  if (comando === 'qr' || comando === 'qrcode') {
    if (!consulta) return responder('📱 Digite o texto ou link para gerar o QR Code! Ex: *' + '*qr https://google.com*');
    const qrUrl = proto + 'api.qrserver' + '.com/v1/create-qr-code/?size=500x500&data=' + encodeURIComponent(consulta.trim());
    await sock.sendMessage(from, { image: { url: qrUrl }, caption: '📱 *QR Code gerado!*' }, { quoted: msg });
    return true;
  }

  return false;
}

module.exports = { comandoUtilRapido };
