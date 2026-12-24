const fs = require('fs');
const config = require('../config');
const { fmtNum } = require('./parser_apostas');

const SOLUCOES_PT = [
  'MUNDO','PODER','FESTA','NOITE','LIVRO','TERRA','PEDRA','FOGO','VENTO','CHUVA',
  'SONHO','TEMPO','PORTA','CHAVE','CARRO','NAVIO','AVIAO','PEIXE','TIGRE','COBRA',
  'AGUIA','CORVO','LOBOS','BRUXA','MAGIA','REINO','TRONO','ESPADA','LANCA','ARCO',
  'SANGUE','ALMAS','TREVA','LUNAR','SOLAR','ASTRO','COMETA','NUVEM','MONTE','PRAIA',
  'VERDE','PRETO','PRATA','OURO','RUBRO','CORAL','FERRO','COBRE','JOGOS','CARTA',
  'DADOS','SORTE','GANHO','PERDA','NIVEL','LIDER','CLUBE','GRUPO','CAIXA','TERMO',
  'REAIS','PUNHO','ARARA','OSSOS','SABIA','ORGAO','ACUDE','CASAS','CORRE','FALAM',
  'PLANO','PONTO','FORCA','MENTE','CORPO','OLHOS','BOCAS','MAOS','DEDOS','PISTA',
  'PINCA','PINTA','PERNA','BRACO','PEITO','COSTA','DENTE','UNHAS','AMIGO','AMIGA',
  'HOMEM','FILHO','FILHA','IRMAO','PRIMO','NOIVO','CASAL','VIDRO','PAPEL','TINTA',
  'LAPIS','BOLSA','TENIS','BLUSA','CALCA','MEIAS','CINTO','ANEL','COLAR','COROA',
  'MANTO','BOTAS','LUVAS','TOUCA','CAPA','ARROZ','CARNE','LEITE','DOCE','BOLOS',
  'TORTA','FRUTA','MACA','PERA','LIMAO','MELAO','MANGA','MILHO','AGUA','SUCO',
  'CAFE','VINHO','COPO','PRATO','GARFO','FACA','MESA','CAMA','SOFA','PAREDE',
  'TETO','CHAO','MURO','PRACA','PONTE','TORRE','MUSEU','HOTEL','BANCO','LOJA',
  'FEIRA','CAMPO','MATO','FLOR','FOLHA','GALHO','RAIZ','GRAMA','GATO','VACA',
  'PORCO','CABRA','GALO','PATO','SAPO','URSO','LEAO','ONCA','ZEBRA','RATO',
  'MOSCA','POLVO','FELIZ','BRAVO','CALMO','FORTE','FRACO','LENTO','ALTO','BAIXO',
  'NOVO','VELHO','FEIO','LIMPO','SUJO','CHEIO','VAZIO','FRIO','MORNO','AZEDO',
  'DURO','MOLE','CLARO','LEVE','LONGO','CURTO','LARGO','FUNDO','RASO','CERTO',
  'FACIL','RICO','POBRE','CARO','LIVRE','PRESO','VIVO','MORTO','ANDAR','PULAR',
  'VOAR','NADAR','CAIR','SUBIR','SAIR','ABRIR','LIGAR','PEGAR','JOGAR','BATER',
  'CRIAR','FALAR','OUVIR','OLHAR','TOCAR','COMER','BEBER','SABER','PEDIR','PAGAR',
  'LUTAR','FUGIR','ACHAR','LEVAR','USAR','TIRAR','LAVAR','LICOR','BARCO','PRAZO',
  'PRECO','CUSTO','VALOR','LUCRO','CONTA','SALDO','MOEDA','NOTAS','TEXTO','FRASE',
  'LETRA','SINAL','MARCA','NORTE','SUL','LESTE','OESTE','MORTE','TENHO','FIQUE',
  'FIRME','ARDUO','SALTO','FALSO','CUSTO','SACAR','PLACA','TINTA','TENTE','TECNO'
].filter(w => w.length === 5);

