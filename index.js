const { PARTIDAS_TERMO } = require('./casos/termo_jogo');
const { QUIZ_ATIVOS } = require('./casos/util_rapido');
const { DESAFIOS_RAPIDOS } = require('./casos/extras_ineditos');
require('dns').setServers(['8.8.8.8', '1.1.1.1']);
require('dns').setDefaultResultOrder('ipv4first');
try{process.loadEnvFile('.env')}catch{}
const { verificarTokensExpirados } = require('./casos/tokens');
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const pino = require('pino');
const fs = require('fs');
const config = require('./config');
const { executarCase } = require('./casos');
const { verificarAfk } = require('./casos/afk');
const { respostaInterativa } = require('./casos/sistema');
const { respostaInterativaIA } = require('./casos/bloco_c');
const { verificarAudioDuolingo, processarInteracaoProfessor } = require('./casos/duolingo');
const { soltarDropNosGrupos } = require('./casos/drops');
const { registrarMensagemGrupo } = require('./casos/atividade');
const { processarVotoEnquete, verificarRespostaMenu2 } = require('./casos/menu_enquete');
const { verificarBloqueiosEMute } = require('./casos/moderacao');
const { interceptarVizuUnica } = require('./casos/oculto');

let timerDrops = null;
let timerTokens = null;
let reconectando = false;
let sockAtual = null;

