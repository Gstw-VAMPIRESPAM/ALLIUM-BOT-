const config = require('../config');
const { textoBlocoAjuda } = require('./ajuda_blocos');
const AJUDA_PEND = new Map();

async function comandoMenusCompletos({ sock, from, remetente, msg, comando, responder }) {
  const p = config.prefixo || '*';
  const nomeBot = config.nomeBot || 'ALLIUM BOT';
  const rawTxt = (msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '').trim();
  const chaveAj = from + '_' + remetente;

  if (AJUDA_PEND.has(chaveAj)) {
    const esc = rawTxt.replace(/^[^0-9]+/, '').trim();
    if (['1', '2', '3', '4'].includes(esc)) {
      AJUDA_PEND.delete(chaveAj);
      return responder(textoBlocoAjuda(esc, p));
    }
  }

  if (comando === 'ajuda') {
    const argB = rawTxt.split(/\s+/)[1];
    if (argB && ['1', '2', '3', '4'].includes(argB)) return responder(textoBlocoAjuda(argB, p));
    AJUDA_PEND.set(chaveAj, Date.now());
    return responder(
      `📖 *${nomeBot} — CENTRAL DE AJUDA INTERATIVA*\n\n` +
      `Escolha um bloco *(responda de 1 a 4)* para ver como cada comando funciona:\n\n` +
      `*1.* 🩸 Economia, Clãs & Bolsa de Valores\n` +
      `*2.* 🎰 Cassino & Duelos PvP\n` +
      `*3.* 🐾 Familiares (20 Pets) & Relíquias\n` +
      `*4.* 🎮 Jogos, Mídia, Consultas & Dono\n\n` +
      `👉 _Responda apenas *1*, *2*, *3* ou *4* (ou digite *${p}ajuda 2*)!_`
    );
  }

  if (comando === 'menu' || comando === 'comandos') {
    const textoMenu = (
      `🦇 *${nomeBot} — MENU ORGANIZADO*\n\n` +
      `📌 *AJUDA & SUBMENUS:*\n` +
      `• *${p}allium [dúvida]* (Assistente IA)\n` +
      `• *${p}ajuda* (Tutorial por blocos 1-4)\n` +
      `• *${p}menu2* | *${p}menuvip* 👑 | *${p}menuadm* | *${p}menudono*\n\n` +
      `🩸 *1. ECONOMIA & PROGRESSÃO:*\n` +
      `• *${p}saldo* | *${p}extrato* | *${p}perfil* | *${p}rank* | *${p}diario* | *${p}roleta* (6h) | *${p}cacar* | *${p}pescar*
      • *${p}cofre* (*${p}guardar*/*${p}sacarcofre*)\n` +
      `• *${p}profissao* (*${p}escolherprof*/*${p}trabalharprof*) | *${p}mercadonegro* (*${p}comprarsombrio*)
      • *${p}passe* (*${p}resgatarpasse*) | *${p}bau* | *${p}conquistas* | *${p}streak* | *${p}missoes* | *${p}resgatarmissoes*\n` +
      `• *${p}resgatarcodigo* | *${p}xpchat* | *${p}afk*\n` +
      `• *${p}doar* | *${p}vaquinha* (*${p}contribuir*) | *${p}emprestar* (*${p}pagaremprestimo*/*${p}dividas*) | *${p}roubar* | *${p}assaltar* | *${p}assaltobanco* (*${p}entrarassalto*) | *${p}drop* (*${p}pegar*) | *${p}investir* | *${p}resgatar*\n\n` +
      `🏰 *2. CLÃS, BOLSA & LEILÃO:*\n` +
      `• *${p}cla* | *${p}cla criar* | *${p}cla entrar* | *${p}cla doar* | *${p}cla missao* | *${p}cla evoluir* | *${p}cla buff* | *${p}cla salario*
      • *${p}territorios* | *${p}dominar [1-4]* | *${p}coletarterritorio* | *${p}cla sublider* | *${p}cla aviso* | *${p}cla aliar* | *${p}cla transferir*
      • *${p}rankcla* | *${p}guerra @lider* | *${p}sabotar @lider* | *${p}cla sair* | *${p}cla expulsar*\n` +
      `• *${p}bolsa* | *${p}compraracao* | *${p}venderacao* | *${p}leilao* | *${p}lance*\n\n` +
      `🐾 *3. FAMILIARES (20 PETS):*\n` +
      `• *${p}listapets* | *${p}caixapet* | *${p}pet* | *${p}equiparpet* | *${p}evoluirpet*\n` +
      `• *${p}desbloquearslot* | *${p}coletarpet* | *${p}luacheiapet* | *${p}urubudopix*\n\n` +
      `⚔️ *4. COMBATE & HABILIDADES DE ANIME (225+):*\n` +
      `• *${p}vida* (HP 1.000 / Mana 100) | *${p}senzu*\n` +
      `• *${p}habilidades* (1 a 18) | *${p}comprarhab* | *${p}atacar*
      • *${p}boss* | *${p}atacarboss* | *${p}duelopvp* (*${p}golpe*) | *${p}rankpvp*
      • *${p}torneio* (*${p}entrartorneio*) | *${p}recompensa* | *${p}procurados*\n\n` +
      `🎰 *5. CASSINO & DUELOS PVP:*\n` +
      `• *${p}rr* | *${p}rrtudo* | *${p}slots* | *${p}apostar* | *${p}loteria* | *${p}bolao* (*${p}votarbolao*) | *${p}masmorra* | *${p}bomba* | *${p}corrida*\n` +
      `• *${p}21* (*${p}pedir*/*${p}parar*) | *${p}minas* (*${p}cavar*/*${p}sacarminas*)\n` +
      `• *${p}casada* (*${p}rolar*) | *${p}duelomoedas* (*${p}d10*)\n\n` +
      `🛡️ *6. LOJA & RELÍQUIAS:*\n` +
      `• *${p}loja* | *${p}comprar* | *${p}equipar* | *${p}mochila* | *${p}forjar*\n` +
      `• *${p}amaldicoar* | *${p}purificar* | *${p}cruz* | *${p}crucifixo* | *${p}terco* | *${p}tomo* | *${p}espelho* | *${p}libertar* | *${p}biblia* | *${p}tomo* | *${p}espelho*\n\n` +
      `🎮 *7. JOGOS & CORREIO ANÔNIMO:*\n` +
      `• *${p}taro* | *${p}anagrama* (*${p}palavra*) | *${p}sorteio* (*${p}entrarsorteio*) | *${p}quiz* | *${p}rapido* | *${p}detetive* (*${p}acusar*) | *${p}desafio* (*${p}resp*) | *${p}termo* | *${p}bandeira* | *${p}akinator*\n` +
      `• *${p}duolingo* | *${p}duovoz* | *${p}velha* | *${p}forca* | *${p}impostor* | *${p}participar*\n` +
      `• *${p}casar* | *${p}aceitarcasamento* | *${p}casal* | *${p}divorcio*
      • *${p}correio* | *${p}vota* | *${p}morse* | *${p}lembrete*\n\n` +
      `🎧 *8. MÍDIA, DOWNLOADS & CONSULTAS:*\n` +
      `• *${p}play* | *${p}capa* | *${p}vinil* | *${p}tt* | *${p}ig* | *${p}yt*\n` +
      `• *${p}s* | *${p}figtexto* | *${p}meme* | *${p}analisarfig* | *${p}catbox* | *${p}compactar*\n` +
      `• *${p}previsao* | *${p}amanha* | *${p}livro* | *${p}letra* | *${p}brawl* | *${p}roblox* | *${p}wiki* | *${p}cep* | *${p}cotacao*`
    );
    if (comando === 'menu' && sock && remetente) {
      try {
        const pp = await sock.profilePictureUrl(remetente.split(':')[0], 'image');
        if (pp) { await sock.sendMessage(from, { image: { url: pp }, caption: textoMenu }, { quoted: msg }); return true; }
      } catch {}
    }
    return responder(textoMenu);
  }

  if (comando === 'menu2') {
    return responder(
      `📖 *${nomeBot} — GUIA DE USO (MENU 2)*\n\n` +
      `💡 *Dúvidas sobre qualquer comando?*\n` +
      `   • Pergunte direto: *${p}allium como usar o duelo de moedas?*\n` +
      `   • Ou abra o guia por blocos: *${p}ajuda* (responda *1* a *4*)\n\n` +
      `🎰 *Apostas Flexíveis:*\n` +
      `   • Use *50%*, *½*, *¾*, *1/3*, *tudo*, *500k*, *10b* em qualquer jogo!`
    );
  }

  if (comando === 'menuvip' || comando === 'vipmenu') {
    return responder(
      `👑 *${nomeBot} — MENU VIP EXCLUSIVO*\n\n` +
      `🎓 *${p}professor [idioma]* (No PV)\n` +
      `   Professor particular com chave dedicada: envia frase, guia tônico, 2 áudios (normal/devagar) e avalia sua pronúncia por áudio!\n` +
      `   *(Use *${p}sairprof* para encerrar a aula)*\n\n` +
      `🎨 *${p}imaginar [descrição]*\n` +
      `   Gera imagens exclusivas com Inteligência Artificial\n\n` +
      `🎙️ *${p}voz [idioma] [texto]*\n` +
      `   Converte qualquer texto em áudio falado (ex: *${p}voz de Hallo*)\n\n` +
      `🎁 *${p}bonusvip* / *${p}diariovip*\n` +
      `   Resgata recompensa diária extra VIP\n\n` +
      `🎲 *${p}sortear [op1, op2, op3]*\n` +
      `   Sorteador rápido VIP\n\n` +
      `⚡ *Vantagens Passivas:* Prioridade nas respostas, acesso no PV e sem restrições de grupo.`
    );
  }

  if (comando === 'menuadm' || comando === 'admmenu' || comando === 'menugrupo') {
    return responder(
      `🛡️ *${nomeBot} — MENU ADMIN DO GRUPO*\n\n` +
      `👮 *GESTÃO DE MEMBROS:*\n` +
      `• *${p}ban @user* (ou marque msg) — Remove do grupo\n` +
      `• *${p}promover @user* — Dá cargo de Admin\n` +
      `• *${p}rebaixar @user* — Remove cargo de Admin\n` +
      `• *${p}advertir @user* — Aplica advertência\n\n` +
      `📢 *COMUNICAÇÃO & CONTROLE:*\n` +
      `• *${p}marcar [aviso]* — Marca todos os membros\n` +
      `• *${p}hidetag [texto]* — Notifica todos ocultamente\n` +
      `• *${p}abrir* / *${p}fechar* — Abre ou fecha o grupo\n` +
      `• *${p}apagar* (marque msg) — Apaga mensagem no grupo\n` +
      `• *${p}linkgrupo* — Pega o link de convite do grupo\n\n` +
      `⚙️ *PROTEÇÃO DO GRUPO:*\n` +
      `• *${p}antilink 1* / *0* — Ativa/desativa bloqueio de links\n` +
      `• *${p}welcome 1* / *0* — Ativa/desativa boas-vindas`
    );
  }

  if (comando === 'menusubdono' || comando === 'subdonomenu') {
    return responder(
      `⚔️ *${nomeBot} — MENU SUBDONO*\n\n` +
      `👑 *GESTÃO VIP & SUPORTE:*\n` +
      `• *${p}addvip @user [dias]* — Concede VIP a um membro\n` +
      `• *${p}delvip @user* — Remove VIP de um membro\n` +
      `• *${p}listavip* — Lista membros VIP ativos\n\n` +
      `🛡️ *MODERAÇÃO AVANÇADA:*\n` +
      `• Todos os comandos de *${p}menuadm*\n` +
      `• *${p}status* — Verifica status e memória do bot`
    );
  }

  if (comando === 'menudono' || comando === 'donomenu') {
    return responder(
      `🔱 *${nomeBot} — MENU DO DONO*\n\n` +
      `🔑 *CHAVES & APIS:*\n` +
      `• *${p}addkey [chave]* — Adiciona chave Gemini geral\n` +
      `• *${p}addprofkey [k1 k2 k3 k4]* — Chaves fixas do Professor\n` +
      `• *${p}addbrawl [token]* — Atualiza token JWT do Brawl Stars\n\n` +
      `👑 *CARGOS & ECONOMIA:*\n` +
      `• *${p}addvip @user* / *${p}delvip @user*\n` +
      `• *${p}addsubdono @user* / *${p}delsubdono @user*\n` +
      `• *${p}conceder @user [quantia/%]* — Concede sangue
      • *${p}remover @user [quantia/%/tudo]* — Remove sangue
      • *${p}contas* — Lista @ e saldo de todos com sangue
      • *${p}buffsorte [min] [%]* | *${p}buffjackpot [min] [%]* — Buff global
      • *${p}leilao criar [Título] [Lance]* | *${p}fecharleilao*\n\n` +
      `⚙️ *SISTEMA:*\n` +
      `• *${p}bc [mensagem]* — Transmissão para grupos\n` +
      `• *${p}reiniciar* — Reinicia o processo do bot`
    );
  }

  return false;
}

module.exports = { comandoMenusCompletos };
