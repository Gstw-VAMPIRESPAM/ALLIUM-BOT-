const { processarPalpiteNumero } = require("./casos/adivinhar_num");
const { processarRespostaBandeiraQuemDisse } = require("./casos/bandeira_quemdisse");
const { processarJogosDiretosGrupo } = require("./casos/velha_forca_bomba");
const { processarEntradaSemPrefixo } = require("./casos/jogos_sigilo_pv");
const __cdb = require('./casos/cache_db'); global.lerDbRapido = __cdb.lerDbRapido; global.salvarDbRapido = __cdb.salvarDbRapido;
const _oLog = console.log, _oInfo = console.info, _oWarn = console.warn;
console.log = (...a) => { if (/Closing session|Removing old closed session|Decrypted message/.test(String(a[0] || ''))) return; _oLog(...a); };
console.info = (...a) => { if (/Closing session|Removing old closed session/.test(String(a[0] || ''))) return; _oInfo(...a); };
console.warn = (...a) => { if (/Closing session|Removing old closed session/.test(String(a[0] || ''))) return; _oWarn(...a); };
try { process.loadEnvFile(); } catch {}
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const pino = require('pino');
const config = require('./config');
const { executarCase } = require('./casos/index');
const { verificarBloqueiosEMute } = require('./casos/moderacao');
const { verificarAfk } = require('./casos/afk');
const { respostaInterativaPro } = require('./casos/interativo_pro');
const { lerCfgRapido } = require('./casos/cache_db');
const { iniciarLoopSangria } = require('./casos/sangria');

const C = { roxo: '\x1b[38;5;141m', carmesim: '\x1b[38;5;197m', claro: '\x1b[97m', cinza: '\x1b[90m', reset: '\x1b[0m', bold: '\x1b[1m' };
const cacheGrupos = new Map();
const _antiFlood = new Map();
const _msgsVistas = new Set();
let _bootTs = Date.now();

function fmtTempo(ms) { return ms < 1000 ? ms + 'ms' : (ms / 1000).toFixed(2) + 's'; }

function logLinha(tipo, hora, local, autor, texto, duracaoMs = null) {
  const cor = tipo === 'CMD' ? C.carmesim : C.roxo;
  const icone = tipo === 'CMD' ? '⚡' : '💬';
  const tempoStr = duracaoMs !== null ? ' ' + C.bold + cor + '(' + fmtTempo(duracaoMs) + ')' + C.reset : '';
  const txtLimpo = String(texto).replace(/\s+/g, ' ').slice(0, 65);
  process.stdout.write(cor + icone + ' [' + hora + ']' + C.reset + ' ' + C.cinza + local + C.reset + ' ' + C.roxo + '│' + C.reset + ' ' + C.claro + autor + C.reset + ': ' + C.cinza + txtLimpo + C.reset + tempoStr + '\n');
}

