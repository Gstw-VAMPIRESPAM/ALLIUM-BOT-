const fs = require('fs');
const config = require('../config');
const { lerConfig, salvarConfig } = require('./sistema');
const caminhoDb = './dados/usuarios.json';

function lerDb() { return fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {}; }
function salvarDb(db) { fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2)); }

function verificarPunicaoAtiva(remetente, isDono, isSubdono) {
  if (isDono || isSubdono) return null;
  const cfg = lerConfig();
  const pun = cfg.punidos?.[remetente];
  if (!pun) return null;
  if (Date.now() >= pun.ate) {
    delete cfg.punidos[remetente];
    salvarConfig(cfg);
    return null;
  }
  return pun;
}

async function comandoSubdonoPunicao({ sock, from, remetente, msg, comando, args, isDono, isSubdono, responder, reagir }) {
  const p = config.prefixo || '*';
  const cfg = lerConfig();
  if (!cfg.punidos) cfg.punidos = {};
  if (!cfg.dropsOff) cfg.dropsOff = {};

  const ehStaffBot = isDono || isSubdono;
  const ctx = msg?.message?.extendedTextMessage?.contextInfo;
  const alvo = ctx?.mentionedJid?.[0] || ctx?.participant;

  
  if (['subdonos', 'listasubs', 'subs', 'listavips', 'vips', 'delsubdono'].includes(comando)) {
    if (!ehStaffBot) return responder('🛡️ Apenas Subdonos e o Criador!');
    if (!cfg.subdonos) cfg.subdonos = [];
    if (!cfg.vips) cfg.vips = [];
    if (comando === 'delsubdono') {
      if (!isDono) return responder('🔱 Apenas o Dono Supremo pode remover Subdonos!');
      if (!alvo) return responder('🛡️ Marque quem deseja remover! Ex: *' + p + 'delsubdono @usuario*');
      cfg.subdonos = cfg.subdonos.filter(x => x !== alvo);
      salvarConfig(cfg);
      return sock.sendMessage(from, { text: '🗑️ @' + alvo.split('@')[0] + ' removido dos Subdonos!', mentions: [alvo] }, { quoted: msg });
    }
    const ehSubCmd = ['subdonos', 'listasubs', 'subs'].includes(comando);
    const lista = ehSubCmd ? cfg.subdonos : cfg.vips;
    const titulo = ehSubCmd ? '🛡️ *SUBDONOS REGISTRADOS (' + lista.length + ')*' : '💎 *VIPS REGISTRADOS (' + lista.length + ')*';
    if (!lista.length) return responder(titulo + '\n\n_Nenhum registrado ainda._');
    const txt = lista.map((j, i) => '*' + (i + 1) + '.* @' + j.split('@')[0]).join('\n');
    return sock.sendMessage(from, { text: titulo + '\n\n' + txt, mentions: lista }, { quoted: msg });
  }

  // 1. *menusubdono
  if (comando === 'menusubdono' || comando === 'subdono') {
    if (!ehStaffBot) return responder('🛡️ *Acesso restrito!* Apenas Subdonos e o Criador podem abrir o *' + p + 'menusubdono*.');
    await reagir('🛡️');
    return responder(
      '🛡️ *PAINEL DO SUBDONO — ' + config.nomeBot.toUpperCase() + '* 🛡️\n\n' +
      '⚖️ *PUNIÇÃO & CONTROLE DE MEMBROS*\n' +
      '• *' + p + 'punir @u [min] [motivo]* — Ignora comandos do alvo + aplica Debuff (-50% ganho/sorte)\n' +
      '• *' + p + 'despunir @u* — Remove a punição imediatamente\n' +
      '• *' + p + 'mute @u* / *' + p + 'desmute @u* — Apaga msgs do membro no grupo\n' +
      '• *' + p + 'bloq @u* / *' + p + 'desbloq @u* — Bloqueia usuário no bot\n' +
      '• *' + p + 'ban @u* / *' + p + 'promover @u* / *' + p + 'rebaixar @u*\n\n' +
      '🏰 *GESTÃO DE GRUPOS & EVENTOS*\n' +
      '• *' + p + 'abrir* / *' + p + 'fechar* — Abre ou fecha o grupo\n' +
      '• *' + p + 'marcar [aviso]* — Marca todos os membros\n' +
      '• *' + p + 'desligardrops* / *' + p + 'ligardrops* — Liga/desliga drops de 20 min\n' +
      '• *' + p + 'brincadeiras 1/0* | *' + p + 'bemvindo 1/0*\n' +
      '• *' + p + 'addvip @u* / *' + p + 'delvip @u* — Gerencia VIPs\n' +
      '• *' + p + 'salvarfiggolpe [CÓD]* — Cadastra figurinhas com som dos golpes'
    );
  }

  // 2. *desligardrops / *ligardrops / *drops 0|1
  if (['desligardrops', 'ligardrops', 'drops'].includes(comando)) {
    if (!from.endsWith('@g.us')) return responder('🩸 Use este comando dentro de um grupo!');
    if (!ehStaffBot) return responder('🛡️ Apenas Subdonos ou o Criador podem alterar os drops automáticos!');
    const desligar = comando === 'desligardrops' || args[0] === '0' || String(args[0]).toLowerCase() === 'off';
    cfg.dropsOff[from] = desligar;
    salvarConfig(cfg);
    await reagir(desligar ? '🔕' : '🩸');
    return responder(desligar
      ? '🔕 *Drops automáticos (20 min) DESLIGADOS* neste grupo!'
      : '🩸 *Drops automáticos (20 min) LIGADOS* neste grupo!');
  }

  // 3. *punir @u [minutos] [motivo] | *despunir @u
  if (comando === 'punir' || comando === 'castigar') {
    if (!ehStaffBot) return responder('🛡️ Apenas Subdonos e o Criador podem aplicar punições!');
    if (!alvo || alvo === remetente) return responder('⚖️ Use: *' + p + 'punir @usuario [minutos] [motivo]*\nEx: *' + p + 'punir @usuario 30 Flood no chat*');
    const mins = Math.min(10080, Math.max(1, parseInt(args.find(a => !a.startsWith('@')), 10) || 15));
    const motivo = args.filter(a => !a.startsWith('@') && isNaN(parseInt(a, 10))).join(' ').trim() || 'Quebra de regras';

    cfg.punidos[alvo] = { ate: Date.now() + mins * 60000, motivo, por: remetente };
    salvarConfig(cfg);

    const db = lerDb();
    if (db[alvo]) {
      db[alvo].debuffPunicaoAte = Date.now() + (mins * 2) * 60000;
      salvarDb(db);
    }

    await reagir('⚖️');
    return sock.sendMessage(from, {
      text:
        '⚖️🚫 *MEMBRO PUNIDO!*\n\n' +
        '👤 *Alvo:* @' + alvo.split('@')[0] + '\n' +
        '⏳ *Bot ignorando comandos por:* *' + mins + ' minuto(s)*\n' +
        '💀 *Debuff aplicado:* *-50% de ganho/sorte* por *' + (mins * 2) + ' min*\n' +
        '📝 *Motivo:* ' + motivo,
      mentions: [alvo]
    }, { quoted: msg });
  }

  if (comando === 'despunir') {
    if (!ehStaffBot) return responder('🛡️ Apenas Subdonos e o Criador!');
    if (!alvo) return responder('⚖️ Marque quem deseja despunir! Ex: *' + p + 'despunir @usuario*');
    delete cfg.punidos[alvo];
    salvarConfig(cfg);
    const db = lerDb();
    if (db[alvo]) { delete db[alvo].debuffPunicaoAte; salvarDb(db); }
    await reagir('✅');
    return sock.sendMessage(from, { text: '✅ Punição e debuff de @' + alvo.split('@')[0] + ' removidos!', mentions: [alvo] }, { quoted: msg });
  }

  return false;
}

module.exports = { comandoSubdonoPunicao, verificarPunicaoAtiva };
