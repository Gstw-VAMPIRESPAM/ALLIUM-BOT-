const fs = require('fs');
const config = require('../config');
const { fmtNum, parseValorAposta, ehDonoOuBot } = require('./parser_apostas');
const caminhoDb = './dados/usuarios.json';
const caminhoLeilao = './dados/leilao.json';

function lerDb() { return fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {}; }
function salvarDb(db) { fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2)); }

async function comandoInvestLeilao({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo;

  if (comando === 'investir' || comando === 'resgatar') {
    const db = lerDb();
    if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
    const user = db[remetente];

    if (comando === 'investir') {
      if (user.investimento?.valor > 0) {
        const hrs = Math.floor((Date.now() - user.investimento.inicio) / 3600000);
        const rend = Math.floor(user.investimento.valor * Math.min(2.5, hrs * 0.12));
        return responder('🏦 *INVESTIMENTO ATIVO*\n💰 *Aplicado:* *' + fmtNum(user.investimento.valor) + ' 🩸*\n⏳ *Tempo:* ' + hrs + 'h | 📈 *Lucro:* *+' + fmtNum(rend) + ' 🩸*\n👉 Use *' + p + 'resgatar* para sacar!');
      }
      const val = parseValorAposta(args[0], user.sangue || 0);
      if (!val || val < 100 || val > (user.sangue || 0)) return responder('🏦 Use: *' + p + 'investir [valor, % ou fração]* (rende +12% por hora!).');
      user.sangue -= val;
      user.investimento = { valor: val, inicio: Date.now() };
      salvarDb(db);
      return responder('🏦 *INVESTIMENTO APLICADO!*\n💰 *Valor:* *' + fmtNum(val) + ' 🩸*\n📈 Rende *+12% a cada 1 hora*! Use *' + p + 'resgatar* para sacar.');
    }

    if (!user.investimento?.valor) return responder('ℹ️ Nenhum investimento ativo.');
    const hrs = Math.floor((Date.now() - user.investimento.inicio) / 3600000);
    const lucro = Math.floor(user.investimento.valor * Math.min(2.5, hrs * 0.12));
    const total = user.investimento.valor + lucro;
    user.sangue = (user.sangue || 0) + total;
    delete user.investimento;
    salvarDb(db);
    return responder('💵 *RESGATADO!*\n📈 *Lucro (' + hrs + 'h):* *+' + fmtNum(lucro) + ' 🩸*\n💰 *Total:* *+' + fmtNum(total) + ' 🩸*\n🏦 *Saldo:* *' + fmtNum(user.sangue) + ' 🩸*');
  }

  if (comando === 'leilao' || comando === 'lance' || comando === 'fecharleilao') {
    let leilao = fs.existsSync(caminhoLeilao) ? JSON.parse(fs.readFileSync(caminhoLeilao)) : null;

    if (comando === 'leilao' && args[0]?.toLowerCase() === 'criar') {
      if (!ehDonoOuBot(msg, remetente)) return responder('🔱 Apenas o Dono pode abrir leilão!');
      const lanceMin = parseValorAposta(args[args.length - 1], 1e24) || 10000;
      const nomeTit = args.slice(1, -1).join(' ') || 'Relíquia Única do Eclipse 🌑👑';
      leilao = { titulo: nomeTit, maiorLance: lanceMin, vencedor: null, ativo: true };
      fs.writeFileSync(caminhoLeilao, JSON.stringify(leilao, null, 2));
      return responder('🔨 *LEILÃO ABERTO!*\n👑 *Título:* *' + nomeTit + '*\n💰 *Lance inicial:* *' + fmtNum(lanceMin) + ' 🩸*\n👉 Cubra com *' + p + 'lance [valor ou %]*!');
    }

    if (comando === 'fecharleilao') {
      if (!ehDonoOuBot(msg, remetente)) return responder('🔱 Apenas o Dono!');
      if (!leilao?.ativo) return responder('ℹ️ Nenhum leilão ativo.');
      leilao.ativo = false;
      fs.writeFileSync(caminhoLeilao, JSON.stringify(leilao, null, 2));
      if (!leilao.vencedor) return responder('🔨 Leilão encerrado sem lances.');
      const db = lerDb();
      if (db[leilao.vencedor]) {
        if (!Array.isArray(db[leilao.vencedor].titulosObtidos)) db[leilao.vencedor].titulosObtidos = [];
        db[leilao.vencedor].titulosObtidos.push(leilao.titulo);
        db[leilao.vencedor].titulo = leilao.titulo;
        salvarDb(db);
      }
      return sock.sendMessage(from, { text: '🏆 *LEILÃO ENCERRADO!*\n👑 *Título:* *' + leilao.titulo + '*\n🎉 *Ganhador:* @' + leilao.vencedor.split('@')[0], mentions: [leilao.vencedor] }, { quoted: msg });
    }

    if (comando === 'leilao') {
      if (!leilao?.ativo) return responder('🔨 Nenhum leilão ativo agora!');
      return sock.sendMessage(from, {
        text: '🔨 *LEILÃO ATIVO*\n👑 *Título:* *' + leilao.titulo + '*\n💰 *Lance atual:* *' + fmtNum(leilao.maiorLance) + ' 🩸*\n👉 Cubra com *' + p + 'lance [valor]*!',
        mentions: leilao.vencedor ? [leilao.vencedor] : []
      }, { quoted: msg });
    }

    if (comando === 'lance') {
      if (!leilao?.ativo) return responder('ℹ️ Nenhum leilão aberto.');
      const db = lerDb();
      const user = db[remetente];
      if (!user) return responder('❌ Crie seu perfil primeiro!');
      const valor = parseValorAposta(args[0], user.sangue || 0);
      if (valor <= leilao.maiorLance) return responder('⚠️ Lance deve ser maior que *' + fmtNum(leilao.maiorLance) + ' 🩸*!');
      if ((user.sangue || 0) < valor) return responder('🩸 Saldo insuficiente!');
      if (leilao.vencedor && db[leilao.vencedor]) db[leilao.vencedor].sangue = (db[leilao.vencedor].sangue || 0) + leilao.maiorLance;
      user.sangue -= valor;
      leilao.maiorLance = valor;
      leilao.vencedor = remetente;
      salvarDb(db);
      fs.writeFileSync(caminhoLeilao, JSON.stringify(leilao, null, 2));
      return sock.sendMessage(from, { text: '🔨 *NOVO LANCE!* @' + remetente.split('@')[0] + ' cobriu com *' + fmtNum(valor) + ' 🩸*!', mentions: [remetente] }, { quoted: msg });
    }
  }
  return false;
}

module.exports = { comandoInvestLeilao };