async function iniciarAllium() {
  const { state, saveCreds } = await useMultiFileAuthState('./sessao');
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: 'silent' }),
    browser: ['Allium', 'Chrome', '120.0'],
    syncFullHistory: false,
    markOnlineOnConnect: true,
    defaultQueryTimeoutMs: 15000,
    shouldIgnoreJid: j => !j || j.endsWith('@broadcast') || j === 'status@broadcast',
    getMessage: async () => undefined,
    retryRequestDelayMs: 250,
    keepAliveIntervalMs: 15000,
    cachedGroupMetadata: async (jid) => cacheGrupos.get(jid)
  });

  sock.ev.on('creds.update', saveCreds);
  process.once('SIGINT', () => { try { sock.end(); } catch {} process.exit(0); });
  process.once('SIGTERM', () => { try { sock.end(); } catch {} process.exit(0); });
  sock.ev.on('groups.update', ([ev]) => { if (ev?.id && cacheGrupos.has(ev.id)) cacheGrupos.set(ev.id, { ...cacheGrupos.get(ev.id), ...ev }); });

  sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
    if (connection === 'open') {
      _bootTs = Date.now();
      try { iniciarLoopSangria(sock); } catch {}
      sock.groupFetchAllParticipating().then(gs => { for (const [k, v] of Object.entries(gs || {})) cacheGrupos.set(k, v); }).catch(() => {});
      console.log('\n' + C.roxo + '╔══════════════════════════════════════════════╗' + C.reset);
      console.log(C.roxo + '║' + C.reset + '  🦇 ' + C.bold + C.carmesim + 'ALLIUM ONLINE — VELOCIDADE MÁXIMA ATIVA' + C.reset + '  ' + C.roxo + '║' + C.reset);
      console.log(C.roxo + '╚══════════════════════════════════════════════╝' + C.reset + '\n');
    } else if (connection === 'close') {
      const code = lastDisconnect?.error?.output?.statusCode;
        console.log(C.carmesim + '⚠️ [CONEXÃO FECHADA] Código: ' + (code || 'rede') + ' — reconectando em 2.5s...' + C.reset);
      if (code !== DisconnectReason.loggedOut) setTimeout(iniciarAllium, 2500);
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify' && type !== 'append') return;
    for (const msg of messages) {
      (async () => {
      const t0 = Date.now();
      try {
        if (!msg?.message || msg.key.remoteJid === 'status@broadcast') return;
        const _mPre = msg.message?.ephemeralMessage?.message || msg.message?.viewOnceMessageV2?.message || msg.message;
        const _bPre = (_mPre?.conversation || _mPre?.extendedTextMessage?.text || _mPre?.imageMessage?.caption || _mPre?.videoMessage?.caption || '').trim();
        const _pPre = config.prefixo || '*';
        if (msg.key.fromMe && !_bPre.startsWith(_pPre)) return;
        const msgId = msg.key.id;
        if (msgId && _msgsVistas.has(msgId)) return;
        if (msgId) { _msgsVistas.add(msgId); if (_msgsVistas.size > 1000) _msgsVistas.clear(); }

        const tsRaw = Number(msg.messageTimestamp?.low ?? msg.messageTimestamp ?? 0);
        const tsMs = tsRaw > 1e12 ? tsRaw : tsRaw * 1000;
        if (tsMs > 0 && (Date.now() - tsMs > 120000)) return;

        const from = msg.key.remoteJid;
        const isGrupo = from.endsWith('@g.us');
        const remetente = msg.key.participant || from;
        const nome = msg.pushName || remetente.split('@')[0];
        const m = msg.message?.ephemeralMessage?.message || msg.message?.viewOnceMessageV2?.message || msg.message;
        const body = (m?.conversation || m?.extendedTextMessage?.text || m?.imageMessage?.caption || m?.videoMessage?.caption || '').trim();
        const hora = new Date().toLocaleTimeString('pt-BR');
        const localTag = isGrupo ? 'GRP' : 'PV';

        if (isGrupo && !cacheGrupos.has(from)) {
          sock.groupMetadata(from).then(meta => cacheGrupos.set(from, meta)).catch(() => {});
        }

        const pref = config.prefixo || '*';
        const ehCmd = body.startsWith(pref) && body.length > pref.length;
        const cfg = lerCfgRapido();
        const isDono = remetente.includes(config.numeroDono) || remetente.includes(config.lidDono) || msg.key.fromMe;
        const isSub = (cfg.subdonos || []).includes(remetente);

        if (await verificarBloqueiosEMute(sock, msg, from, remetente, isDono, isSub)) return;
        verificarAfk(sock, msg, from, remetente, nome).catch(() => {});

        const responder = (txt) => sock.sendMessage(from, { text: txt }, { quoted: msg });
        const reagir = (emoji) => sock.sendMessage(from, { react: { text: emoji, key: msg.key } }).catch(() => {});

        if (ehCmd) {
          const ult = _antiFlood.get(remetente) || 0;
          if (Date.now() - ult < 400 && !isDono) return;
          _antiFlood.set(remetente, Date.now());
          const partes = body.slice(pref.length).trim().split(/\s+/);
          if (partes[0]?.toLowerCase() === 'ping') {
            reagir('🏓');
            const procMs = Math.max(1, Date.now() - t0);
            const up = process.uptime();
            const d = Math.floor(up / 86400), h = Math.floor((up % 86400) / 3600), m = Math.floor((up % 3600) / 60), s = Math.floor(up % 60);
            const mem = process.memoryUsage();
            const rssMb = (mem.rss / 1048576).toFixed(1);
            const heapMb = (mem.heapUsed / 1048576).toFixed(1);
            const statusVel = procMs < 150 ? '🟢 Ultra Rápido' : procMs < 500 ? '🟡 Estável' : '🔴 Oscilando';
            const txtPing =
              '╭─「 🏓 *PONG — ALLIUM SPEED* 」─╮\n' +
              '│ ⚡ *Proc.:* *' + procMs + ' ms* (' + statusVel + ')\n' +
              '│ ⏱️ *Online:* *' + d + 'd ' + h + 'h ' + m + 'm ' + s + 's*\n' +
              '│ 🧠 *RAM:* *' + rssMb + ' MB* _(Heap: ' + heapMb + ' MB)_\n' +
              '│ 🏰 *Grupos:* *' + cacheGrupos.size + ' ativo(s)*\n' +
              '│ ⚙️ *Motor:* Node ' + process.version + ' | Baileys\n' +
              '╰─────────────────────────╯';
            await sock.sendMessage(from, { text: txtPing }, { quoted: msg });
            logLinha('CMD', hora, localTag, nome, body, Date.now() - t0);
            return;
          }
          const comando = (partes[0] || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
          if (/^[1-9]$/.test(comando) && await processarJogosDiretosGrupo(sock, msg, from, remetente, comando)) return;
          const args = partes.slice(1);
          await executarCase(sock, msg, comando, args, args.join(' '), from, nome, responder, reagir);
          logLinha('CMD', hora, localTag, nome, body, Date.now() - t0);
        } else {
          logLinha('MSG', hora, localTag, nome, body || '[Mídia/Fig]');
          const limp = body.toLowerCase();
          if (await processarJogosDiretosGrupo(sock, msg, from, remetente, body)) return;
          if (['1', '2', '3', 'pedir', 'parar', 'puxar', 'sacar', 'a', 'b', 'c', 'd'].includes(limp)) {
            await executarCase(sock, msg, limp, [], '', from, nome, responder, reagir);
          } else {
            if (isGrupo && await processarPalpiteNumero(sock, msg, from, remetente, body)) return;
            if (isGrupo && await processarRespostaBandeiraQuemDisse(sock, msg, from, remetente, body)) return;
            if (await processarEntradaSemPrefixo(sock, msg, from, remetente, body, isGrupo)) return;
            await respostaInterativaPro(sock, msg, from, body);
          }
        }
      } catch (err) {
        console.error(C.carmesim + '❌ Erro (' + fmtTempo(Date.now() - t0) + '):' + C.reset, err?.message || err);
      }
      })();
    }
  });
}
iniciarAllium();
