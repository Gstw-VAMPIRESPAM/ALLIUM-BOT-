const fs = require('fs');
const config = require('../config');
const caminhoAtv = './dados/atividade.json';

function diaAtual() {
  return new Date().toLocaleDateString('pt-BR', { timeZone: 'America/Manaus' });
}

let cacheAtv = null;
let sujoAtv = false;
function lerAtv() {
  if (cacheAtv) return cacheAtv;
  if (!fs.existsSync(caminhoAtv)) fs.writeFileSync(caminhoAtv, JSON.stringify({}));
  cacheAtv = JSON.parse(fs.readFileSync(caminhoAtv));
  return cacheAtv;
}
setInterval(() => {
  if (sujoAtv && cacheAtv) {
    sujoAtv = false;
    fs.writeFile(caminhoAtv, JSON.stringify(cacheAtv), () => {});
  }
}, 15000);

function registrarMensagemGrupo(from, remetente, nomeUsuario, isComando) {
  if (!from.endsWith('@g.us')) return;
  const db = lerAtv();
  const hoje = diaAtual();

  if (!db[from]) db[from] = { _data: hoje, usuarios: {} };
  if (!db[from].usuarios) db[from] = { _data: hoje, usuarios: db[from] };

  if (db[from]._data !== hoje) {
    db[from]._data = hoje;
    for (const u of Object.values(db[from].usuarios)) {
      u.msgsHoje = 0;
      u.cmdsHoje = 0;
    }
  }

  const users = db[from].usuarios;
  if (!users[remetente]) {
    users[remetente] = { nome: nomeUsuario || 'Membro', msgs: 0, cmds: 0, msgsHoje: 0, cmdsHoje: 0 };
  }
  const u = users[remetente];
  if (nomeUsuario && nomeUsuario !== 'Usuário') u.nome = nomeUsuario;

  u.msgs = (u.msgs || 0) + 1;
  u.msgsHoje = (u.msgsHoje || 0) + 1;
  if (isComando) {
    u.cmds = (u.cmds || 0) + 1;
    u.cmdsHoje = (u.cmdsHoje || 0) + 1;
  }

  sujoAtv = true;
}

async function comandoAtividade(sock, msg, comando, args, from, remetente, isDono, isSubdono, responder, reagir) {
  const cmdsValidos = ['atividade', 'atividades', 'atividadediaria', 'atividadesdiarias', 'rankmsg'];
  if (!cmdsValidos.includes(comando)) return false;
  if (!from.endsWith('@g.us')) return responder('📊 Esse relatório funciona apenas dentro de grupos!');

  let isUserAdm = false;
  try {
    const meta = await sock.groupMetadata(from);
    const senderPn = msg.key.participantAlt || '';
    const remNum = remetente.split(':')[0].split('@')[0];
    const pnNum = senderPn.split(':')[0].split('@')[0];
    for (const p of meta.participants) {
      if (p.admin !== 'admin' && p.admin !== 'superadmin') continue;
      const pId = (p.id || '').split(':')[0].split('@')[0];
      const pPn = (p.phoneNumber || '').split(':')[0].split('@')[0];
      if ([remNum, pnNum].filter(Boolean).some(n => n === pId || n === pPn)) isUserAdm = true;
    }
  } catch {}

  if (!isUserAdm && !isDono && !isSubdono) {
    await reagir('🚫');
    return responder('🚫 *Apenas administradores do grupo, Subdonos ou o Criador podem ver o relatório de atividade!*');
  }

  await reagir('📊');
  const db = lerAtv();
  const hoje = diaAtual();
  const registro = db[from] || { _data: hoje, usuarios: {} };
  const users = registro.usuarios || registro;
  const ehDiario = comando.includes('diaria') || ['hoje', 'diario', 'diaria'].includes((args[0] || '').toLowerCase());

  if (ehDiario) {
    const listaHoje = Object.entries(users)
      .filter(([, u]) => (u.msgsHoje || 0) > 0 && registro._data === hoje)
      .sort((a, b) => (b[1].msgsHoje || 0) - (a[1].msgsHoje || 0));

    if (listaHoje.length === 0) return responder('📅 Ainda não há atividade registrada *hoje* (' + hoje + ').');

    const totalMsgsHoje = listaHoje.reduce((acc, [, u]) => acc + (u.msgsHoje || 0), 0);
    const totalCmdsHoje = listaHoje.reduce((acc, [, u]) => acc + (u.cmdsHoje || 0), 0);

    let txt = '📅 *ATIVIDADE DIÁRIA (' + hoje + ')*\n' +
      '💬 *Mensagens hoje:* ' + totalMsgsHoje + ' | ⚡ *Comandos:* ' + totalCmdsHoje + '\n\n';

    listaHoje.slice(0, 15).forEach(([id, u], i) => {
      const med = i === 0 ? '🥇' : (i === 1 ? '🥈' : (i === 2 ? '🥉' : (i + 1) + 'º'));
      const nomeLimpo = (u.nome || id.split('@')[0]).replace(/@/g, '');
      txt += med + ' *' + nomeLimpo + '* — ' + u.msgsHoje + ' msgs | ' + (u.cmdsHoje || 0) + ' cmds\n';
    });

    return responder(txt.trim());
  }

  const entradas = Object.entries(users).sort((a, b) => (b[1].msgs || 0) - (a[1].msgs || 0));
  if (entradas.length === 0) return responder('📊 Ainda não há mensagens registradas neste grupo.');

  const totalMsgs = entradas.reduce((acc, [, u]) => acc + (u.msgs || 0), 0);
  const totalCmds = entradas.reduce((acc, [, u]) => acc + (u.cmds || 0), 0);
  const totalHoje = registro._data === hoje ? entradas.reduce((acc, [, u]) => acc + (u.msgsHoje || 0), 0) : 0;

  let txt = '📊 *ATIVIDADE GERAL DO GRUPO*\n' +
    '💬 *Total Geral:* ' + totalMsgs + ' msgs | ⚡ *Comandos:* ' + totalCmds + '\n' +
    '📅 *Movimento Hoje:* ' + totalHoje + ' msgs _(use *' + config.prefixo + 'atividadediaria*)_\n\n';

  entradas.slice(0, 15).forEach(([id, u], i) => {
    const med = i === 0 ? '🥇' : (i === 1 ? '🥈' : (i === 2 ? '🥉' : (i + 1) + 'º'));
    const nomeLimpo = (u.nome || id.split('@')[0]).replace(/@/g, '');
    txt += med + ' *' + nomeLimpo + '* — ' + (u.msgs || 0) + ' msgs | ' + (u.cmds || 0) + ' cmds\n';
  });

  return responder(txt.trim());
}

module.exports = { registrarMensagemGrupo, comandoAtividade };
