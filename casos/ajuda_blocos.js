function textoBlocoAjuda(bloco, p) {
  const b = String(bloco || '').trim();
  if (b === '1') {
    return (
      `🩸 *BLOCO 1 — ECONOMIA, CLÃS & BOLSA*\n\n` +
      `• *${p}saldo* / *${p}perfil* — Saldo formatado, nível, títulos e sequência de vitórias/derrotas.\n` +
      `• *${p}diario* / *${p}cacar* / *${p}bau* — Oferenda diária, caçada e baú grátis a cada 4h.\n` +
      `• *${p}missoes* / *${p}resgatarmissoes* — 3 tarefas diárias valendo +5.000 🩸.\n` +
      `• *${p}cla criar [Nome]* | *${p}cla doar [val]* | *${p}guerra @lider [val]* — Clãs e batalhas de cofre.\n` +
      `• *${p}bolsa* | *${p}compraracao [SIGLA] [qtd]* | *${p}venderacao* — Ações que oscilam a cada 30 min.\n` +
      `• *${p}investir [val/%]* / *${p}resgatar* — Rende +12% por hora aplicada.\n` +
      `• *${p}doar @u [val/%]* | *${p}roubar @u* (400–2000 🩸) | *${p}assaltar @u* (1%–10%)`
    );
  }
  if (b === '2') {
    return (
      `🎰 *BLOCO 2 — CASSINO & DUELOS PVP*\n_(Aceitam %, ½, ¾, 1/3, tudo, k, m, b, t, sx)_\n\n` +
      `• *${p}rr [val/%] [1-5]* / *${p}rrtudo* — Roleta Russa progressiva: responda *1* para puxar ou *2* para sacar!\n` +
      `• *${p}slots [val/%]* — Caça-níquel hardcore com Jackpot (10x) e Jackpot Supremo (25x).\n` +
      `• *${p}21 [val/%]* — Blackjack contra a banca: responda *1* (*${p}pedir*) ou *2* (*${p}parar*).\n` +
      `• *${p}minas [val/%] [1-5]* — Campo Minado 3x3: use *${p}cavar [1-9]* e *${p}sacarminas*.\n` +
      `• *${p}casada @u [val]* — Duelo de dados d20 com suspense (*${p}aceitarduelo* -> *${p}rolar*).\n` +
      `• *${p}duelomoedas @u [val]* — 3 moedas cada; joguem *${p}d10* para quebrar as moedas do rival!\n` +
      `• *${p}masmorra [val]* | *${p}bomba [1-3] [val]* | *${p}corrida [1-5] [val]* | *${p}apostar [val]*`
    );
  }
  if (b === '3') {
    return (
      `🐾 *BLOCO 3 — FAMILIARES (20 PETS) & RELÍQUIAS*\n\n` +
      `• *${p}listapets* — Catálogo completo dos 20 Familiares, raridades e habilidades.\n` +
      `• *${p}caixapet [comum|epica|lendaria|mitica]* — Caixas de 1M a 100B (quanto mais pets você tem, maior o risco de vir vazia!).\n` +
      `• *${p}pet* | *${p}equiparpet [nº]* | *${p}evoluirpet [1/2]* — Equipa e evolui até o Nível 10.\n` +
      `• *${p}desbloquearslot* — Libera o 2º slot simultâneo por 100 Quadrilhões 🩸.\n` +
      `• *${p}coletarpet* | *${p}luacheiapet* | *${p}urubudopix* — Ativa habilidades (responda vitória com *${p}urubudopix* para tentar roubar 50%!).\n` +
      `• *${p}loja* | *${p}comprar* | *${p}equipar* | *${p}mochila* | *${p}forjar [1-3]* — Relíquias rotativas e fusão.`
    );
  }
  if (b === '4') {
    return (
      `🎮 *BLOCO 4 — JOGOS, MÍDIA & UTILIDADES*\n\n` +
      `• *${p}quiz* (10s) | *${p}rapido* (10s) | *${p}termo* | *${p}bandeira* | *${p}akinator* | *${p}duolingo* | *${p}forca*\n` +
      `• *${p}correio @u/55... [msg]* | *${p}correio grupo Nome | msg* — Mensagem anônima.\n` +
      `• *${p}play [música]* (MP3 c/ Capa ou MP4) | *${p}capa* | *${p}vinil* | *${p}tt* | *${p}ig* | *${p}yt*\n` +
      `• *${p}s* | *${p}figtexto* | *${p}meme cima | baixo* | *${p}catbox* | *${p}compactar*\n` +
      `• *${p}previsao [bairro]* | *${p}amanha [bairro]* | *${p}livro [nome]* (PDF completo) | *${p}letra [música]*\n` +
      `• *Dono/Bot:* *${p}conceder* | *${p}remover* | *${p}contas* | *${p}buffsorte* | *${p}buffjackpot* | *${p}criarcodigo* | *${p}sorteio*`
    );
  }
  return null;
}

module.exports = { textoBlocoAjuda };
