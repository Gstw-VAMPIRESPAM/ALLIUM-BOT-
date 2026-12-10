const { execFileSync } = require('child_process');

async function comandoExtrasUtil2({ comando, responder, reagir, msg }) {
  const cmds = ['wiki', 'wikipedia', 'senha', 'gerarsenha', 'calc', 'calcular'];
  if (!cmds.includes(comando)) return false;

  const rawMsg = msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '';
  const arg = (rawMsg ? rawMsg.replace(/^\S+\s*/, '') : '').trim();

  if (comando === 'senha' || comando === 'gerarsenha') {
    const tam = Math.min(32, Math.max(6, parseInt(arg, 10) || 14));
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*';
    let s = '';
    for (let i = 0; i < tam; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return responder('🔐 *SENHA SEGURA GERADA (' + tam + ' caracteres):*\n\n`' + s + '`');
  }

  if (comando === 'calc' || comando === 'calcular') {
    if (!arg) return responder('🧮 Digite a conta! Ex: *' + '*calc (150 * 3) + 25%*');
    try {
      const expr = arg.replace(/,/g, '.').replace(/(\d+(?:\.\d+)?)%/g, '($1/100)').replace(/[^0-9+\-*/().\s]/g, '');
      const res = Function('"use strict"; return (' + expr + ')')();
      if (typeof res === 'number' && isFinite(res)) {
        return responder('🧮 *CALCULADORA:*\n\n📝 `' + arg + '`\n✅ *Resultado:* *' + Number(res.toFixed(4)) + '*');
      }
    } catch {}
    return responder('❌ Expressão matemática inválida.');
  }

  if (comando === 'wiki' || comando === 'wikipedia') {
    if (!arg) return responder('📚 Digite o que deseja pesquisar na Wikipédia! Ex: *' + '*wiki Manaus*');
    await reagir('📚');
    try {
      const proto = 'https:/' + '/';
      const u = proto + 'pt.wikipedia' + '.org/api/rest_v1/page/summary/' + encodeURIComponent(arg);
      const out = execFileSync('curl', ['-4', '-s', '-L', '-k', '--max-time', '10', '-A', 'AlliumBot/1.0', u], { encoding: 'utf8' });
      const j = JSON.parse(out || '{}');
      if (j && j.extract) {
        return responder('📚 *WIKIPÉDIA — ' + (j.title || arg).toUpperCase() + '*\n\n' + j.extract);
      }
    } catch {}
    return responder('❌ Não encontrei artigo na Wikipédia para *"' + arg + '"*.');
  }

  return false;
}

module.exports = { comandoExtrasUtil2 };