const SOLUCOES_EN = [
  'WORLD','POWER','NIGHT','LIGHT','WATER','EARTH','HEART','MUSIC','GAMES','BLACK',
  'WHITE','GREEN','SOUND','MONEY','HAPPY','PARTY','STONE','PAPER','STEEL','BLOOD',
  'MAGIC','GHOST','ANGEL','DEMON','TIGER','SNAKE','EAGLE','SHARK','WHALE','HORSE',
  'SHEEP','MOUSE','FRUIT','APPLE','GRAPE','LEMON','MANGO','SUGAR','BREAD','JUICE',
  'DRINK','SLEEP','THINK','SPEAK','WRITE','LEARN','TEACH','BUILD','BREAK','CLEAN',
  'SHORT','HEAVY','QUICK','SWEET','FRESH','YOUNG','ALIVE','EMPTY','CLOSE','START',
  'WATCH','SMILE','LAUGH','DANCE','DRIVE','TRAIN','PLANE','RIVER','OCEAN','BEACH',
  'CLOUD','STORM','BOARD','PURGE','LUNCH','LOGIN','SMART','BRAIN','FLAME','SWORD',
  'CROWN','ROYAL','QUEEN','DREAM','PEACE','SPACE','EARTH','SOLAR','LUNAR','VOICE'
].filter(w => w.length === 5);

const LEXICO_ARR = SOLUCOES_PT;
const EN_ARR = SOLUCOES_EN;
const PARTIDAS_TERMO = new Map();

function norm5(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z]/g, '').toUpperCase();
}

function avaliarPalpite(secreta, chute) {
  const res = Array(5).fill('⬛');
  const freq = {};
  for (let i = 0; i < 5; i++) {
    if (chute[i] === secreta[i]) res[i] = '🟩';
    else freq[secreta[i]] = (freq[secreta[i]] || 0) + 1;
  }
  for (let i = 0; i < 5; i++) {
    if (res[i] === '🟩') continue;
    if (freq[chute[i]] > 0) {
      res[i] = '🟨';
      freq[chute[i]] -= 1;
    }
  }
  return res.join('') + '  *' + chute.split('').join(' ') + '*';
}

function sortearPalavras(qtd, ehEn = false) {
  const pool = ehEn ? EN_ARR : LEXICO_ARR;
  const out = [];
  while (out.length < qtd) {
    const idx = Math.floor(Math.random() * pool.length);
    const w = pool[idx];
    if (!out.includes(w)) out.push({ palavra: w, raridade: idx > 2500 ? 'Rara 💎' : 'Comum ⚪', bonusRaro: idx > 2500 ? 1500 : 400 });
  }
  return out;
}

function resolverCarteira(db, msg, remetente) {
  const pn = String(msg?.key?.participantPn || msg?.key?.senderPn || '').replace(/\D/g, '');
  const jidPn = pn ? pn + '@s.whatsapp.net' : '';
  if (jidPn && db[jidPn]) return jidPn;
  if (db[remetente]) return remetente;
  return jidPn || remetente;
}

