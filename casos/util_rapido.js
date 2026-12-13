const QUIZ_RESPOSTAS = new Map();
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
  const rawTxt = (msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '').trim().replace(/^[^a-zA-Z0-9]+/, '').toUpperCase();
  if (['A', 'B', 'C', 'D'].includes(rawTxt) && QUIZ_RESPOSTAS.has(from)) {
    const qAtual = QUIZ_RESPOSTAS.get(from);
    QUIZ_RESPOSTAS.delete(from);
    if (rawTxt === qAtual.resposta) {
      let premioQ = Math.floor(Math.random() * 501) + 450;
      let txtSaldoQ = '';
      try {
        const fsQ = require('fs');
        const dbP = './dados/usuarios.json';
        const remQ = msg?.key?.participant || msg?.key?.remoteJid || from;
        if (fsQ.existsSync(dbP)) {
          const dbQ = JSON.parse(fsQ.readFileSync(dbP, 'utf8'));
          if (dbQ[remQ]) {
            dbQ[remQ].sangue = (dbQ[remQ].sangue || 0) + premioQ;
            fsQ.writeFileSync(dbP, JSON.stringify(dbQ, null, 2));
            txtSaldoQ = '\n🩸 *Recompensa:* +' + premioQ + ' 🩸 (Saldo: *' + dbQ[remQ].sangue.toLocaleString('pt-BR') + ' 🩸*)';
          }
        }
      } catch {}
      return responder('✅ *RESPOSTA CERTA!* (' + qAtual.resposta + ' — *' + qAtual.textoCorreto + '*) 🎉' + txtSaldoQ);
    } else {
      return responder('❌ *ERROU!* A resposta correta era *' + qAtual.resposta + ' — ' + qAtual.textoCorreto + '*.');
    }
  }
  const proto = 'https:/' + '/';

  // 1. *feriados [mes | todos | ano]
  if (comando === 'feriados' || comando === 'feriado') {
    const arg = (consulta || '').toLowerCase().trim();
    const hoje = new Date();
    const mesAtual = hoje.getMonth() + 1;
    const anoAtual = hoje.getFullYear();
    const anoPedido = (arg.match(/20\d{2}/)?.[0]) || String(anoAtual);

    const calendarioCompleto = [
      { d: '01/01', m: 1, nome: 'Confraternização Universal (Nacional)' },
      { d: '16/02', m: 2, nome: 'Segunda de Carnaval (Ponto Facultativo)' },
      { d: '17/02', m: 2, nome: 'Carnaval (Ponto Facultativo)' },
      { d: '18/02', m: 2, nome: 'Quarta-feira de Cinzas (Ponto Facultativo)' },
      { d: '03/04', m: 4, nome: 'Sexta-feira Santa / Paixão de Cristo (Nacional)' },
      { d: '05/04', m: 4, nome: 'Páscoa (Comemorativo)' },
      { d: '21/04', m: 4, nome: 'Tiradentes (Nacional)' },
      { d: '01/05', m: 5, nome: 'Dia Mundial do Trabalho (Nacional)' },
      { d: '04/06', m: 6, nome: 'Corpus Christi (Ponto Facultativo)' },
      { d: '24/06', m: 6, nome: 'São João (Comemorativo)' },
      { d: '05/09', m: 9, nome: 'Elevação do Amazonas à Província (Estadual AM)' },
      { d: '07/09', m: 9, nome: 'Independência do Brasil (Nacional)' },
      { d: '12/10', m: 10, nome: 'Nossa Senhora Aparecida (Nacional)' },
      { d: '24/10', m: 10, nome: 'Aniversário de Manaus (Municipal)' },
      { d: '28/10', m: 10, nome: 'Dia do Servidor Público (Ponto Facultativo)' },
      { d: '02/11', m: 11, nome: 'Finados (Nacional)' },
      { d: '15/11', m: 11, nome: 'Proclamação da República (Nacional)' },
      { d: '20/11', m: 11, nome: 'Dia da Consciência Negra (Nacional)' },
      { d: '08/12', m: 12, nome: 'Nossa Senhora da Conceição (Padroeira do AM / Manaus)' },
      { d: '24/12', m: 12, nome: 'Véspera de Natal (Ponto Facultativo)' },
      { d: '25/12', m: 12, nome: 'Natal (Nacional)' },
      { d: '31/12', m: 12, nome: 'Véspera de Ano Novo (Ponto Facultativo)' }
    ];

    const querTodos = arg.includes('todo') || arg.includes('ano') || arg.includes('complet') || /^20\d{2}$/.test(arg);

    if (querTodos) {
      const linhas = calendarioCompleto.map(f => '📅 *' + f.d + '/' + anoPedido + '* — ' + f.nome).join('\n');
      return responder('🇧🇷 *CALENDÁRIO COMPLETO DE FERIADOS (' + anoPedido + ')*\n\n' + linhas);
    }

    const doMes = calendarioCompleto.filter(f => f.m === mesAtual);
    const proximos = calendarioCompleto.filter(f => f.m > mesAtual).slice(0, 4);
    const nomesMes = ['','Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];

    const txtMes = doMes.length
      ? doMes.map(f => '📅 *' + f.d + '/' + anoAtual + '* — ' + f.nome).join('\n')
      : '_Nenhum feriado oficial neste mês._';

    const txtProx = proximos.length
      ? '\n\n⏭️ *Próximos feriados:*\n' + proximos.map(f => '• *' + f.d + '* — ' + f.nome).join('\n')
      : '\n\n⏭️ *Próximo ano:*\n• *01/01/' + (anoAtual + 1) + '* — Confraternização Universal';

    return responder(
      '📆 *FERIADOS DE ' + nomesMes[mesAtual].toUpperCase() + ' (' + anoAtual + ')*\n\n' +
      txtMes + txtProx +
      '\n\n💡 _Digite *' + '*feriados todos* para ver a lista completa do ano!_'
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
    QUIZ_RESPOSTAS.set(from, { resposta: letra, textoCorreto: certa });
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
