const config = require('../config');

async function comandoMenusCompletos({ sock, from, remetente, msg, comando, responder }) {
  const p = config.prefixo || '*';
  const nomeBot = config.nomeBot || 'ALLIUM BOT';

  if (comando === 'menu' || comando === 'ajuda' || comando === 'comandos') {
    const textoMenu = (
      `🦇 *${nomeBot} — MENU PRINCIPAL*\n\n` +
      `📂 *SUBMENUS POR CARGO:*\n` +
      `• *${p}menu2* — Guia rápido e exemplos\n` +
      `• *${p}menuvip* — Benefícios e comandos VIP 👑\n` +
      `• *${p}menuadm* — Comandos de Admin do Grupo 🛡️\n` +
      `• *${p}menusubdono* — Painel Subdono ⚔️\n` +
      `• *${p}menudono* — Painel do Dono 🔱\n\n` +
      `🎮 *GAMES & CONSULTAS:*\n` +
      `• *${p}brawl #tag* — Perfil, troféus e Top 5 Brawlers\n` +
      `• *${p}roblox [user]* — Perfil, skin e valor gasto\n` +
      `• *${p}skin [nome]* — Trajes/cosméticos Fortnite (HD)\n` +
      `• *${p}armafn [nome]* — Armas e itens Fortnite (HD)\n\n` +
      `🧠 *IA & IDIOMAS:*\n` +
      `• *${p}traduzir [idioma] [texto]* — Traduz texto/áudio\n` +
      `• *${p}resumir* — Resume textos longos ou áudios\n` +
      `• *${p}corrigir [texto]* — Corrige ortografia\n` +
      `• *${p}transcrever* — Transcreve áudio em texto\n` +
      `• *${p}explicar [tema]* — Explica qualquer assunto\n` +
      `• *${p}pronuncia [idioma] [frase]* — Guia + 2 áudios\n` +
      `• *${p}vocabulario [idioma] [tema]* — Lista + áudio\n` +
      `• *${p}dialogo [idioma] [tema]* — Conversa + áudio\n` +
      `• *${p}gramatica [idioma] [regra]* — Explicação fácil\n\n` +
      `🎨 *FIGURINHAS & MÍDIA:*\n` +
      `• *${p}s* — Cria figurinha (foto/vídeo até 15s)\n` +
      `• *${p}analisarfig* — Mede FPS, nitidez e nota da fig\n` +
      `• *${p}tiktok* / *${p}insta* / *${p}yt <link>* — Baixa vídeo\n` +
      `• *${p}play* / *${p}play2 <música>* — Baixa áudio ou clipe\n\n` +
      `🛠️ *UTILIDADES & JOGOS:*\n` +
      `• *${p}clima [cidade]* | *${p}cep [num]* | *${p}qr [texto]*\n` +
      `• *${p}cotacao* | *${p}feriados* | *${p}wiki [tema]*\n` +
      `• *${p}senha* | *${p}calc [conta]* | *${p}ping*\n` +
      `• *${p}quiz* | *${p}akinator* | *${p}duolingo* | *${p}duovoz*\n` +
      `• *${p}impostor @amigos* | *${p}duelo @user* | *${p}roletagrupo*
      • *${p}efeito [grave/esquilo/robo]* | *${p}figtexto [frase]*
      • *${p}encurtar [link]* | *${p}dicionario [palavra]*
      • *${p}slots* | *${p}rr* | *${p}saldo* | *${p}rank*`
    );
  }

  if (comando === 'menu2') {
    return responder(
      `📖 *${nomeBot} — GUIA RÁPIDO (MENU 2)*\n\n` +
      `1️⃣ *Consultar Brawl Stars:*\n` +
      `   Digite *${p}brawl #8CP90PR89* (com ou sem #)\n\n` +
      `2️⃣ *Buscar no Fortnite:*\n` +
      `   • Skins/Trajes: *${p}skin Tixo*\n` +
      `   • Armas/Itens: *${p}armafn Escopeta*\n\n` +
      `3️⃣ *Aprender Idiomas:*\n` +
      `   • No Grupo: *${p}pronuncia alemão Entschuldigung*\n` +
      `   • No PV (VIP): *${p}professor alemão* e responda com áudio!\n\n` +
      `4️⃣ *Analisar Figurinha:*\n` +
      `   Responda a qualquer figurinha com *${p}analisarfig*\n\n` +
      `5️⃣ *Áudios & Textos:*\n` +
      `   Marque um áudio e envie *${p}transcrever* ou *${p}resumir*`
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
      `• *${p}dar @user [valor]* — Adiciona moedas/sangue\n\n` +
      `⚙️ *SISTEMA:*\n` +
      `• *${p}bc [mensagem]* — Transmissão para grupos\n` +
      `• *${p}reiniciar* — Reinicia o processo do bot`
    );
  }

  return false;
}

module.exports = { comandoMenusCompletos };