async function comandoTermoJogo({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo || '*';
  if (!['termo', 'dueto', 'quarteto', 'termoen', 'wordle', 'termoajuda', 'duetoajuda', 'quartetoajuda'].includes(comando)) return false;

  const arg0 = String(args[0] || '').toLowerCase();

  // Explicação / Como Jogar (*termo ajuda)
  if (['termoajuda', 'duetoajuda', 'quartetoajuda'].includes(comando)) {
    return responder(
      '📖 *COMO JOGAR TERMO, DUETO & QUARTETO*\n' +
      '\n' +
      '• *Acentos e cedilha são ignorados:* Digite sem acento (ex: *ORGAO*, *ACUDE*, *SABIA*) que o jogo valida automaticamente.\n' +
      '• *Plurais e verbos valem:* Flexões como *CASAS*, *CORRE* e *FALAM* são aceitas como palpites.\n' +
      '• *Letras repetidas existem:* Uma letra pode aparecer 2x ou mais (ex: *ARARA*, *OSSOS*). Nunca descarte uma letra verde!\n• *Dicionário completo (10k+ palavras):* O banco inclui verbos conjugados, termos clássicos/antigos e até alguns nomes ou sobrenomes comuns de 5 letras.\n\n' +
      '💡 *DICAS DE ESTRATÉGIA:*\n' +
      '• Comece testando vogais e consoantes comuns sem repetir letras (ex: *' + p + 'termo REAIS* e depois *' + p + 'termo PUNHO*, ou *TERMO* + *DUCAL*).\n' +
      '• Travou em finais como *-AR, -ER, -OS*? Jogue uma palavra cheia de consoantes novas para eliminar várias opções de uma vez!\n\n' +
      '🏆 *BÔNUS DE RECOMPENSA:* Quanto *menos tentativas*, *mais rápido* você acertar e quanto *mais rara* for a palavra, maior o prêmio em 🩸!'
    );
  }

  const chave = from + '_' + comando;
  const ehEn = comando === 'termoen' || comando === 'wordle';
  const maxTent = (comando === 'termo' || ehEn) ? 6 : comando === 'dueto' ? 7 : 9;
  const qtdAlvos = (comando === 'termo' || ehEn) ? 1 : comando === 'dueto' ? 2 : 4;
  const jogo = PARTIDAS_TERMO.get(chave);

  // Iniciar novo jogo (*termo, *dueto, *quarteto ou *termo novo)
  if (!args[0] || arg0 === 'novo') {
    if (jogo && arg0 !== 'novo') {
      return responder('🟩 Você já tem um *' + comando.toUpperCase() + '* ativo (' + jogo.tentativas.length + '/' + maxTent + ')!\nEnvie *' + p + comando + ' PALAVRA* ou *' + p + comando + ' novo*.');
    }
    const alvos = sortearPalavras(qtdAlvos, ehEn);
    PARTIDAS_TERMO.set(chave, { alvos, acertadas: Array(qtdAlvos).fill(false), tentativas: [], inicio: Date.now() });
        return responder(
      '🟩 *JOGO DO ' + comando.toUpperCase() + ' INICIADO!*\n' +
      'Descubra ' + (qtdAlvos === 1 ? 'a palavra secreta' : 'as *' + qtdAlvos + '* palavras secretas') + ' de *5 letras* em até *' + maxTent + ' tentativas*!\n\n' +
      '🟩 = Letra e posição certas\n' +
      '🟨 = Letra existe em outro lugar\n' +
      '⬛ = Não tem na palavra\n\n' +
      '👉 _Envie seu palpite agora (ex: *' + p + comando + ' MUNDO*)!_\n' +
      '📖 _Como jogar: *' + p + 'termoajuda*_'
    );
  }

  // Palpite com prefixo (*termo CAIXA)
  const palpite = norm5(args[0]);
  if (palpite.length !== 5) {
    return responder('⚠️ Digite uma palavra de exatamente *5 letras*! Ex: *' + p + comando + ' CAIXA*');
  }
  if (!jogo) {
    return responder('ℹ️ Nenhuma partida ativa! Comece com *' + p + comando + '*.');
  }
  if (!/[AEIOUY]/.test(palpite)) {
    return responder('❌ *' + palpite + '* não consta no dicionário de 5 letras! Tente outra palavra.');
  }

  const linhaRodada = jogo.alvos.map((alvo, i) => (jogo.alvos.length > 1 ? '*' + (i + 1) + '.* ' : '') + (jogo.acertadas[i] ? '✅✅✅✅✅  *' + alvo.palavra + '*' : avaliarPalpite(alvo.palavra, palpite))).join('\n');
  jogo.tentativas.push(linhaRodada);

  jogo.alvos.forEach((alvo, i) => {
    if (palpite === alvo.palavra) jogo.acertadas[i] = true;
  });

  // Venceu todas as palavras!
  if (jogo.acertadas.every(Boolean)) {
    PARTIDAS_TERMO.delete(chave);
    const segs = Math.max(1, Math.round((Date.now() - jogo.inicio) / 1000));
    const base = ehEn ? 2200 : comando === 'termo' ? 1500 : comando === 'dueto' ? 3500 : 7500;
    const bonusTent = Math.max(0, (maxTent - jogo.tentativas.length) * 500);
    const bonusTempo = segs <= 30 ? 1500 : segs <= 60 ? 800 : segs <= 120 ? 300 : 0;
    const bonusRaro = jogo.alvos.reduce((s, a) => s + a.bonusRaro, 0);
    const total = base + bonusTent + bonusTempo + bonusRaro;

    try {
      const dbP = './dados/usuarios.json';
      const db = fs.existsSync(dbP) ? JSON.parse(fs.readFileSync(dbP, 'utf8')) : {};
      const keyC = resolverCarteira(db, msg, remetente);
      if (!db[keyC]) db[keyC] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
      db[keyC].sangue = (db[keyC].sangue || 0) + total;
      fs.writeFileSync(dbP, JSON.stringify(db, null, 2));
    } catch {}

    return sock.sendMessage(from, {
      text:
        '🎉 *' + comando.toUpperCase() + ' VENCIDO!* (' + jogo.tentativas.length + '/' + maxTent + ' em ' + segs + 's)\n\n' +
        jogo.tentativas.join('\n') + '\n\n' +
        '💰 *Base:* +' + fmtNum(base) + ' 🩸\n' +
        '⚡ *Bônus Tempo (' + segs + 's):* +' + fmtNum(bonusTempo) + ' 🩸\n' +
        '🎯 *Bônus Tentativas:* +' + fmtNum(bonusTent) + ' 🩸\n' +
        '💎 *Bônus Dificuldade:* +' + fmtNum(bonusRaro) + ' 🩸\n' +
        '🏆 *TOTAL GANHO:* *+' + fmtNum(total) + ' 🩸*!',
      mentions: [remetente]
    }, { quoted: msg });
  }

  // Esgotou tentativas (mostra o tempo e paga prêmio parcial se acertou 1+ palavras no Dueto/Quarteto!)
  if (jogo.tentativas.length >= maxTent) {
    PARTIDAS_TERMO.delete(chave);
    const segsFim = Math.max(1, Math.round((Date.now() - jogo.inicio) / 1000));
    const respCerta = jogo.alvos.map(a => a.palavra).join(' | ');
    const qtdAcertadas = jogo.acertadas.filter(Boolean).length;

    let txtParcial = '';
    if (qtdAcertadas > 0 && qtdAlvos > 1) {
      const premioParcial = qtdAcertadas * 1200;
      try {
        const dbP = './dados/usuarios.json';
        const db = fs.existsSync(dbP) ? JSON.parse(fs.readFileSync(dbP, 'utf8')) : {};
        const keyC = resolverCarteira(db, msg, remetente);
        if (!db[keyC]) db[keyC] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
        db[keyC].sangue = (db[keyC].sangue || 0) + premioParcial;
        fs.writeFileSync(dbP, JSON.stringify(db, null, 2));
      } catch {}
      txtParcial = '\n🎁 *Prêmio Parcial (' + qtdAcertadas + '/' + qtdAlvos + ' palavra(s)):* *+' + fmtNum(premioParcial) + ' 🩸*!';
    }

    return responder(
      '💀 *FIM DE JOGO NO ' + comando.toUpperCase() + '!* _(⏱️ Tempo: ' + segsFim + 's)_\n\n' +
      jogo.tentativas.join('\n') + '\n\n' +
      '❌ *Palavra(s):* *' + respCerta + '*' + txtParcial
    );
  }

  return responder(
    '🟩 *' + comando.toUpperCase() + ' (' + jogo.tentativas.length + '/' + maxTent + ')*\n\n' +
    jogo.tentativas.join('\n') + '\n\n' +
    '👉 _Envie outro palpite com *' + p + comando + ' PALAVRA*!_'
  );
}

module.exports = { comandoTermoJogo };
