const { lerDbRapido, salvarDbRapido } = require('./cache_db');
const QUIZ_ATIVOS = new Map();
let _idxQKey = 0;
function gerarPerguntaQuizIA() {
  const keys = (process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || process.env.API_KEY || '')
    .split(',').map(k => k.trim()).filter(Boolean);
  if (!keys.length) return null;
  const temas = ['Astronomia', 'Animes e Mangás', 'Videogames', 'História Mundial', 'Geografia', 'Biologia', 'Química e Física', 'Mitologia', 'Cinema e Séries', 'Tecnologia', 'Curiosidades do Mundo', 'Esportes', 'Literatura', 'Música'];
  const tema = temas[Math.floor(Math.random() * temas.length)];
  const prompt = 'Crie 1 pergunta dificil e interessante de quiz sobre ' + tema + ' em portugues. Responda APENAS um JSON puro neste formato exato sem markdown: {"p":"pergunta?","o":["op0","op1","op2","op3"],"r":0}';
  const proto = 'https:' + '//';
  const body = JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }] });
  const key = keys[_idxQKey % keys.length];
  _idxQKey++;
  try {
    const url = proto + 'generativelanguage.googleapis.' + 'com/v1beta/models/gemini-2.5-flash:generateContent?key=' + key;
    const out = execFileSync('curl', ['-4', '-s', '-k', '--max-time', '5', '-H', 'Content-Type: application/json', '-X', 'POST', '-d', body, url], { encoding: 'utf8' });
    const j = JSON.parse(out || '{}');
    const raw = (j?.candidates?.[0]?.content?.parts?.[0]?.text || '').replace(/```json|```/g, '').trim();
    const obj = JSON.parse(raw);
    if (obj?.p && Array.isArray(obj.o) && obj.o.length === 4 && typeof obj.r === 'number') return obj;
  } catch {}
  return null;
}

const { MEGA_BANCO_QUIZ } = require('./quiz_mega');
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
        const rawRemQ = msg?.key?.participant || msg?.key?.remoteJid || from;
      const pnQ = String(msg?.key?.participantPn || msg?.key?.senderPn || '').replace(/\D/g, '');
      const remQ = pnQ ? pnQ + '@s.whatsapp.net' : rawRemQ;
        if (fsQ.existsSync(dbP)) {
          const dbQ = JSON.parse(fsQ.readFileSync(dbP, 'utf8'));
          if (dbQ[remQ]) {
            if (!dbQ[remQ]) dbQ[remQ] = { nome: msg?.pushName || "Vampiro", sangue: 150, xp: 0, nivel: 1 }; dbQ[remQ].sangue = (dbQ[remQ].sangue || 0) + premioQ;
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
  if (comando === 'quiz' || ['a', 'b', 'c', 'd'].includes(comando)) {
    const qAtual = QUIZ_ATIVOS.get(from);

    if (['a', 'b', 'c', 'd'].includes(comando)) {
      if (!qAtual) return false;
      if (Date.now() > qAtual.expira) {
        QUIZ_ATIVOS.delete(from);
        return responder('⏰ *TEMPO ESGOTADO!* Os 10 segundos acabaram — resposta anulada!');
      }
      const letras = ['a', 'b', 'c', 'd'];
      const esc = letras.indexOf(comando);
      if (esc !== qAtual.correta) {
        return responder('❌ Errado! Ainda restam *' + Math.max(1, Math.ceil((qAtual.expira - Date.now()) / 1000)) + 's*!');
      }

      clearTimeout(qAtual.timer);
      QUIZ_ATIVOS.delete(from);
      const premio = Math.floor(Math.random() * 901) + 600;
      const remQ = msg?.key?.participant || msg?.key?.remoteJid || from;
      let saldoTxt = '';
      try {
        const dbP = './dados/usuarios.json';
        const dbQ = fs.existsSync(dbP) ? JSON.parse(fs.readFileSync(dbP, 'utf8')) : {};
        const kCart = dbQ[remQ] ? remQ : remQ;
        if (!dbQ[kCart]) dbQ[kCart] = { nome: msg?.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
        dbQ[kCart].sangue = (dbQ[kCart].sangue || 0) + premio;
        salvarDbRapido(dbQ);
        saldoTxt = '\n🩸 *Recompensa:* *+' + premio.toLocaleString('pt-BR') + ' 🩸* (Saldo: *' + dbQ[kCart].sangue.toLocaleString('pt-BR') + ' 🩸*)';
      } catch {}

      return responder('✅ *RESPOSTA CERTA!* (' + qAtual.resposta + ' — *' + qAtual.textoCorreto + '*) 🎉' + saldoTxt);
    }

    // Inicia nova pergunta do banco gigante sem repetir
    if (qAtual && qAtual.timer) clearTimeout(qAtual.timer);
    if (!global._filaQuiz) global._filaQuiz = {};
    const bancoTotal = MEGA_BANCO_QUIZ;
    if (!global._filaQuiz[from] || global._filaQuiz[from].length === 0) {
      global._filaQuiz[from] = bancoTotal.map((_, i) => i).sort(() => Math.random() - 0.5);
    }
    const iaQ = gerarPerguntaQuizIA();
    const idxSort = global._filaQuiz[from].pop();
    const item = iaQ || bancoTotal[idxSort];
    const letras = ['A', 'B', 'C', 'D'];

    const timer = setTimeout(() => {
      if (QUIZ_ATIVOS.has(from)) {
        QUIZ_ATIVOS.delete(from);
        sock.sendMessage(from, { text: '⏰ *TEMPO ESGOTADO (20s)!* Ninguém acertou a tempo. A resposta era: *' + letras[item.r] + ') ' + item.o[item.r] + '*' }).catch(() => {});
      }
    }, 20000);

    QUIZ_ATIVOS.set(from, {
      correta: item.r,
      resposta: letras[item.r],
      textoCorreto: item.o[item.r],
      expira: Date.now() + 20000,
      timer
    });

    return responder(
      '🧠 *QUIZ RELÂMPAGO (⏱️ 20 SEGUNDOS!)*\n\n' +
      '❓ *' + item.p + '*\n\n' +
      item.o.map((op, i) => '*' + letras[i] + ')* ' + op).join('\n') + '\n\n' +
      '⚡ _Responda *A*, *B*, *C* ou *D* antes que os 20s acabem!_'
    );
  }

  return false;
}

module.exports = { comandoUtilRapido, QUIZ_ATIVOS };
