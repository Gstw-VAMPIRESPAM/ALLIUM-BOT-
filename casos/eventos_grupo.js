const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const { fmtNum, ehDonoOuBot } = require('./parser_apostas');
const caminhoDb = './dados/usuarios.json';

function lerDb() { return fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {}; }
function salvarDb(db) { fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2)); }

const ASSALTOS_ATIVOS = new Map();
const DROPS_ATIVOS = new Map();

async function comandoEventosGrupo({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo || '*';

  // ==========================================================
  // 1. ASSALTO A BANCO EM GRUPO (*assaltobanco | *entrarassalto)
  // ==========================================================
  if (comando === 'assaltobanco' || comando === 'entrarassalto') {
    const db = lerDb();
    if (!db[remetente]) return responder('❌ Crie seu perfil primeiro!');

    if (comando === 'assaltobanco') {
      if (ASSALTOS_ATIVOS.has(from)) return responder('🚨 Já existe um assalto sendo planejado! Entre com *' + p + 'entrarassalto*!');
      const bando = [remetente];
      ASSALTOS_ATIVOS.set(from, bando);

      setTimeout(async () => {
        const eq = ASSALTOS_ATIVOS.get(from);
        ASSALTOS_ATIVOS.delete(from);
        if (!eq || !eq.length) return;

        const dbA = lerDb();
        const chance = Math.min(0.75, 0.35 + eq.length * 0.10);
        if (Math.random() < chance) {
          const total = (crypto.randomInt(5, 26) * 100000) * eq.length;
          const parte = Math.floor(total / eq.length);
          for (const jid of eq) {
            if (dbA[jid]) dbA[jid].sangue = (dbA[jid].sangue || 0) + parte;
          }
          salvarDb(dbA);
          await sock.sendMessage(from, {
            text:
              '💰🚨 *ASSALTO AO BANCO CONCLUÍDO COM SUCESSO!*\n\n' +
              '🎭 *Bando (' + eq.length + ' membros):* ' + eq.map(j => '@' + j.split('@')[0]).join(', ') + '\n' +
              '🩸 *Parte de cada um:* *+' + fmtNum(parte) + ' 🩸*!',
            mentions: eq
          }).catch(() => {});
        } else {
          for (const jid of eq) {
            if (dbA[jid]) dbA[jid].sangue = Math.max(0, (dbA[jid].sangue || 0) - 5000);
          }
          salvarDb(dbA);
          await sock.sendMessage(from, {
            text:
              '🚓💥 *A POLÍCIA INTERCEPTOU O BANDO!*\n' +
              'Todos pagaram *5.000 🩸* de fiança: ' + eq.map(j => '@' + j.split('@')[0]).join(', '),
            mentions: eq
          }).catch(() => {});
        }
      }, 45000);

      return sock.sendMessage(from, {
        text:
          '🎭 *PLANO DE ASSALTO AO BANCO INICIADO!*\n' +
          '👑 *Líder:* @' + remetente.split('@')[0] + '\n' +
          '⏱️ *Tempo para entrar:* 45 segundos _(Máx. 4 membros — quanto mais gente, maior a chance e o lucro!)_\n\n' +
          '👉 Digite *' + p + 'entrarassalto* para participar!',
        mentions: [remetente]
      }, { quoted: msg });
    }

    const eq = ASSALTOS_ATIVOS.get(from);
    if (!eq) return responder('ℹ️ Nenhum assalto planejado agora. Inicie com *' + p + 'assaltobanco*!');
    if (eq.includes(remetente)) return responder('✅ Você já está no bando!');
    if (eq.length >= 4) return responder('⚠️ O bando já atingiu o limite de 4 assaltantes!');
    eq.push(remetente);
    return responder('🎭 Entrou no bando! (*' + eq.length + '/4* membros prontos)');
  }

  // ==========================================================
  // 2. DROP RELÂMPAGO NO CHAT (*drop | *pegar [CODIGO])
  // ==========================================================
  if (comando === 'drop' || comando === 'pegar') {
    if (comando === 'drop') {
      if (!ehDonoOuBot(msg, remetente)) return responder('🔱 Apenas o Dono pode soltar drops relâmpago!');
      const cod = 'VAMP' + crypto.randomInt(100, 999);
      const premio = crypto.randomInt(1, 11) * 250000;
      DROPS_ATIVOS.set(from, { cod, premio, expira: Date.now() + 60000 });
      return responder(
        '🎁⚡ *DROP RELÂMPAGO CAIU NO GRUPO!*\n\n' +
        '🩸 *Prêmio:* *' + fmtNum(premio) + ' 🩸*\n' +
        '👉 O primeiro a digitar *' + p + 'pegar ' + cod + '* em até 60s leva tudo!'
      );
    }

    const d = DROPS_ATIVOS.get(from);
    if (!d || Date.now() > d.expira) {
      DROPS_ATIVOS.delete(from);
      return responder('💨 Nenhum drop ativo no momento (ou já foi pego)!');
    }
    const tent = String(args[0] || '').toUpperCase().trim();
    if (tent !== d.cod) return responder('❌ Código incorreto! Digite exatamente *' + p + 'pegar ' + d.cod + '*');

    DROPS_ATIVOS.delete(from);
    const db = lerDb();
    if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
    db[remetente].sangue = (db[remetente].sangue || 0) + d.premio;
    salvarDb(db);

    return sock.sendMessage(from, {
      text: '🎉⚡ @' + remetente.split('@')[0] + ' pegou o Drop Relâmpago primeiro e ganhou *+' + fmtNum(d.premio) + ' 🩸*!',
      mentions: [remetente]
    }, { quoted: msg });
  }

  // ==========================================================
  // 3. STREAK DE PRESENÇA (*streak)
  // ==========================================================
  if (comando === 'streak' || comando === 'presenca') {
    const db = lerDb();
    if (!db[remetente]) return responder('❌ Crie seu perfil primeiro!');
    const u = db[remetente];
    const hoje = new Date().toISOString().slice(0, 10);
    const ontem = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

    if (u.ultimoStreakDia === hoje) {
      return responder('🔥 *SUA OFENSIVA (STREAK):* *' + (u.streakDias || 1) + ' dia(s) seguidos*!\n✅ Presença de hoje já registrada.');
    }

    u.streakDias = u.ultimoStreakDia === ontem ? (u.streakDias || 0) + 1 : 1;
    u.ultimoStreakDia = hoje;
    const bonus = u.streakDias * 2500;
    u.sangue = (u.sangue || 0) + bonus;

    let marcoTxt = '';
    if ([3, 7, 15, 30].includes(u.streakDias)) {
      u.coroas = Math.min(5, (u.coroas || 0) + 1);
      marcoTxt = '\n👑 *MARCO DE ' + u.streakDias + ' DIAS!* Ganhou *+1 Coroa Vazia 👑* extra!';
    }
    salvarDb(db);
    return responder(
      '🔥 *PRESENÇA DIÁRIA REGISTRADA!*\n' +
      '📅 *Sequência:* *' + u.streakDias + ' dia(s) seguidos*\n' +
      '🩸 *Bônus:* *+' + fmtNum(bonus) + ' 🩸*' + marcoTxt
    );
  }

  return false;
}

module.exports = { comandoEventosGrupo };
