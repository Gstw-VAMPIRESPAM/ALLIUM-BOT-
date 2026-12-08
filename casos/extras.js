const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const { exec } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const config = require('../config');
const { checarConquistas } = require('./economia');

async function comandosExtras(sock, msg, comando, args, texto, from, remetente, isDono, isSubdono, responder, reagir) {

  if (comando === 'cotacao' || comando === 'dolar' || comando === 'moeda' || comando === 'moedas') {
    await reagir('💱');
    try {
      const [fxRes, btcRes] = await Promise.all([
        fetch('https://er-api.com').then(r => r.json()),
        fetch('https://coingecko.com').then(r => r.json()).catch(() => ({}))
      ]);
      const brl = fxRes?.rates?.BRL;
      const eur = fxRes?.rates?.EUR;
      const gbp = fxRes?.rates?.GBP;
      if (brl) {
        const dolarStr = brl.toFixed(2).replace('.', ',');
        const euroStr = eur ? (brl / eur).toFixed(2).replace('.', ',') : 'N/A';
        const libraStr = gbp ? (brl / gbp).toFixed(2).replace('.', ',') : 'N/A';
        const btcStr = btcRes?.bitcoin?.brl ? 'R$ ' + btcRes.bitcoin.brl.toLocaleString('pt-BR') : 'Indisponível';
        return responder(
          '💱 *COTAÇÃO ATUAL (EM REAL - BRL)*\n\n' +
          '🇺🇸 *Dólar (USD):* R$ ' + dolarStr + '\n' +
          '🇪🇺 *Euro (EUR):* R$ ' + euroStr + '\n' +
          '🇬🇧 *Libra (GBP):* R$ ' + libraStr + '\n' +
          '₿ *Bitcoin (BTC):* ' + btcStr
        );
      }
    } catch {}
    return responder('❌ Não consegui consultar a cotação agora. Tente em instantes.');
  }

  if (comando === 'feriados' || comando === 'feriado') {
    const ano = (consulta || '').replace(/\D/g, '') || String(new Date().getFullYear());
    try {
      const r = await fetch('https://brasilapi.com.br' + ano);
      if (r.ok) {
        const lista = await r.json();
        const linhas = lista.map(h => {
          const [y, m, d] = h.date.split('-');
          return '📅 *' + d + '/' + m + '/' + y + '* — ' + h.name;
        }).join('\n');
        return responder('🇧🇷 *FERIADOS NACIONAIS (' + ano + ')*\n\n' + linhas);
      }
    } catch {}
    return responder(
      '🇧🇷 *FERIADOS NACIONAIS (2026)*\n\n' +
      '📅 *01/01/2026* — Confraternização Universal\n' +
      '📅 *17/02/2026* — Carnaval\n' +
      '📅 *03/04/2026* — Sexta-feira Santa\n' +
      '📅 *21/04/2026* — Tiradentes\n' +
      '📅 *01/05/2026* — Dia do Trabalho\n' +
      '📅 *04/06/2026* — Corpus Christi\n' +
      '📅 *07/09/2026* — Independência do Brasil\n' +
      '📅 *12/10/2026* — Nossa Senhora Aparecida\n' +
      '📅 *02/11/2026* — Finados\n' +
      '📅 *15/11/2026* — Proclamação da República\n' +
      '📅 *20/11/2026* — Consciência Negra\n' +
      '📅 *25/12/2026* — Natal'
    );
  }

  const p = config.prefixo;

  if (comando === 'calc') {
    const expr = texto.replace(/x/gi, '*').replace(/[^0-9+\-*/().% ]/g, '');
    if (!expr.trim()) return responder('🧮 Use: *' + p + 'calc 250 * 4*');
    try { return responder('🧮 *Resultado:* *' + Function('return (' + expr + ')')() + '*'); } catch { return responder('❌ Conta inválida.'); }
  }

  if (comando === 'lembrete') {
    const mins = parseInt(args[0]);
    const aviso = args.slice(1).join(' ');
    if (!mins || mins < 1 || mins > 1440 || !aviso) return responder('⏰ Use: *' + p + 'lembrete 10 beber água*');
    setTimeout(() => sock.sendMessage(from, { text: '⏰ *LEMBRETE:* @' + remetente.split('@')[0] + ' — ' + aviso, mentions: [remetente] }).catch(() => {}), mins * 60000);
    return responder('⏰ Marcado para *' + mins + ' min*!');
  }

  if (comando === 'enquete') {
    const partes = texto.split('|').map(s => s.trim()).filter(Boolean);
    if (partes.length < 3 || partes.length > 12) return responder('📊 Use: *' + p + 'enquete Título | Opção 1 | Opção 2*');
    await sock.sendMessage(from, { poll: { name: '📊 ' + partes[0], values: partes.slice(1), selectableCount: 1 } }, { quoted: msg });
    return true;
  }

  if (comando === 'sorteio') {
    if (!from.endsWith('@g.us')) return responder('🎉 Apenas em grupos!');
    const meta = await sock.groupMetadata(from);
    const remNum = remetente.split(':')[0].split('@')[0];
    const ehAdm = meta.participants.some(x => (x.admin === 'admin' || x.admin === 'superadmin') && x.id.includes(remNum));
    if (!ehAdm && !isDono && !isSubdono) return responder('🚫 Apenas ADMs ou o Criador!');
    const botNum = (sock.user?.id || '').split(':')[0].split('@')[0];
    const lista = meta.participants.map(x => x.id).filter(id => !id.includes(botNum));
    const win = lista[crypto.randomInt(0, lista.length)];
    await sock.sendMessage(from, { text: '🎉 *SORTEIO:* ' + (texto || 'Prêmio') + '\n🏆 *Ganhador(a):* @' + win.split('@')[0], mentions: [win] }, { quoted: msg });
    return true;
  }

  if (['topnivel', 'ranknivel'].includes(comando)) {
    const db = fs.existsSync('./dados/usuarios.json') ? JSON.parse(fs.readFileSync('./dados/usuarios.json')) : {};
    const ranking = Object.values(db).filter(u => u.nome && u.nome !== 'Alvo').sort((a, b) => (b.nivel || 1) - (a.nivel || 1)).slice(0, 10);
    if (!ranking.length) return responder('📊 Nenhum perfil registrado.');
    return responder('⭐ *RANKING GLOBAL DE NÍVEIS*\n\n' + ranking.map((u, i) => (i + 1) + 'º *' + u.nome + '* — Nv. *' + (u.nivel || 1) + '*').join('\n'));
  }

  if (['topricos', 'toprico'].includes(comando)) {
    if (!from.endsWith('@g.us')) return responder('📊 Apenas em grupos!');
    const meta = await sock.groupMetadata(from);
    const ids = new Set(meta.participants.map(x => x.id.split(':')[0].split('@')[0]));
    const db = fs.existsSync('./dados/usuarios.json') ? JSON.parse(fs.readFileSync('./dados/usuarios.json')) : {};
    const ranking = Object.entries(db).filter(([id, u]) => u.nome && u.nome !== 'Alvo' && ids.has(id.split(':')[0].split('@')[0])).sort((a, b) => (b[1].sangue || 0) - (a[1].sangue || 0)).slice(0, 10);
    if (!ranking.length) return responder('📊 Nenhum membro deste grupo registrado.');
    return responder('💰 *TOP RICOS DO GRUPO*\n\n' + ranking.map(([, u], i) => (i + 1) + 'º *' + u.nome + '* — *' + (u.sangue || 0) + ' 🩸*').join('\n'));
  }
  if (['roletarussa', 'rr', 'tudoonada', 'blackjack', '21', 'bau'].includes(comando)) {
    const db = JSON.parse(fs.readFileSync('./dados/usuarios.json'));
    const u = db[remetente];
    if (!u) return responder('🩸 Use *' + p + 'perfil* primeiro!');

    if (['roletarussa', 'rr', 'tudoonada'].includes(comando)) {
      const arg0 = (args[0] || '').toLowerCase();
      const ehTudo = comando === 'tudoonada' || arg0 === 'tudo' || arg0 === 'all';

      if (!ehTudo && !arg0) {
        return responder(
          '🔫 *ROLETA RUSSA VAMPÍRICA*\n' +
          'Tambor de 6 câmaras com 1 bala de prata (5/6 de sobreviver):\n\n' +
          '• *' + p + 'rr [valor]* — Aposta um valor e ganha *+45%*\n' +
          '• *' + p + 'tudoonada* (ou *' + p + 'rr tudo*) — Arrisca *TODO o seu saldo* por *+60%* (ou perde tudo!)'
        );
      }

      if (ehTudo) {
        if ((u.sangue || 0) < 100) return responder('🔫 O *Tudo ou Nada* exige no mínimo *100 🩸* na carteira!');
        const antes = u.sangue;
        const vivo = crypto.randomInt(1, 7) !== 1;
        if (vivo) {
          const ganho = Math.floor(antes * 0.60);
          u.sangue += ganho;
          u.rrSobrevividas = (u.rrSobrevividas || 0) + 1;
          const conq = checarConquistas(u);
          fs.writeFileSync('./dados/usuarios.json', JSON.stringify(db, null, 2));
          return responder('🔫 *CLICK... CÂMARA VAZIA!* 😅\n🔥 Arriscou tudo (*' + antes.toLocaleString('pt-BR') + ' 🩸*) e ganhou *+' + ganho.toLocaleString('pt-BR') + ' 🩸* (+60%)!\n💰 Saldo: *' + u.sangue.toLocaleString('pt-BR') + ' 🩸*' + conq);
        } else {
          u.sangue = 0;
          u.vezesZerado = (u.vezesZerado || 0) + 1;
          const conq = checarConquistas(u);
          fs.writeFileSync('./dados/usuarios.json', JSON.stringify(db, null, 2));
          return responder('💥 *BANG! BALA DE PRATA!* 💀\n🪦 Você perdeu todos os *' + antes.toLocaleString('pt-BR') + ' 🩸*!\n💰 Saldo: *0 🩸*' + conq);
        }
      }

      const valor = parseInt(arg0);
      if (!valor || valor < 20 || u.sangue < valor) return responder('🩸 Valor inválido ou saldo insuficiente (*' + u.sangue + ' 🩸*). Mínimo: 20 🩸.');
      const vivo = crypto.randomInt(1, 7) !== 1;
      const lucro = vivo ? Math.floor(valor * 0.45) : -valor;
      u.sangue += lucro;
      if (u.sangue === 0) u.vezesZerado = (u.vezesZerado || 0) + 1;
      const conq = checarConquistas(u);
      fs.writeFileSync('./dados/usuarios.json', JSON.stringify(db, null, 2));
      return responder((vivo ? '🔫 *CLICK! Câmara vazia!* +' + lucro + ' 🩸 (+45%)' : '💥 *BANG! Bala de prata!* -' + valor + ' 🩸') + '\n💰 Saldo: *' + u.sangue.toLocaleString('pt-BR') + ' 🩸*' + conq);
    }

    if (comando === 'blackjack' || comando === '21') {
      const valor = parseInt(args[0]);
      if (!valor || valor < 20) return responder('🃏 *BLACKJACK (21)*\nChegue mais perto de 21 que o Crupiê! Vitória paga *2x* (21 cravado paga *2.5x*).\n👉 Use: *' + p + 'blackjack 100*');
      if (u.sangue < valor) return responder('🩸 Sangue insuficiente (*' + u.sangue + ' 🩸*).');
      const vc = crypto.randomInt(15, 23), pc = crypto.randomInt(16, 23);
      let lucro = -valor, titulo = '🦇 *PERDEU (' + vc + ' x ' + pc + ')!*';
      if (vc <= 21 && (pc > 21 || vc > pc)) { lucro = vc === 21 ? Math.floor(valor * 1.5) : valor; titulo = '🃏 *VENCEU (' + vc + ' x ' + pc + ')!*'; }
      else if (vc === pc && vc <= 21) { lucro = 0; titulo = '⚖️ *EMPATE (' + vc + ' x ' + pc + ')!*'; }
      u.sangue += lucro;
      const conq = checarConquistas(u);
      fs.writeFileSync('./dados/usuarios.json', JSON.stringify(db, null, 2));
      return responder(titulo + '\n💰 Saldo: *' + u.sangue.toLocaleString('pt-BR') + ' 🩸*' + conq);
    }

    const esc = parseInt(args[0]);
    const valor = parseInt(args[1]);
    if (![1, 2, 3].includes(esc) || !valor || valor < 20) {
      return responder('🧰 *BAÚS DA CRIPTA*\nEscolha o baú *1, 2 ou 3*! Um deles esconde *3x* a sua aposta!\n👉 Use: *' + p + 'bau 2 100* (Baú 2 apostando 100 🩸)');
    }
    if (u.sangue < valor) return responder('🩸 Sangue insuficiente (*' + u.sangue + ' 🩸*).');
    const win = crypto.randomInt(1, 4);
    const lucro = esc === win ? valor * 2 : -valor;
    u.sangue += lucro;
    const conq = checarConquistas(u);
    fs.writeFileSync('./dados/usuarios.json', JSON.stringify(db, null, 2));
    return responder((esc === win ? '🧰 *BAÚ #' + esc + ' PREMIADO (3x)!* +' + lucro + ' 🩸' : '💀 *BAÚ #' + esc + ' ARMADILHA!* (Era o #' + win + ') -' + valor + ' 🩸') + '\n💰 Saldo: *' + u.sangue.toLocaleString('pt-BR') + ' 🩸*' + conq);
  }

  if (comando === 'assaltar' || comando === 'saquear') {
    const db = JSON.parse(fs.readFileSync('./dados/usuarios.json'));
    const u = db[remetente];
    const ctx = msg.message?.extendedTextMessage?.contextInfo;
    const alvo = ctx?.mentionedJid?.[0] || ctx?.participant;
    if (!u || !alvo || alvo === remetente || !db[alvo]) return responder('🥷 Marque um jogador válido!');
    if (u.sangue < 150) return responder('🩸 Precisa de *150 🩸*!');
    const vit = db[alvo];
    if ((vit.escudo || 0) > 0) { vit.escudo -= 1; fs.writeFileSync('./dados/usuarios.json', JSON.stringify(db, null, 2)); return responder('🧄 *BLOQUEADO pelo Amuleto de Alho!*'); }
    if (crypto.randomInt(1, 101) <= 28 && (vit.sangue || 0) >= 100) {
      const pct = crypto.randomInt(1, 11);
      const levado = Math.max(10, Math.floor(vit.sangue * (pct / 100)));
      vit.sangue -= levado; u.sangue += levado; u.roubosFeitos = (u.roubosFeitos || 0) + 1;
      fs.writeFileSync('./dados/usuarios.json', JSON.stringify(db, null, 2));
      return responder('💀 *ASSALTO DE ELITE!* Levou *' + pct + '%* (*' + levado + ' 🩸*)!');
    }
    u.sangue -= 150; fs.writeFileSync('./dados/usuarios.json', JSON.stringify(db, null, 2));
    return responder('🚨 *ASSALTO FALHOU!* Perdeu *-150 🩸*!');
  }

  if (comando === 'aviator' || comando === 'morcego') {
    const db = JSON.parse(fs.readFileSync('./dados/usuarios.json'));
    const u = db[remetente];
    const valor = parseInt(args[0]);
    const mult = parseFloat((args[1] || '').replace(',', '.'));
    if (!u || !valor || valor < 20 || !mult || mult < 1.2 || mult > 15) return responder('🦇 *AVIATOR NOTURNO*\nEscolha quanto apostar e em qual multiplicador (*1.2x a 15x*) quer pular antes do morcego cair!\n\n👉 Ex: *' + p + 'aviator 100 2.5* (aposta 100 🩸 e pula em 2.5x)');
    if (u.sangue < valor) return responder('🩸 Sangue insuficiente (*' + u.sangue + ' 🩸*).');
    const r = crypto.randomInt(1, 101);
    const voou = Math.min(15.0, r <= 12 ? 1.0 : Number((1 + (100 / r) * 0.85).toFixed(2)));
    const lucro = voou >= mult ? Math.floor(valor * mult) - valor : -valor;
    u.sangue += lucro; fs.writeFileSync('./dados/usuarios.json', JSON.stringify(db, null, 2));
    return responder((lucro > 0 ? '🦇 *VOOU ATÉ ' + voou + 'x!* +' + lucro + ' 🩸' : '💥 *CAIU EM ' + voou + 'x!* -' + valor + ' 🩸') + '\n💰 Saldo: *' + u.sangue + ' 🩸*');
  }

  if (['ritual', 'escudo', 'proteger'].includes(comando)) {
    const db = JSON.parse(fs.readFileSync('./dados/usuarios.json'));
    const u = db[remetente];
    if (!u) return responder('🩸 Use *' + p + 'perfil* primeiro!');
    if (comando === 'ritual') {
      const qtd = parseInt(args[0]);
      if (!qtd || qtd < 50 || u.sangue < qtd) return responder('🕯️ Use: *' + p + 'ritual 200*');
      u.sangue -= qtd; u.xp = (u.xp || 0) + (qtd * 2);
      while (u.xp >= (u.nivel || 1) * 100) { u.xp -= (u.nivel || 1) * 100; u.nivel = (u.nivel || 1) + 1; }
      fs.writeFileSync('./dados/usuarios.json', JSON.stringify(db, null, 2));
      return responder('🕯️ *+' + (qtd * 2) + ' XP!* Nível atual: *' + u.nivel + '*');
    }
    if (comando === 'curar') {
      if (!u.seladoAte || Date.now() >= u.seladoAte) return responder('✨ Você não está selado!');
      if (u.sangue < 500) return responder('🩸 Precisa de *500 🩸*!');
      u.sangue -= 500; u.seladoAte = 0; fs.writeFileSync('./dados/usuarios.json', JSON.stringify(db, null, 2));
      return responder('🔥 *SELO QUEBRADO!*');
    }
    if (u.sangue < 150) return responder('🛡️ Precisa de *150 🩸*!');
    u.sangue -= 150; u.escudo = (u.escudo || 0) + 1; fs.writeFileSync('./dados/usuarios.json', JSON.stringify(db, null, 2));
    return responder('🛡️ *Amuleto de Alho equipado!* (Total: ' + u.escudo + ')');
  }
  if (comando === 'cortar' || comando === 'recortar') {
    const citada = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const aud = citada?.audioMessage || msg.message?.audioMessage;
    const vid = citada?.videoMessage || msg.message?.videoMessage;
    if (!aud && !vid) return responder('✂️ Responda um áudio/vídeo: *' + p + 'cortar 2:36 | 2:56*');
    const toSec = (t) => {
      if (!t) return null;
      if (/^\d+(\.\d+)?$/.test(t)) return parseFloat(t);
      const n = t.split(':').map(Number);
      return n.some(isNaN) ? null : (n.length === 2 ? n[0] * 60 + n[1] : n[0] * 3600 + n[1] * 60 + n[2]);
    };
    const [ini, fim] = texto.split('|').map(s => toSec(s.trim()));
    if (ini === null || fim === null || fim <= ini) return responder('✂️ Use: *' + p + 'cortar 2:36 | 2:56*');
    const id = Date.now(), isVid = Boolean(vid);
    const inF = './dados/in_' + id + (isVid ? '.mp4' : '.ogg'), outF = './dados/out_' + id + (isVid ? '.mp4' : '.ogg');
    const buf = await downloadMediaMessage(citada ? { message: citada } : msg, 'buffer', {});
    fs.writeFileSync(inF, buf);
    const cmd = isVid ? 'ffmpeg -y -ss ' + ini + ' -i ' + inF + ' -t ' + (fim - ini) + ' -c:v libx264 -preset ultrafast -crf 28 -c:a aac ' + outF : 'ffmpeg -y -ss ' + ini + ' -i ' + inF + ' -t ' + (fim - ini) + ' -vn -c:a libopus -b:a 64k ' + outF;
    exec(cmd, async (err) => {
      if (fs.existsSync(inF)) fs.unlinkSync(inF);
      if (err || !fs.existsSync(outF)) return responder('❌ Erro ao recortar.');
      if (isVid) await sock.sendMessage(from, { video: fs.readFileSync(outF) }, { quoted: msg });
      else await sock.sendMessage(from, { audio: fs.readFileSync(outF), mimetype: 'audio/ogg; codecs=opus', ptt: false }, { quoted: msg });
      fs.unlinkSync(outF);
    });
    return true;
  }

  if (comando === 'qr') {
    if (!texto) return responder('📱 Use: *' + p + 'qr texto*');
    await sock.sendMessage(from, { image: { url: 'https://qrserver.com' + encodeURIComponent(texto) } }, { quoted: msg });
    return true;
  }
  if (comando === 'inverter') return texto ? responder('🔄 ' + texto.split('').reverse().join('')) : responder('Use: *' + p + 'inverter texto*');
  if (comando === 'cep') {
    const cep = (args[0] || '').replace(/[^0-9]/g, '');
    if (cep.length !== 8) return responder('📍 Use: *' + p + 'cep 69005010*');
    const d = await (await fetch('https://viacep.com.br' + cep + '/json/')).json();
    return d.erro ? responder('❌ CEP inválido!') : responder('📍 *' + d.cep + '*: ' + d.localidade + '-' + d.uf + ', ' + (d.bairro || '') + ', ' + (d.logradouro || ''));
  }
  if (comando === 'ddd') {
    const ddd = (args[0] || '').replace(/[^0-9]/g, '');
    if (ddd.length !== 2) return responder('📞 Use: *' + p + 'ddd 92*');
    const res = await fetch('https://brasilapi.com.br' + ddd);
    if (!res.ok) return responder('❌ DDD inválido!');
    const d = await res.json();
    return responder('📞 *DDD ' + ddd + ' (' + d.state + '):* ' + d.cities.slice(0, 10).join(', '));
  }
  if (comando === 'traduzir') {
    const lang = (args[0] || 'pt').toLowerCase();
    const frase = args.slice(1).join(' ');
    if (!frase) return responder('🌐 Use: *' + p + 'traduzir en Olá mundo*');
    const data = await (await fetch('https://googleapis.com' + lang + '&dt=t&q=' + encodeURIComponent(frase))).json();
    return responder('🌐 *' + lang.toUpperCase() + ':* ' + data[0].map(x => x[0]).join(''));
  }
  if (comando === 'clima') {
    const c = texto || 'Manaus';
    const B = String.fromCharCode(47);
    const d = await (await fetch('https:' + B + B + 'wttr.in' + B + encodeURIComponent(c) + '?format=j1')).json();
    return responder('🌤️ *' + c.toUpperCase() + ':* ' + d.current_condition[0].temp_C + '°C | Umidade ' + d.current_condition[0].humidity + '%');
  }
  if (comando === 'cotacao') {
    const qtd = parseFloat(args[0]) || 1, cod = (args[1] || 'USD').toUpperCase();
    const d = await (await fetch('https://awesomeapi.com.br' + cod + '-BRL')).json();
    return d[cod + 'BRL'] ? responder('💱 *' + qtd + ' ' + cod + '* = *R$ ' + (qtd * parseFloat(d[cod + 'BRL'].bid)).toFixed(2) + '*') : responder('❌ Use USD, EUR ou BTC.');
  }
  if (comando === 'ppt') {
    const esc = (args[0] || '').toLowerCase(), ops = ['pedra', 'papel', 'tesoura'];
    if (!ops.includes(esc)) return responder('✊ Use: *' + p + 'ppt pedra/papel/tesoura*');
    const bot = ops[crypto.randomInt(0, 3)];
    return responder('✊ Você: *' + esc + '* | Bot: *' + bot + '*');
  }
  if (comando === 'cantada') return responder('💘 _Você não é alho, mas faz meu coração bater forte mesmo sendo vampiro._');
  if (comando === 'piada') return responder('😂 _O que o vampiro falou depois de tomar café? Nada, ficou acordado até de dia._');


  if (comando === 'mat' || comando === 'resolver') {
    if (!texto) return responder('📐 Use: *' + p + 'mat (25 * 4) + 150* ou *' + p + 'raiz 144* ou *' + p + 'pct 15 800*');
    const expr = texto.replace(/x/gi, '*').replace(/\^/g, '**').replace(/[^0-9+\-*/().% ]/g, '');
    try { return responder('📐 *Matemática:* ' + expr + ' = *' + Function('return (' + expr + ')')() + '*'); } catch { return responder('❌ Expressão inválida!'); }
  }
  if (comando === 'raiz') {
    const n = parseFloat(args[0]);
    if (isNaN(n) || n < 0) return responder('📐 Use: *' + p + 'raiz 144*');
    return responder('📐 *√' + n + '* = *' + Math.sqrt(n) + '*');
  }
  if (comando === 'pct' || comando === 'porcentagem') {
    const pct = parseFloat(args[0]), tot = parseFloat(args[1]);
    if (isNaN(pct) || isNaN(tot)) return responder('📐 Use: *' + p + 'pct 15 800* (15% de 800)');
    return responder('📐 *' + pct + '% de ' + tot + '* = *' + ((pct / 100) * tot) + '*');
  }

  return false;
}

module.exports = { comandosExtras };