async function iniciarAllium() {
  if (sockAtual) { try { sockAtual.ev.removeAllListeners(); sockAtual.end(); } catch {} }
  const { state, saveCreds } = await useMultiFileAuthState('./sessao');
  let version;
  try { ({ version } = await fetchLatestBaileysVersion()); } catch {}
  const sock = makeWASocket({ ...(version ? { version } : {}), logger: pino({ level: 'silent' }), auth: state, printQRInTerminal: false, syncFullHistory: false, keepAliveIntervalMs: 25000, browser: ['Allium', 'Chrome', '120.0'] });
  sockAtual = sock;

  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('messages.update', (u) => processarVotoEnquete(sock, u));

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect } = update;
    if (connection === 'close') {
      const code = lastDisconnect?.error?.output?.statusCode;
      if (code !== DisconnectReason.loggedOut && !reconectando) {
        reconectando = true;
        setTimeout(() => { reconectando = false; iniciarAllium(); }, 5000);
      }
    } else if (connection === 'open') {
      console.log('\n╔══════════════════════════════════════╗');
      console.log('║  🧄 ' + config.nomeBot.toUpperCase() + ' ONLINE E MONITORANDO LOGS 🦇 ║');
      console.log('╚══════════════════════════════════════╝\n');

      if (timerDrops) clearInterval(timerDrops);
      timerDrops = setInterval(() => soltarDropNosGrupos(sock), 20 * 60 * 1000);
      if (timerTokens) clearInterval(timerTokens);
      timerTokens = setInterval(() => verificarTokensExpirados(sock), 60 * 1000);
    }
  });

  sock.ev.on('group-participants.update', async (evento) => {
    try {
      const caminhoGrupos = './dados/grupos.json';
      if (!fs.existsSync(caminhoGrupos)) return;
      const grupos = JSON.parse(fs.readFileSync(caminhoGrupos));
      if (!grupos[evento.id]) return;

      for (const p of evento.participants) {
        if (evento.action === 'add') {
          await sock.sendMessage(evento.id, { text: '🦇 *BEM-VINDO(A)!*\n\n🩸 Olá @' + p.split('@')[0] + ', digite *' + config.prefixo + 'menu*!', mentions: [p] });
        } else if (evento.action === 'remove') {
          await sock.sendMessage(evento.id, { text: '⚰️ @' + p.split('@')[0] + ' saiu do grupo...', mentions: [p] });
        }
      }
    } catch (e) {}
  });

  sock.ev.on('messages.upsert', async ({ messages }) => {
    for (const msg of messages) {
    try {
      if (!msg.message) continue;

      const from = msg.key.remoteJid;
      const rem = msg.key.participant || msg.key.remoteJid;
      const nomeUsuario = msg.pushName || 'Usuário';
      const hora = new Date().toLocaleTimeString('pt-BR');
          // Intercepta mídia de visualização única quando *rd 1 estiver ativo e envia no PV do Dono!
    try {
      const _cfgRd = require('fs').existsSync('./dados/config_bot.json') ? JSON.parse(require('fs').readFileSync('./dados/config_bot.json', 'utf8')) : {};
      if (_cfgRd.rd === true || _cfgRd.rd === 1) {
        const _mRaw = msg.message || {};
        const _vo = _mRaw.viewOnceMessage?.message || _mRaw.viewOnceMessageV2?.message || _mRaw.viewOnceMessageV2Extension?.message || (_mRaw.imageMessage?.viewOnce ? _mRaw : null) || (_mRaw.videoMessage?.viewOnce ? _mRaw : null);
        if (_vo) {
          const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
          const _donoJid = String(config.numeroDono || '').replace(/\D/g, '') + '@s.whatsapp.net';
          const _quemVo = (msg.key.participant || msg.key.remoteJid || '').split('@')[0];
          if (_vo.imageMessage) {
            const st = await downloadContentFromMessage(_vo.imageMessage, 'image');
            let bf = Buffer.from([]);
            for await (const c of st) bf = Buffer.concat([bf, c]);
            await sock.sendMessage(_donoJid, { image: bf, caption: '👁️ *RD Capturado* de @' + _quemVo + (_vo.imageMessage.caption ? '\n📝 ' + _vo.imageMessage.caption : ''), mentions: [msg.key.participant || msg.key.remoteJid] });
          } else if (_vo.videoMessage) {
            const st = await downloadContentFromMessage(_vo.videoMessage, 'video');
            let bf = Buffer.from([]);
            for await (const c of st) bf = Buffer.concat([bf, c]);
            await sock.sendMessage(_donoJid, { video: bf, caption: '👁️ *RD Capturado* de @' + _quemVo + (_vo.videoMessage.caption ? '\n📝 ' + _vo.videoMessage.caption : ''), mentions: [msg.key.participant || msg.key.remoteJid] });
          }
        }
      }
    } catch {}

    const body = msg.message.conversation || msg.message.extendedTextMessage?.text || msg.message.imageMessage?.caption || msg.message.videoMessage?.caption || '';

      await interceptarVizuUnica(sock, msg, from, nomeUsuario);
      if (await verificarBloqueiosEMute(sock, msg, from, rem, false, false)) continue;
      await verificarAfk(sock, msg, from, rem, nomeUsuario);
      if (await verificarAudioDuolingo(sock, msg, from, rem)) continue;
      if (await processarInteracaoProfessor(sock, msg, from, rem, body)) continue;
      if (!body) continue;
      if (msg.key.fromMe && !body.startsWith(config.prefixo)) continue;

      const isComando = body.startsWith(config.prefixo);
      registrarMensagemGrupo(from, rem, nomeUsuario, isComando);
      const local = from.endsWith('@g.us') ? 'GRUPO' : 'PRIVADO';
      const titulo = isComando ? '⚡ COMANDO EXECUTADO' : '💬 MENSAGEM RECEBIDA';

      console.log('┌──「 ' + titulo + ' 」');
      console.log('│ 🕒 Hora: ' + hora + ' | 📍 Local: ' + local);
      console.log('│ 👤 De: ' + nomeUsuario);
      console.log('│ 📝 Texto: ' + body);
      console.log('└──────────────────────────────────\n');

      if (!isComando) {
        if (await verificarRespostaMenu2(sock, msg, from, body)) continue;
        if (await respostaInterativaIA(sock, msg, from, body)) continue;
        await respostaInterativa(sock, msg, from, body);
        continue;
      }

      const args = body.slice(config.prefixo.length).trim().split(/ +/);
      const comando = ((args.shift().toLowerCase()).normalize('NFD').replace(/[\u0300-\u036f]/g, '')).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
      const texto = args.join(' ');
      const responder = async (conteudo) => sock.sendMessage(from, { text: conteudo }, { quoted: msg });
      const reagir = async (emoji) => sock.sendMessage(from, { react: { text: emoji, key: msg.key } });

      await executarCase(sock, msg, comando, args, texto, from, nomeUsuario, responder, reagir);
    } catch (erro) {
      console.error('❌ Erro:', erro);
    }
    }
  });
}

iniciarAllium();
