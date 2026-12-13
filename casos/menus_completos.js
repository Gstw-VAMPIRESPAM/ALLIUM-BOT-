const config = require('../config');

async function comandoMenusCompletos({ sock, from, remetente, msg, comando, responder }) {
  const p = config.prefixo || '*';
  const nomeBot = config.nomeBot || 'ALLIUM BOT';

  if (comando === 'menu' || comando === 'ajuda' || comando === 'comandos') {
    const textoMenu = (
      `🦇 *${nomeBot} — MENU PRINCIPAL*\n\n` +
      `📂 *SUBMENUS:*\n` +
      `• *${p}menu2* — Guia rápido e exemplos\n` +
      `• *${p}menuvip* — Comandos exclusivos VIP (IA) 👑\n` +
      `• *${p}menuadm* | *${p}menusubdono* | *${p}menudono*\n\n` +
      `🩸 *ECONOMIA, LOJA & APOSTAS:*\n` +
      `• *${p}saldo* | *${p}perfil* | *${p}rank* | *${p}diario* | *${p}cacar*\n` +
      `• *${p}loja* (Rotativa 2h) | *${p}comprar* | *${p}equipar* | *${p}bolsa*\n` +
      `• *${p}masmorra [val]* | *${p}bomba [1-3] [val]* | *${p}corrida [1-4] [val]*\n` +
      `• *${p}rr [val/%/fração] [1-5 balas]* | *${p}rrtudo* | *${p}slots [val/%]*
      • *${p}investir [val/%]* | *${p}resgatar* | *${p}leilao* | *${p}lance [val]*\n` +
      `• *${p}roubar @u* | *${p}cruz @u* | *${p}crucifixo @u* | *${p}libertar @u*\n` +
      `• *${p}tomo* | *${p}espelho @u* | *${p}ampulheta* | *${p}luacheia* | *${p}pentagrama @u*\n\n` +
      `🎮 *JOGOS (TODOS DÃO SANGUE 🩸):*\n` +
      `• *${p}termo* | *${p}bandeira* | *${p}quiz* | *${p}akinator* | *${p}impostor @amigos*\n` +
      `• *${p}duolingo* | *${p}duovoz* | *${p}velha @u* | *${p}forca* | *${p}roletagrupo*\n\n` +
      `🎧 *MÍDIA, VINIL & FIGURINHAS:*\n` +
      `• *${p}play [música]* (Escolha MP3 com Capa ou MP4)\n` +
      `• *${p}capa* (2 etapas: foto -> áudio) | *${p}vinil* (Bolinha girando)\n` +
      `• *${p}s* (Sticker) | *${p}figtexto [frase]* | *${p}analisarfig*\n` +
      `• *${p}catbox* (Link direto) | *${p}compactar* (Reduz vídeo HD)\n` +
      `• *${p}tt* / *${p}ig* / *${p}yt <link>* — Download direto\n\n` +
      `🔎 *CONSULTAS & UTILIDADES:*\n` +
      `• *${p}brawl #tag* | *${p}roblox [user]* | *${p}skin [fn]* | *${p}armafn [fn]*\n` +
      `• *${p}anime [nome]* | *${p}pokemon [nome]* | *${p}wiki [tema]*\n` +
      `• *${p}previsao [local]* | *${p}amanha [local]* | *${p}clima [cidade]* | *${p}cep [num]* | *${p}qr [texto]* | *${p}encurtar [link]*\n` +
      `• *${p}cotacao* | *${p}feriados* | *${p}faltam [DD/MM]* | *${p}lembrete [min] [msg]*\n` +
      `• *${p}vota* / *${p}votar* | *${p}morse* | *${p}dicionario* | *${p}senha* | *${p}calc*`
    );

    if (comando === 'menu' && sock && remetente) {
      try {
        const pp = await sock.profilePictureUrl(remetente.split(':')[0], 'image');
        if (pp) {
          await sock.sendMessage(from, { image: { url: pp }, caption: textoMenu }, { quoted: msg });
          return true;
        }
      } catch {}
    }
    return responder(textoMenu);
  }

  if (comando === 'menu2') {
    return responder(
      `📖 *${nomeBot} — GUIA RÁPIDO (MENU 2)*\n\n` +
      `🎵 *1. Música com Capa + Vinil:*\n` +
      `   • Mande *${p}play Linkin Park Numb* e responda *1* (já vem MP3 com capa e nome!).\n` +
      `   • Ou use *${p}capa* numa foto e depois *${p}capa* num áudio, e mande *${p}vinil*!\n\n` +
      `☁️ *2. Catbox & Compressor:*\n` +
      `   • Marque qualquer mídia/arquivo e mande *${p}catbox* para gerar link.\n` +
      `   • Marque um vídeo pesado e mande *${p}compactar* para reduzir os MB.\n\n` +
      `🗡️ *3. Relíquias & Jogos com Sangue:*\n` +
      `   • Veja os itens rotativos em *${p}loja* e seus itens em *${p}bolsa*.\n` +
      `   • Aposte com % ou fração: *${p}rr 70% 1*, *${p}slots 1/3*, *${p}investir metade*!
   • Jogue *${p}termo*, *${p}bandeira*, *${p}quiz*, *${p}masmorra 500* ou *${p}bomba 2 200*!\n\n` +
      `🎮 *4. Games:*\n` +
      `   • *${p}brawl #8CP90PR89* | *${p}skin Tixo* | *${p}armafn Escopeta*`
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
      `• *${p}conceder @user [quantia]* — Concede sangue (aceita k/m/b/t/sx)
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
