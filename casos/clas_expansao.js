const fs = require('fs');
const config = require('../config');
const { fmtNum } = require('./parser_apostas');
const caminhoDb = './dados/usuarios.json';
const caminhoClas = './dados/clas.json';

function lerDb() { return fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {}; }
function salvarDb(db) { fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2)); }
function lerClas() { return fs.existsSync(caminhoClas) ? JSON.parse(fs.readFileSync(caminhoClas)) : {}; }
function salvarClas(c) { fs.writeFileSync(caminhoClas, JSON.stringify(c, null, 2)); }

function acharClaDoMembro(clas, jid) {
  for (const [id, c] of Object.entries(clas)) {
    if (c.lider === jid || (Array.isArray(c.membros) && c.membros.includes(jid))) return { id, cla: c };
  }
  return null;
}

async function comandoClasExpansao({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo || '*';
  const sub = String(args[0] || '').toLowerCase();

  if (comando === 'cla' && ['evoluir', 'buff', 'salario', 'sair', 'expulsar'].includes(sub)) {
    const clas = lerClas();
    const db = lerDb();
    if (!db[remetente]) return responder('❌ Crie seu perfil primeiro!');
    const meu = acharClaDoMembro(clas, remetente);

    if (!meu) {
      if (db[remetente].cla) {
        const antigo = db[remetente].cla;
        delete db[remetente].cla;
        salvarDb(db);
        if (sub === 'sair') return responder('🚪 Seu vínculo com o clã antigo (*' + antigo + '*) foi limpo!');
      }
      return responder('🏰 Você não pertence a nenhum clã! Use *' + p + 'cla criar [Nome]* ou *' + p + 'cla entrar*.');
    }

    const { id, cla } = meu;
    if (!cla.nivel) cla.nivel = 1;

    if (sub === 'evoluir') {
      if (cla.lider !== remetente) return responder('👑 Apenas o *Líder do Clã* pode evoluir a Sede!');
      if (cla.nivel >= 10) return responder('🏰 A Sede do Clã já atingiu o *Nível Máximo (10)*!');
      const custo = cla.nivel * 250000;
      if ((cla.cofre || 0) < custo) {
        return responder('💰 Cofre insuficiente! Evoluir para o *Nível ' + (cla.nivel + 1) + '* custa *' + fmtNum(custo) + ' 🩸* do cofre (Atual: *' + fmtNum(cla.cofre || 0) + ' 🩸*).');
      }
      cla.cofre -= custo;
      cla.nivel += 1;
      salvarClas(clas);
      return responder(
        '⬆️🏰 *SEDE DO CLÃ EVOLUÍDA PARA O NÍVEL ' + cla.nivel + '!*\n' +
        '🩸 *Bônus permanente de todos os membros:* *+' + (cla.nivel * 5) + '%* em caçadas e dividendos!'
      );
    }

    if (sub === 'buff') {
      if (cla.lider !== remetente) return responder('👑 Apenas o *Líder do Clã* pode ativar o Ritual Coletivo!');
      if (cla.buffAte && Date.now() < cla.buffAte) {
        const m = Math.ceil((cla.buffAte - Date.now()) / 60000);
        return responder('🔥 O Ritual do Clã já está ativo por mais *' + m + ' min*!');
      }
      const custoBuff = 500000;
      if ((cla.cofre || 0) < custoBuff) return responder('💰 Precisa de *500.000 🩸* no cofre do clã para ativar o Ritual!');
      cla.cofre -= custoBuff;
      cla.buffAte = Date.now() + 30 * 60000;
      salvarClas(clas);
      return responder(
        '🩸🔥 *RITUAL SOMBRIO DO CLÃ ATIVADO!*\n' +
        'Todos os membros de *' + cla.nome + '* ganharam *+20% de Sorte e Lucro* por *30 minutos*!'
      );
    }
    if (sub === 'salario') {
      const cdSal = 48 * 3600000;
      if (Date.now() - (db[remetente].ultimoSalarioCla || 0) < cdSal) {
        const hrs = Math.ceil((cdSal - (Date.now() - db[remetente].ultimoSalarioCla)) / 3600000);
        return responder('⏳ O salário do clã só pode ser resgatado a cada *2 dias (48h)*! Volte em *' + hrs + 'h*.');
      }
      const ganho = Math.min(250000, 10000 + (cla.nivel || 1) * 15000);
      db[remetente].ultimoSalarioCla = Date.now();
      db[remetente].sangue = (db[remetente].sangue || 0) + ganho;
      salvarDb(db);
      return responder('💰🏰 *SALÁRIO DO CLÃ RESGATADO (48h)!*\nVocê recebeu *+' + fmtNum(ganho) + ' 🩸* do fundo imperial de *' + cla.nome + '* (Sede Nv.' + cla.nivel + ')!');
    }

    if (sub === 'sair') {
      if (cla.lider === remetente) return responder('⚠️ O líder não pode sair sem dissolver o clã! Use *' + p + 'cla dissolver* se quiser apagar.');
      cla.membros = (cla.membros || []).filter(m => m !== remetente);
      delete db[remetente].cla;
      salvarClas(clas);
      salvarDb(db);
      return responder('🚪 Você saiu do clã *' + cla.nome + '*.');
    }

    if (sub === 'expulsar') {
      if (cla.lider !== remetente) return responder('👑 Apenas o líder pode expulsar membros!');
      const alvo = msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
      if (!alvo || alvo === remetente) return responder('🎯 Marque o membro! Ex: *' + p + 'cla expulsar @usuario*');
      cla.membros = (cla.membros || []).filter(m => m !== alvo);
      if (db[alvo]) delete db[alvo].cla;
      salvarClas(clas);
      salvarDb(db);
      return sock.sendMessage(from, { text: '🚫 @' + alvo.split('@')[0] + ' foi expulso do clã *' + cla.nome + '*.', mentions: [alvo] }, { quoted: msg });
    }
  }

  if (comando === 'sabotar') {
    const db = lerDb();
    const clas = lerClas();
    if (!db[remetente]) return responder('❌ Crie seu perfil primeiro!');
    const meu = acharClaDoMembro(clas, remetente);
    if (!meu) return responder('🏰 Você precisa pertencer a um clã para sabotar rivais!');

    if (Date.now() - (db[remetente].ultimaSabotagem || 0) < 3600000) {
      const m = Math.ceil((3600000 - (db[remetente].ultimaSabotagem)) / 60000);
      return responder('⏳ Seus espiões estão descansando! Aguarde *' + m + ' min*.');
    }

    const alvoLider = msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || msg?.message?.extendedTextMessage?.contextInfo?.participant;
    if (!alvoLider) return responder('🗡️ Marque o líder do clã rival! Ex: *' + p + 'sabotar @lider*');
    const alvoClaObj = acharClaDoMembro(clas, alvoLider);
    if (!alvoClaObj || alvoClaObj.id === meu.id) return responder('⚠️ Escolha o líder de um clã inimigo!');

    db[remetente].ultimaSabotagem = Date.now();
    const defesa = (alvoClaObj.cla.nivel || 1) * 0.04;
    const chanceSucesso = Math.max(0.15, 0.50 - defesa);

    if (Math.random() < chanceSucesso && (alvoClaObj.cla.cofre || 0) >= 10000) {
      const pct = (Math.floor(Math.random() * 11) + 5) / 100;
      const roubado = Math.floor(alvoClaObj.cla.cofre * pct);
      alvoClaObj.cla.cofre -= roubado;
      meu.cla.cofre = (meu.cla.cofre || 0) + roubado;
      salvarClas(clas);
      salvarDb(db);
      return sock.sendMessage(from, {
        text:
          '🗡️💰 *SABOTAGEM DE CLÃ BEM-SUCEDIDA!*\n' +
          '@' + remetente.split('@')[0] + ' infiltrou o clã *' + alvoClaObj.cla.nome + '* (@' + alvoLider.split('@')[0] + ') e desviou *' + fmtNum(roubado) + ' 🩸* direto para o cofre de *' + meu.cla.nome + '*!',
        mentions: [remetente, alvoLider]
      }, { quoted: msg });
    }

    const multa = Math.min(db[remetente].sangue || 0, 15000);
    db[remetente].sangue = Math.max(0, (db[remetente].sangue || 0) - multa);
    salvarDb(db);
    return responder('🚨 *SABOTAGEM FRACASSADA!* As defesas de *' + alvoClaObj.cla.nome + '* (Sede Nv.' + (alvoClaObj.cla.nivel || 1) + ') capturaram você! Multa: *-' + fmtNum(multa) + ' 🩸*.');
  }

  return false;
}

module.exports = { comandoClasExpansao };
