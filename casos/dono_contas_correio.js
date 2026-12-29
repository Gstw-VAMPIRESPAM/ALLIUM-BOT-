const { lerDbRapido, salvarDbRapido } = require('./cache_db');
const { grupoTemTokenAtivo } = require('./tokens');
const fs = require('fs');
const config = require('../config');
const { fmtNum, ehDonoOuBot } = require('./parser_apostas');
const caminhoDb = './dados/usuarios.json';


async function comandoContasCorreio({ sock, from, remetente, msg, comando, args, texto, responder, reagir }) {
  const p = config.prefixo;

  // ==========================================================
  // 1. *contas / *saldos — Lista @ de todos com sangue (Dono/Bot)
  // ==========================================================
  if (comando === 'join' || comando === 'entrar') {
    if (!ehDonoOuBot(msg, remetente)) return responder('🔱 Comando exclusivo do Dono!');
    const _rawJoin = (msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || args.join(' ') || '').trim();
    const _mCode = _rawJoin.match(/chat\.whatsapp\.com\/(?:invite\/)?([0-9A-Za-z_-]{18,28})/i);
    if (!_mCode || !_mCode[1]) {
      return responder('❌ Envie um link válido do WhatsApp! Ex: *' + p + 'join https://whatsapp.com*');
    }
    try {
      const resJoin = await sock.groupAcceptInvite(_mCode[1]);
      const _gJoinId = String(resJoin || '').includes('@g.us') ? resJoin : (resJoin + '@g.us');
      await responder('✅ *Entrei no grupo com sucesso!*');

      if (!grupoTemTokenAtivo(_gJoinId)) {
        setTimeout(async () => {
          try {
            await sock.sendMessage(_gJoinId, {
              text:
                '⚠️ *AVISO DE ATIVAÇÃO (30 SEGUNDOS)*\n\n' +
                'Este grupo ainda *não possui um Token ativo* do Allium Bot!\n' +
                '⏳ Vocês têm *30 segundos* para ativar uma chave com *' + p + 'ativartoken [CHAVE]*, caso contrário sairei automaticamente do grupo!'
            });
          } catch {}
        }, 1500);

        setTimeout(async () => {
          try {
            if (!grupoTemTokenAtivo(_gJoinId)) {
              await sock.sendMessage(_gJoinId, { text: '⌛ *Tempo esgotado!* Nenhum token foi ativado neste grupo. Saindo automaticamente...' });
              await sock.groupLeave(_gJoinId);
            }
          } catch {}
        }, 31500);
      }
      return true;
    } catch (e) {
      return responder('❌ Não consegui entrar no grupo (link expirado, revogado ou fui removido anteriormente).');
    }
  }

  if (comando === 'meuip') {
    if (!ehDonoOuBot(msg, remetente)) return responder('🔱 Comando exclusivo do Dono!');
    try {
      const ip = require('child_process').execFileSync('curl', ['-4', '-s', '--max-time', '8', 'https://ipify.org'], { encoding: 'utf8' }).trim();
      return responder('🌐 *IP Externo Atual do Bot:* `' + ip + '`');
    } catch { return responder('❌ Não consegui verificar o IP agora.'); }
  }

    if (comando === 'brawlkey' || comando === 'chavebrawl') {
    if (!ehDonoOuBot(msg, remetente)) return responder('🔱 Comando exclusivo do Dono!');
    const rawK = (msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '').trim();
    const nova = rawK.replace(/^\S+\s+/, '').replace(/\s+/g, '').trim();
    if (!nova || nova.split('.').length !== 3) {
      return responder('⚠️ *Token incompleto!* Copie o token inteiro da Supercell (ele tem 3 partes separadas por pontos) e envie:\n*' + p + 'brawlkey SEU_TOKEN_COMPLETO*');
    }
    process.env.BRAWL_API_KEY = nova;
    let env = fs.existsSync('.env') ? fs.readFileSync('.env', 'utf8') : '';
    if (/^BRAWL_API_KEY=/m.test(env)) env = env.replace(/^BRAWL_API_KEY=.*/m, 'BRAWL_API_KEY=' + nova);
    else env += '\nBRAWL_API_KEY=' + nova + '\n';
    fs.writeFileSync('.env', env);
    return responder('✅ *Chave completa da Supercell salva (' + nova.length + ' caracteres)!*');
  }

  if (comando === 'setdono') {
    const lidAtual = String(msg?.key?.participant || msg?.key?.remoteJid || '').split(':')[0];
    fs.writeFileSync('./dados/dono_lid_pend.txt', lidAtual);
    return responder('🔱 *LID capturado:* `' + lidAtual + '`\n👉 Agora envie *' + p + 'confirmardono* pelo número do Bot para vincular esse ID como Dono permanente!');
  }

  if (comando === 'confirmardono') {
    if (msg?.key?.fromMe !== true) return responder('⚠️ Envie *' + p + 'confirmardono* a partir do próprio número do Bot!');
    if (!fs.existsSync('./dados/dono_lid_pend.txt')) return responder('ℹ️ Primeiro envie *' + p + 'setdono* pelo seu número pessoal.');
    const pend = fs.readFileSync('./dados/dono_lid_pend.txt', 'utf8').trim();
    fs.writeFileSync('./dados/dono_lid.txt', pend);
    fs.unlinkSync('./dados/dono_lid_pend.txt');
    return responder('✅ *Dono vinculado com sucesso!* Seu número pessoal (`' + pend + '`) agora tem 100% dos poderes de Dono!');
  }

  if (comando === 'contas' || comando === 'saldos' || comando === 'listarsangue') {
    if (!ehDonoOuBot(msg, remetente)) {
      return responder('🔱 *Acesso Negado!* Comando exclusivo do Dono e do Bot.');
    }
    if (!fs.existsSync(caminhoDb)) return responder('📭 Nenhum usuário registrado ainda.');
    const db = JSON.parse(fs.readFileSync(caminhoDb, 'utf8'));
    const lista = Object.entries(db)
      .filter(([jid, u]) => jid && jid.includes('@') && (u?.sangue || 0) > 0)
      .sort((a, b) => (b[1].sangue || 0) - (a[1].sangue || 0));

    if (!lista.length) return responder('📭 Ninguém possui sangue registrado no momento.');

    const mentions = [];
    let out = '🔱 *AUDITORIA DE CONTAS COM SANGUE (' + lista.length + ')*\n\n';
    lista.forEach(([jid, u], i) => {
      const cleanJid = jid.split(':')[0];
      mentions.push(cleanJid);
      out += '*' + (i + 1) + '.* @' + cleanJid.split('@')[0] + ' — *' + fmtNum(u.sangue) + ' 🩸*\n';
    });

    await sock.sendMessage(from, { text: out.slice(0, 3900), mentions }, { quoted: msg });
    return true;
  }

  // ==========================================================
  // 2. *correio — Mensagem anônima para PV (@ ou 55...) ou Grupo
  // ==========================================================
  if (comando === 'correio' || comando === 'anonimo') {
    const rawMsg = (msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '').trim();
    const corpo = rawMsg.replace(/^\S+\s*/, '').trim();

    if (!corpo) {
      return responder(
        '💌 *CORREIO ANÔNIMO*\n\n' +
        '1️⃣ *Para o PV de alguém (por @ ou número):*\n' +
        '   • *' + p + 'correio @usuario Sua mensagem*\n' +
        '   • *' + p + 'correio 5592999999999 Sua mensagem*\n\n' +
        '2️⃣ *Para um Grupo (pelo nome):*\n' +
        '   • *' + p + 'correio grupo Nome do Grupo | Sua mensagem*'
      );
    }

    // Caso A: Enviar para um Grupo pelo nome (*correio grupo Nome | Mensagem)
    if (/^grupo\s+/i.test(corpo)) {
      const semPrefix = corpo.replace(/^grupo\s+/i, '');
      const sep = semPrefix.indexOf('|');
      if (sep === -1) {
        return responder('⚠️ Separe o nome do grupo e a mensagem com *|*\nEx: *' + p + 'correio grupo Tropa da Noite | Oi gente!*');
      }
      const nomeBusca = semPrefix.slice(0, sep).trim().toLowerCase();
      const recado = semPrefix.slice(sep + 1).trim();
      if (!nomeBusca || !recado) return responder('⚠️ Informe o nome do grupo e a mensagem!');

      try {
        const grupos = await sock.groupFetchAllParticipating();
        const achado = Object.values(grupos).find(g => (g.subject || '').toLowerCase().includes(nomeBusca));
        if (!achado) return responder('❌ Não encontrei nenhum grupo com o nome *"' + nomeBusca + '"*.');

        await sock.sendMessage(achado.id, {
          text: '💌 *CORREIO ANÔNIMO RECEBIDO NO GRUPO!*\n\n📝 _"' + recado + '"_'
        });
        await reagir('✅');
        return responder('✅ Mensagem anônima entregue no grupo *' + achado.subject + '*!');
      } catch {
        return responder('❌ Não consegui enviar para esse grupo agora.');
      }
    }

    // Caso B: Enviar para PV (por @mencionado, mensagem respondida ou número 55...)
    const mentioned = msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    const quotedPart = msg?.message?.extendedTextMessage?.contextInfo?.participant;
    let alvoJid = mentioned || quotedPart || null;
    let recadoPv = corpo;

    if (mentioned) {
      recadoPv = corpo.replace(/@\d+/g, '').trim();
    } else if (!alvoJid) {
      const mNum = corpo.match(/^@?(\d{10,15})\s+([\s\S]+)$/);
      if (mNum) {
        alvoJid = mNum[1] + '@s.whatsapp.net';
        recadoPv = mNum[2].trim();
      }
    }

    if (!alvoJid || !recadoPv) {
      return responder('⚠️ Marque alguém (@u) ou digite o número com DDD (ex: *' + p + 'correio 5592999999999 Oi!*)');
    }

    try {
      await sock.sendMessage(alvoJid, {
        text: '💌 *VOCÊ RECEBEU UM CORREIO ANÔNIMO!*\n\n📝 _"' + recadoPv + '"_'
      });
      await reagir('💌');
      return responder('✅ Correio anônimo enviado no privado com sucesso!');
    } catch {
      return responder('❌ Não consegui entregar a mensagem no privado desse número.');
    }
  }

  return false;
}

module.exports = { comandoContasCorreio };
