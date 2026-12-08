const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const crypto = require('crypto');
const config = require('../config');
const { perguntarIA } = require('./chaves_ia');

function pegarTextoAlvo(msg, texto) {
  if (texto && texto.trim()) return texto.trim();
  const q = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
  return q?.conversation || q?.extendedTextMessage?.text || q?.imageMessage?.caption || '';
}

async function comandosSuperPack(sock, msg, comando, args, texto, from, remetente, responder, reagir) {
  const p = config.prefixo;

  // === 1. COMANDOS COM SUAS 4 CHAVES IA ===
  if (['ver', 'analisar', 'lerimg', 'ocr'].includes(comando)) {
    const q = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const img = q?.imageMessage || msg.message?.imageMessage;
    if (!img) return responder('🖼️ Responda a uma *imagem* com *' + p + comando + '*!');
    await reagir('👁️');
    try {
      const buf = await downloadMediaMessage(q ? { message: q } : msg, 'buffer', {});
      const b64 = buf.toString('base64');
      const prompt = ['lerimg', 'ocr'].includes(comando)
        ? 'Extraia e transcreva TODO o texto visível nesta imagem de forma organizada.'
        : (texto ? 'Responda em português sobre esta imagem: ' + texto : 'Descreva e explique o que há nesta imagem (se for exercício, resolva passo a passo).');
      const resp = await perguntarIA(prompt, { mime_type: 'image/jpeg', data: b64 });
      return responder('👁️ *ALLIUM VISÃO IA:*\n\n' + resp);
    } catch { return responder('❌ Erro ao analisar a imagem.'); }
  }

  if (['resumir', 'corrigir', 'sinopse', 'historia', 'codigo', 'conselho'].includes(comando)) {
    const alvo = pegarTextoAlvo(msg, texto);
    if (comando !== 'conselho' && !alvo) return responder('🧠 Envie ou responda um texto com *' + p + comando + '*!');
    await reagir('🧠');
    const prompts = {
      resumir: 'Resuma o texto abaixo em português em no máximo 4 tópicos diretos:\n\n' + alvo,
      corrigir: 'Corrija a ortografia e gramática do texto abaixo em português, mantendo o sentido:\n\n' + alvo,
      sinopse: 'Dê a sinopse, gênero e nota média do filme/série/anime em português: ' + alvo,
      historia: 'Crie uma história curta e envolvente em português (máx. 3 parágrafos) sobre: ' + alvo,
      codigo: 'Escreva um código limpo e comentado para: ' + alvo,
      conselho: 'Dê um conselho sábio, curto e marcante no estilo de um vampiro ancestral.'
    };
    try {
      const resp = await perguntarIA(prompts[comando]);
      return responder('🧠 *ALLIUM IA (' + comando.toUpperCase() + '):*\n\n' + resp);
    } catch { return responder('❌ Erro na IA agora.'); }
  }
  // === 2. UTILIDADES RÁPIDAS ===
  if (comando === 'senha') {
    const tam = Math.min(32, Math.max(6, parseInt(args[0]) || 12));
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*';
    let s = '';
    for (let i = 0; i < tam; i++) s += chars[crypto.randomInt(0, chars.length)];
    return responder('🔐 *Senha gerada (' + tam + ' caracteres):*\n`' + s + '`');
  }

  if (comando === 'cpf') {
    const n = Array.from({ length: 9 }, () => crypto.randomInt(0, 10));
    const calc = (arr) => { const r = arr.reduce((a, v, i) => a + v * (arr.length + 1 - i), 0) % 11; return r < 2 ? 0 : 11 - r; };
    n.push(calc(n)); n.push(calc(n));
    const f = n.join('').replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
    return responder('🪪 *CPF válido para testes:*\n`' + f + '`');
  }

  if (comando === 'contar') {
    const alvo = pegarTextoAlvo(msg, texto);
    if (!alvo) return responder('🔢 Envie ou responda um texto com *' + p + 'contar*');
    const palavras = alvo.trim().split(/\s+/).length;
    return responder('🔢 *Contagem:* ' + alvo.length + ' caracteres | ' + palavras + ' palavras | ' + alvo.split('\n').length + ' linhas');
  }

  if (comando === 'binario') {
    if (!texto) return responder('💻 Use: *' + p + 'binario Allium*');
    return responder('💻 *Binário:*\n`' + texto.split('').map(c => c.charCodeAt(0).toString(2).padStart(8, '0')).join(' ') + '`');
  }

  if (comando === 'morse') {
    if (!texto) return responder('📡 Use: *' + p + 'morse SOS*');
    const mapa = { a:'.-',b:'-...',c:'-.-.',d:'-..',e:'.',f:'..-.',g:'--.',h:'....',i:'..',j:'.---',k:'-.-',l:'.-..',m:'--',n:'-.',o:'---',p:'.--.',q:'--.-',r:'.-.',s:'...',t:'-',u:'..-',v:'...-',w:'.--',x:'-..-',y:'-.--',z:'--..','0':'-----','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....','6':'-....','7':'--...','8':'---..','9':'----.',' ':'/' };
    return responder('📡 *Código Morse:*\n`' + texto.toLowerCase().split('').map(c => mapa[c] || c).join(' ') + '`');
  }

  if (comando === 'idade') {
    const m = (args[0] || '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!m) return responder('🎂 Use: *' + p + 'idade 25/08/2004*');
    const nasc = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
    const hoje = new Date();
    let anos = hoje.getFullYear() - nasc.getFullYear();
    if (hoje.getMonth() < nasc.getMonth() || (hoje.getMonth() === nasc.getMonth() && hoje.getDate() < nasc.getDate())) anos--;
    return responder('🎂 Você tem *' + anos + ' anos*!');
  }

  if (comando === 'encurtar') {
    if (!texto || !texto.startsWith('http')) return responder('🔗 Use: *' + p + 'encurtar https://seusite.com*');
    try {
      const curto = await (await fetch('https://tinyurl.com' + encodeURIComponent(texto.trim()))).text();
      return responder('🔗 *Link encurtado:*\n' + curto);
    } catch { return responder('❌ Erro ao encurtar link.'); }
  }

  if (comando === 'feriados') {
    try {
      const ano = new Date().getFullYear();
      const lista = await (await fetch('https://brasilapi.com.br' + ano)).json();
      const prox = lista.filter(f => new Date(f.date) >= new Date()).slice(0, 6);
      return responder('📅 *PRÓXIMOS FERIADOS (' + ano + '):*\n\n' + prox.map(f => '• *' + f.date.split('-').reverse().join('/') + '* — ' + f.name).join('\n'));
    } catch { return responder('❌ Erro ao buscar feriados.'); }
  }

  if (comando === 'ip') {
    const ip = (args[0] || '').trim();
    if (!ip) return responder('🌐 Use: *' + p + 'ip 8.8.8.8*');
    try {
      const d = await (await fetch('http://ip-api.com' + encodeURIComponent(ip))).json();
      return d.status === 'success' ? responder('🌐 *IP ' + d.query + '*\n📍 ' + d.city + ', ' + d.regionName + ' - ' + d.country + '\n🏢 *Provedor:* ' + d.isp) : responder('❌ IP inválido.');
    } catch { return responder('❌ Erro ao consultar IP.'); }
  }

  // === 3. DIVERSÃO & INTERAÇÃO EM GRUPO ===
  if (['gado', 'qi', 'sorte', 'fatos', 'verdade', 'desafio', 'morder', 'abracar', 'tapa'].includes(comando)) {
    const ctx = msg.message?.extendedTextMessage?.contextInfo;
    const alvo = ctx?.mentionedJid?.[0] || ctx?.participant || remetente;
    const tag = '@' + alvo.split('@')[0];

    if (comando === 'gado') return sock.sendMessage(from, { text: '🐂 O nível de gado de ' + tag + ' hoje é de *' + crypto.randomInt(0, 101) + '%*!', mentions: [alvo] }, { quoted: msg });
    if (comando === 'qi') return sock.sendMessage(from, { text: '🧠 O QI estimado de ' + tag + ' é de *' + crypto.randomInt(45, 195) + ' pontos*!', mentions: [alvo] }, { quoted: msg });
    if (comando === 'sorte') {
      const nums = Array.from({ length: 6 }, () => String(crypto.randomInt(1, 61)).padStart(2, '0')).join(' - ');
      return responder('🍀 *Sorte de hoje:* *' + crypto.randomInt(10, 101) + '%*\n🎱 *Números da sorte:* `' + nums + '`');
    }
    if (comando === 'fatos') {
      const fatos = ['Morcegos são os únicos mamíferos capazes de voar de verdade.', 'O polvo tem três corações e sangue azul.', 'O mel nunca estraga, mesmo após milhares de anos.', 'As impressões digitais de um coala são quase idênticas às humanas.'];
      return responder('💡 *Você sabia?*\n_' + fatos[crypto.randomInt(0, fatos.length)] + '_');
    }
    if (comando === 'verdade') {
      const v = ['Qual foi a maior mentira que você já contou aqui?', 'Quem do grupo você salvaria primeiro num apocalipse?', 'Qual foi seu maior mico em público?', 'Já mandou mensagem pra pessoa errada e se arrependeu?'];
      return responder('🔥 *VERDADE:*\n_' + v[crypto.randomInt(0, v.length)] + '_');
    }
    if (comando === 'desafio') {
      const d = ['Mande um áudio imitando um vampiro agora!', 'Troque a foto de perfil por 10 minutos para uma escolhida pelo grupo.', 'Mande a última foto da sua galeria (sem escolher!).', 'Fale apenas usando rimas nas próximas 3 mensagens.'];
      return responder('⚡ *DESAFIO:*\n_' + d[crypto.randomInt(0, d.length)] + '_');
    }
    if (comando === 'morder') return sock.sendMessage(from, { text: '🧛 @' + remetente.split('@')[0] + ' cravou as presas no pescoço de ' + tag + ' e sugou umas gotas de sangue! 🩸', mentions: [remetente, alvo] }, { quoted: msg });
    if (comando === 'abracar') return sock.sendMessage(from, { text: '🫂 @' + remetente.split('@')[0] + ' deu um abraço apertado em ' + tag + '!', mentions: [remetente, alvo] }, { quoted: msg });
    if (comando === 'tapa') return sock.sendMessage(from, { text: '👋 @' + remetente.split('@')[0] + ' deu um tapão cinematográfico em ' + tag + '!', mentions: [remetente, alvo] }, { quoted: msg });
  }

  return false;
}

module.exports = { comandosSuperPack };
