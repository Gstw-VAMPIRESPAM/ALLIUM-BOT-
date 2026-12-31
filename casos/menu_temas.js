function getTemasMenu2(p) {
  return {
    '1': {
      titulo: '🩸 1. ECONOMIA, COFRE & PROGRESSÃO',
      alias: ['economia', '1'],
      itens:
        `• *${p}saldo* | *${p}extrato* | *${p}perfil* | *${p}card* _(Cartão PNG)_ | *${p}rank*\n` +
        `• *${p}diario* | *${p}streak* | *${p}roleta* _(6h)_ | *${p}taro* _(2h)_\n` +
        `• *${p}cacar* | *${p}pescar* | *${p}lojapesca* | *${p}areapesca* | *${p}rankpesca* | *${p}bau* | *${p}passe* | *${p}resgatarpasse*\n` +
        `• *${p}conquistas* | *${p}missoes* | *${p}resgatarmissoes* | *${p}resgatarcodigo*\n` +
        `• *${p}profissao* | *${p}escolherprof* | *${p}trabalharprof*\n` +
        `• *${p}cofre* | *${p}guardar* | *${p}sacarcofre* | *${p}investir* | *${p}resgatar*\n` +
        `• *${p}doar* | *${p}vaquinha* | *${p}contribuir* | *${p}emprestar* | *${p}pagaremprestimo*\n` +
        `• *${p}roubar* | *${p}assaltar* | *${p}assaltobanco* | *${p}entrarassalto*\n` +
        `• *${p}bolsa* | *${p}compraracao* | *${p}venderacao* | *${p}leilao* | *${p}lance*`
    },
    '2': {
      titulo: '🏰 2. CLÃS, TERRITÓRIOS & GUERRAS',
      alias: ['cla', 'clas', '2'],
      itens:
        `• *${p}cla* | *${p}cla criar [nome]* | *${p}cla entrar* | *${p}cla sair*\n` +
        `• *${p}cla doar [val]* | *${p}cla salario* | *${p}cla missao*\n` +
        `• *${p}cla evoluir* | *${p}cla buff* | *${p}cla sublider* | *${p}cla aviso*\n` +
        `• *${p}cla aliar @lider* | *${p}cla transferir @lider [val]* | *${p}cla expulsar*\n` +
        `• *${p}territorios* | *${p}dominar [1-4]* | *${p}coletarterritorio*\n` +
        `• *${p}rankcla* | *${p}guerra @lider [val]* | *${p}sabotar @lider*`
    },
    '3': {
      titulo: '🐾 3. FAMILIARES (20 PETS EVOLUTIVOS)',
      alias: ['pet', 'pets', 'familiares', '3'],
      itens:
        `• *${p}listapets* _(Ver todos os 20 Familiares)_\n` +
        `• *${p}caixapet [comum|epica|lendaria|mitica]*\n` +
        `• *${p}pet* _(Ver seus equipados e guardados)_\n` +
        `• *${p}equiparpet [nº]* | *${p}evoluirpet [1 ou 2]*\n` +
        `• *${p}desbloquearslot* _(Libera o 2º slot simultâneo)_\n` +
        `• *${p}coletarpet* | *${p}luacheiapet* | *${p}urubudopix*`
    },
    '4': {
      titulo: '⚔️ 4. COMBATE, BOSS & 225+ HABILIDADES DE ANIME',
      alias: ['combate', 'anime', 'habilidades', '4'],
      itens:
        `• *${p}vida* _(Barra de 1.000 HP & 100 Mana)_ | *${p}senzu*\n` +
        `• *${p}habilidades* _(18 Animes)_ | *${p}comprarhab [CÓD]* | *${p}atacar [CÓD] @u*\n` +
        `• *${p}boss* | *${p}boss invocar* | *${p}atacarboss [CÓD]*\n` +
        `• *${p}duelopvp @u [val]* | *${p}aceitarpvp* | *${p}golpe [CÓD]* | *${p}rankpvp*\n` +
        `• *${p}torneio [val]* | *${p}entrartorneio* | *${p}recompensa @u [val]* | *${p}procurados*`
    },
    '5': {
      titulo: '🎰 5. CASSINO, LOTERIA & DUELOS PVP',
      alias: ['cassino', 'apostas', '5'],
      itens:
        `• *${p}apostar [val/%]* _(2x Vitória | 7x Jackpot)_\n` +
        `• *${p}rr [val/%] [1-5 balas]* | *${p}rrtudo*\n` +
        `• *${p}slots [val/%]* | *${p}loteria [1-50] [val/%]* _(25x)_\n` +
        `• *${p}21 [val/%]* (*${p}pedir* / *${p}parar*)\n` +
        `• *${p}minas [val/%] [1-8]* (*${p}cavar* / *${p}sacarminas*)\n` +
        `• *${p}masmorra [val/%]* | *${p}bomba [val/%]* | *${p}corrida*\n` +
        `• *${p}bolao [evento]* | *${p}votarbolao [sim/nao] [val]*\n` +
        `• *${p}casada @u [val]* (*${p}rolar*) | *${p}duelomoedas @u [val]* (*${p}d10*)`
    },
    '6': {
      titulo: '🛡️ 6. LOJA, MERCADO CLANDESTINO & RELÍQUIAS',
      alias: ['loja', 'reliquias', 'itens', '6'],
      itens:
        `• *${p}loja* | *${p}lojatitulos* | *${p}meustitulos* | *${p}comprar* | *${p}equipar* | *${p}mochila* | *${p}forjar*\n` +
        `• *${p}mercadonegro* | *${p}comprarsombrio [1-4]*\n` +
        `• *${p}cruz @u* _(10m)_ | *${p}crucifixo @u* _(30m)_ | *${p}terco @u* _(1h)_\n` +
        `• *${p}espelho* _(Reflete selos)_ | *${p}tomo* _(Zera cooldowns)_ | *${p}libertar @u*\n` +
        `• *${p}amaldicoar @u* | *${p}purificar* | *${p}biblia*`
    },
    '7': {
      titulo: '🎮 7. JOGOS, CASAMENTO & CORREIO ANÔNIMO',
      alias: ['jogos', 'diversao', '7'],
      itens:
        `• *${p}termo* | *${p}dueto* | *${p}quarteto* | *${p}termoen* 🇺🇸 | *${p}termoajuda*\n` +
        `• *${p}quiz* _(20s)_ | *${p}rapido* _(10s)_ | *${p}detetive* (*${p}acusar*)\n` +
        `• *${p}anagrama* (*${p}palavra*) | *${p}desafio* (*${p}resp*)\n` +
        `• *${p}akinator* | *${p}bandeira* | *${p}duolingo* | *${p}duovoz*\n` +
        `• *${p}stop @u* | *${p}gartic* | *${p}cidadedorme* | *${p}bomba*\n` +
        `• *${p}velha* _(CPU/@u/aposta)_ | *${p}forca* | *${p}bandeira* | *${p}quemdisse* | *${p}adivinhar* | *${p}rankjogos*\n` +
        `• *${p}impostor @u* | *${p}participar*\n` +
        `• *${p}casar @u* | *${p}aceitarcasamento* | *${p}casal* | *${p}divorcio*\n` +
        `• *${p}correio* | *${p}sorteio* (*${p}entrarsorteio*) | *${p}drop* (*${p}pegar*)`
    },
    '8': {
      titulo: '🎧 8. MÍDIA, DOWNLOADS & UTILITÁRIOS',
      alias: ['midia', 'downloads', 'util', '8'],
      itens:
        `• *${p}play [música]* | *${p}spotify [música/link]* | *${p}capa* | *${p}vinil*\n` +
        `• *${p}tt [link]* | *${p}ig [link]* | *${p}yt [link]*\n` +
        `• *${p}s* _(Figurinha)_ | *${p}figtexto* | *${p}meme* | *${p}analisarfig*\n` +
        `• *${p}catbox* | *${p}compactar* | *${p}qr [texto]* | *${p}encurtar [link]*\n` +
        `• *${p}toimg* _(Figurinha -> Foto)_ | *${p}enquete Pergunta | Op1 | Op2*
        ` + `• *${p}sorteartime [qtd] [nomes]* | *${p}lembrar [min] [msg]* | *${p}palindromo* | *${p}cronometro [seg]* | *${p}calc* | *${p}traduzir*
        ` + `• *${p}resumir* | *${p}corrigir* | *${p}gerarsenha* | *${p}afk* | *${p}lembrete*`
    },
    '9': {
      titulo: '🔎 9. CONSULTAS, CLIMA, LIVROS & IA',
      alias: ['consultas', 'clima', 'ia', '9'],
      itens:
        `• *${p}allium [sua dúvida]* _(Assistente Inteligente)_\n` +
        `• *${p}previsao [bairro/cidade]* | *${p}amanha [bairro/cidade]*\n` +
        `• *${p}livro [nome]* _(PDF completo)_ | *${p}letra [música]*\n` +
        `• *${p}clima5 [cidade]* | *${p}fuso [cidade]* | *${p}ytbusca [termo]* | *${p}dicionario* | *${p}feriados*
        ` + `• *${p}brawl [tag]* | *${p}roblox [user]* | *${p}wiki* | *${p}cep* | *${p}cotacao*`
    }
  };
}

module.exports = { getTemasMenu2 };
