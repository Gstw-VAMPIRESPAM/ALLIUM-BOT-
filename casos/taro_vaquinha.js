const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const { fmtNum, parseValorAposta } = require('./parser_apostas');
const caminhoDb = './dados/usuarios.json';

function lerDb() { return fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {}; }
function salvarDb(db) { fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2)); }

const CARTAS_TARO = [
  { nome: '🌕 A Lua de Sangue', msg: 'Os astros favorecem seus instintos! Você recebeu *+15% de Sorte* por 15 minutos!', buff: 15, premio: 5000 },
  { nome: '☀️ O Sol Eclipse', msg: 'Uma onda de prosperidade ilumina seu caminho! Ganhou *+25.000 🩸* na hora!', buff: 10, premio: 25000 },
  { nome: '🎡 A Roda do Destino', msg: 'Grandes reviravoltas estão próximas! Você recebeu *+20% de Sorte* por 15 minutos!', buff: 20, premio: 10000 },
  { nome: '💀 O Ceifador Silencioso', msg: 'Cuidado com apostas arriscadas hoje... mas você encontrou *+2.500 🩸* nas sombras.', buff: 0, premio: 2500 },
  { nome: '👑 O Imperador Carmesim', msg: 'Domínio absoluto! Ganhou *+50.000 🩸* e *+15% de Sorte* por 15 minutos!', buff: 15, premio: 50000 }
];

const VAQUINHAS = new Map();

async function comandoTaroVaquinha({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo || '*';
  const db = lerDb();
  if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
  const u = db[remetente];

  // 1. TARÔ MÍSTICO (*taro [pergunta opcional])
  if (comando === 'taro' || comando === 'oraculo') {
    const cd = 2 * 3600000; // 2 horas
    if (Date.now() - (u.ultimoTaro || 0) < cd) {
      const m = Math.ceil((cd - (Date.now() - u.ultimoTaro)) / 60000);
      return responder('🔮 As cartas estão descansando! Consulte o Tarô novamente em *' + m + ' min*.');
    }
    u.ultimoTaro = Date.now();
    const carta = CARTAS_TARO[crypto.randomInt(0, CARTAS_TARO.length)];
    u.sangue = (u.sangue || 0) + carta.premio;
    if (carta.buff > 0) {
      u.buffTaroPct = carta.buff;
      u.buffTaroAte = Date.now() + 15 * 60000;
    }
    salvarDb(db);
    return responder(
      '🔮✨ *LEITURA DO TARÔ VAMPÍRICO*\n\n' +
      '🃏 *Carta revelada:* *' + carta.nome + '*\n' +
      '📜 ' + carta.msg
    );
  }

  // 2. VAQUINHA COMUNITÁRIA (*vaquinha [meta] | *contribuir [val] | *sacarvaquinha)
  if (['vaquinha', 'contribuir', 'sacarvaquinha'].includes(comando)) {
    if (comando === 'vaquinha') {
      const v = VAQUINHAS.get(from);
      if (!args[0]) {
        if (!v) return responder('🏺 Nenhuma vaquinha aberta neste grupo! Crie uma com *' + p + 'vaquinha [meta]* (ex: *' + p + 'vaquinha 500000*).');
        const pct = Math.min(100, Math.floor((v.arrecadado / v.meta) * 100));
        return sock.sendMessage(from, {
          text:
            '🏺 *VAQUINHA DO GRUPO*\n' +
            '👑 *Criador:* @' + v.criador.split('@')[0] + '\n' +
            '💰 *Arrecadado:* *' + fmtNum(v.arrecadado) + ' / ' + fmtNum(v.meta) + ' 🩸* (' + pct + '%)\n\n' +
            '👉 Contribuir: *' + p + 'contribuir [valor/%]*\n👉 Criador sacar: *' + p + 'sacarvaquinha*',
          mentions: [v.criador]
        }, { quoted: msg });
      }
      if (v) return responder('⚠️ Já existe uma vaquinha ativa neste grupo! Veja em *' + p + 'vaquinha*.');
      const meta = parseValorAposta(args[0], 1e24);
      if (!meta || meta < 1000) return responder('🩸 Defina uma meta de pelo menos *1.000 🩸*!');
      VAQUINHAS.set(from, { criador: remetente, meta, arrecadado: 0 });
      return sock.sendMessage(from, {
        text: '🏺✨ *VAQUINHA ABERTA POR @' + remetente.split('@')[0] + '!*\n🎯 *Meta:* *' + fmtNum(meta) + ' 🩸*\n👉 Ajude doando com *' + p + 'contribuir [valor/%]*!',
        mentions: [remetente]
      }, { quoted: msg });
    }

    const v = VAQUINHAS.get(from);
    if (!v) return responder('ℹ️ Nenhuma vaquinha ativa no grupo!');

    if (comando === 'contribuir') {
      const val = parseValorAposta(args[0], u.sangue || 0);
      if (!val || val < 10 || val > (u.sangue || 0)) return responder('🩸 Informe um valor válido da sua carteira!');
      u.sangue -= val;
      v.arrecadado += val;
      salvarDb(db);
      const pct = Math.min(100, Math.floor((v.arrecadado / v.meta) * 100));
      return responder('🤝 Doou *' + fmtNum(val) + ' 🩸* para a vaquinha! (*' + fmtNum(v.arrecadado) + ' / ' + fmtNum(v.meta) + ' 🩸* — *' + pct + '%*)');
    }

    if (comando === 'sacarvaquinha') {
      if (v.criador !== remetente) return responder('👑 Apenas quem abriu a vaquinha pode sacar!');
      if (v.arrecadado <= 0) return responder('ℹ️ Ainda não há sangue arrecadado.');
      const total = v.arrecadado;
      VAQUINHAS.delete(from);
      u.sangue = (u.sangue || 0) + total;
      salvarDb(db);
      return responder('💰🎉 *VAQUINHA SACADA!* Você recebeu *+' + fmtNum(total) + ' 🩸*!');
    }
  }

  return false;
}

module.exports = { comandoTaroVaquinha };
