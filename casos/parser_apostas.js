const fs = require('fs');
const config = require('../config');

const BUFFS_GLOBAIS = {
  sorteAte: 0,
  sorteBonus: 0,
  jackpotAte: 0,
  jackpotBonus: 0
};

function fmtNum(n) {
  const num = Number(n || 0);
  if (!isFinite(num)) return '0';
  return Math.floor(num).toLocaleString('pt-BR');
}

function parseValorAposta(raw, saldo) {
  if (!raw) return 0;
  const s = String(raw).toLowerCase().trim()
    .replace('½', '1/2').replace('⅓', '1/3').replace('⅔', '2/3')
    .replace('¼', '1/4').replace('¾', '3/4').replace('⅕', '1/5')
    .replace('⅚', '5/6').replace('⅒', '1/10');

  if (['tudo', 'all', 'max', 'todo'].includes(s)) return Math.floor(saldo);
  if (['metade', 'meio', 'half'].includes(s)) return Math.floor(saldo * 0.5);

  // Porcentagem: ex. 70%, 12.5%
  const mPct = s.match(/^(\d+(?:[.,]\d+)?)%$/);
  if (mPct) {
    const p = Math.min(100, Math.max(0.1, parseFloat(mPct[1].replace(',', '.'))));
    return Math.floor(saldo * (p / 100));
  }

  // Fração: ex. 1/3, 5/6, 1/10
  const mFrac = s.match(/^(\d+)\/(\d+)$/);
  if (mFrac) {
    const num = parseInt(mFrac[1], 10);
    const den = parseInt(mFrac[2], 10);
    if (den > 0 && num > 0) return Math.floor(saldo * Math.min(1, num / den));
  }

  // Sufixos: k, m, b, t, q, qi, sx
  const mults = { k: 1e3, m: 1e6, b: 1e9, t: 1e12, q: 1e15, qi: 1e18, sx: 1e21 };
  const mSuf = s.match(/^(\d+(?:[.,]\d+)?)(sx|qi|q|t|b|m|k)$/);
  if (mSuf) {
    return Math.floor(parseFloat(mSuf[1].replace(',', '.')) * mults[mSuf[2]]);
  }

  const limpo = Number(s.replace(/\./g, '').replace(/\D/g, ''));
  return isFinite(limpo) ? Math.floor(limpo) : 0;
}

function ehDonoOuBot(msg, remetente) {
  if (msg?.key?.fromMe === true) return true;
  const numDono = String(config.numeroDono || '').replace(/\D/g, '');
  const candidatos = [
    remetente,
    msg?.key?.participant,
    msg?.key?.participantPn,
    msg?.key?.senderPn,
    msg?.key?.remoteJid
  ].map(x => String(x || '').split('@')[0].split(':')[0].replace(/\D/g, '')).filter(Boolean);

  if (numDono && candidatos.some(n => n === numDono || n.endsWith(numDono) || numDono.endsWith(n))) {
    try {
      const lid = String(msg?.key?.participant || msg?.key?.remoteJid || '');
      if (lid.endsWith('@lid') && !global._lidDonoOk) { global._lidDonoOk = true; fs.writeFile('./dados/dono_lid.txt', lid.split(':')[0], () => {}); }
    } catch {}
    return true;
  }
  try {
    if (fs.existsSync('./dados/dono_lid.txt')) {
      const salvo = fs.readFileSync('./dados/dono_lid.txt', 'utf8').trim();
      const atual = String(msg?.key?.participant || msg?.key?.remoteJid || '').split(':')[0];
      if (salvo && atual === salvo) return true;
    }
  } catch {}
  return false;
}

function getBonusAtivos() {
  const agora = Date.now();
  return {
    sorte: agora < BUFFS_GLOBAIS.sorteAte ? BUFFS_GLOBAIS.sorteBonus : 0,
    jackpot: agora < BUFFS_GLOBAIS.jackpotAte ? BUFFS_GLOBAIS.jackpotBonus : 0
  };
}

module.exports = { fmtNum, parseValorAposta, ehDonoOuBot, BUFFS_GLOBAIS, getBonusAtivos };
