const { comandoConquistasTitulos } = require('./conquistas_titulos');
const { comandoPescaLoja } = require("./pesca_loja");
const { comandoAdivinharNum } = require("./adivinhar_num");
const { comandoBandeiraQuemDisse } = require("./bandeira_quemdisse");
const { comandoVelhaForcaBomba } = require("./velha_forca_bomba");
const { comandoJogosSigiloPv, temSessaoPvJogo } = require("./jogos_sigilo_pv");
const { comandoAnagramaPro } = require("./anagrama_pro");
const { comandoAntiMarcacaoComunicado, verificarAntiMarcacao } = require("./antimarcacao_comunicado");
const { comandoPrestigioCd } = require("./prestigio_cd");
const { comandoSangria } = require("./sangria");
const { lerDbRapido, salvarCfgRapido, forcarBackupAgora, resolverIdUsuario } = require("./cache_db");
const { comandoSubdonoPunicao, verificarPunicaoAtiva } = require('./subdono_punicao');
const { comandoGolpesVisuais } = require('./golpes_visuais');
const { comandoNovidadesUteis2 } = require('./novidades_uteis2');
const { comandoVisualSpotifyEnquete } = require('./visual_spotify_enquete');
const { comandoIneditosReais } = require('./ineditos_reais');
const { comandoPescaSorteio } = require('./pesca_sorteio');
const { comandoArtefatosSagrados } = require('./artefatos_sagrados');
const { comandoMaldicaoBolao } = require('./maldicao_bolao');
const { comandoTaroVaquinha } = require('./taro_vaquinha');
const { comandoPasseDetetive } = require('./passe_detetive');
const { comandoCofreRoleta } = require('./cofre_roleta');
const { comandoProfMercadoNegro } = require('./profissoes_mercadonegro');
const { comandoClasTerritorios } = require('./clas_territorios');
const { comandoTorneioBounty } = require('./torneio_bounty');
const { comandoConquistasLoteria } = require('./conquistas_loteria');
const { comandoClasExpansao } = require('./clas_expansao');
const { comandoEventosGrupo } = require('./eventos_grupo');
const { comandoBossCasamento } = require('./boss_casamento');
const { comandoArenaPvp } = require('./arena_pvp');
const { comandoTermoJogo } = require('./termo_jogo');
const { comandoCombateAnime } = require('./combate_comandos');
const { syncStatusCombate, lerDb, salvarDb } = require('./habilidades_anime');
const { comandoAlliumHelper } = require('./allium_helper');
const { comandoPetForja } = require('./pet_forja');
const { comandoMinasMissoes } = require('./minas_missoes');
const { comandoClasAcoes } = require('./clas_acoes');
const { comandoBlackjackPro } = require('./blackjack_pro');
const { comandoNovasIdeias } = require('./novas_ideias');
const { comandoDuelosPvp } = require('./duelos_pvp');
const { comandoContasCorreio } = require('./dono_contas_correio');
const { comandoExtrasIneditos } = require('./extras_ineditos');
const { comandoCassinoPro } = require('./cassino_pro');
const { comandoInvestLeilao } = require('./invest_leilao');
const { comandoLivrosBusca } = require('./livros_busca');
const { comandoLetraFix } = require('./letra_fix');
const { comandoPrevisaoHoje } = require('./previsao_hoje');
const { comandoLetraPro } = require('./letra_pro');
const { aplicarReliquiasAntes, aplicarReliquiasDepois } = require('./efeitos_reliquias');
const { comandoCatboxCompactar } = require('./catbox_compactar');
const { comandoMecanicasExtras } = require('./mecanicas_extras');
const { comandoNovidadesPack } = require('./novidades_pack');
const { comandoPublicosNovos } = require('./publicos_novos');
const { comandoIaVipNovos } = require('./ia_vip_novos');
const { comandoMenusCompletos } = require('./menus_completos');
const { comandoVipPlus } = require('./vip_plus');
const { comandoIdiomasPro } = require('./idiomas_pro');
const { comandoExtrasUtil2 } = require('./extras_util2');
const { comandoUtilRapido } = require('./util_rapido');
const { gerenciarProfessor } = require('./professor_ia');
const { comandoAnalisarFig } = require('./analisar_fig');
const { comandoFortnitePt } = require('./fortnite_pt');
const { comandoBrawlTag } = require('./brawl_tag');
const config = require('../config');
const { comandosGeral } = require('./geral');
const { comandoMenuEnquete } = require('./menu_enquete');
const { comandosDiversao } = require('./diversao');
const { comandosGrupo } = require('./grupo');
const { comandosDono } = require('./dono');
const { comandosChavesIa } = require('./chaves_ia');
const { comandosTokens } = require('./tokens');
const { comandosExtras } = require('./extras');
const { comandosSuperPack } = require('./super_pack');
const { comandosJogosGrupo } = require('./jogos_grupo');
const { comandosBlocoB } = require('./bloco_b');
const { comandosBlocoC } = require('./bloco_c');
const { comandosDuolingo } = require('./duolingo');
const { comandosReconhecer } = require('./reconhecer');
const { comandosFigurinhas } = require('./figurinhas');
const { comandosEconomia } = require('./economia');
const { comandosJogosSangue } = require('./jogos_sangue');
const { comandosMercado } = require('./mercado');
const { comandosDownloads } = require('./downloads');
const { comandosBaixarLink } = require('./baixar_link');
const { comandosPlay } = require('./play');
const { comandoDoar } = require('./doar');
const { comandosDropsECruz } = require('./drops');
const { comandosDuelo } = require('./duelo');
const { comandosPesquisas } = require('./pesquisas');
const { comandoVinil } = require('./vinil');
const { comandosMemes } = require('./memes');
const { comandoEditorAudio } = require('./editoraudio');
const { comandoAtividade } = require('./atividade');
const { comandosModeracao } = require('./moderacao');
const { comandoOcultoRd } = require('./oculto');
const { comandoAfk } = require('./afk');
const { comandosSistema, lerConfig, salvarConfig } = require('./sistema');

const cmdsBrincadeiras = [
  'perfil', 'saldo', 'sangue', 'carteira', 'caraoucoroa', 'dadoaposta', 'apostadado', 'slots', 'cassino', 'cniquel', 'roletarussa', 'rr', 'tudoonada', 'blackjack', '21', 'bau', 'topricos', 'toprico', 'topnivel', 'ranknivel', 'diario', 'daily', 'caçar', 'cacar', 'trabalhar', 'apostar',
  'roubar', 'assaltar', 'saquear', 'aviator', 'morcego', 'ritual', 'escudo', 'proteger', 'curar', 'rank', 'top', 'mercado', 'loja', 'comprar', 'equipar', 'titulos', 'bolsa', 'mochila',
  'doar', 'transferir', 'emprestar', 'cruz', 'crucifixo', 'curar', 'libertar', 'daritem', 'doaritem', 'coletardrop', 'coletar',
  'apostacasada', 'duelo', 'aceitar', 'recusar', 'jogo',
  'dado', 'd6', 'gado', 'qi', 'sorte', 'fatos', 'verdade', 'desafio', 'morder', 'abracar', 'tapa', 'moeda', 'caraoucoroa', 'escolha', 'chance', 'ship', 'falar'
];

// Comandos exclusivos para Dono, Subdonos e VIPs
const cmdsVip = ['ia', 'grok', 'gemini', 'perguntar', 'ver', 'analisar', 'lerimg', 'ocr', 'resumir', 'corrigir', 'sinopse', 'historia', 'codigo', 'conselho', 'vinil', 'capa', 'capaaudio', 'bass', 'nightcore', 'slowed', 'esquilo', 'robo', 'reverso'];

async function executarCase(sock, msg, comando, args, texto, from, nomeUsuario, responder, reagir) {
  const _cfgTopo = lerConfig();
  if (!_cfgTopo.subdonos) _cfgTopo.subdonos = [];
  if (!_cfgTopo.vips) _cfgTopo.vips = [];
  if (!_cfgTopo.jogosSuspensos) _cfgTopo.jogosSuspensos = {};

  const _idUnico = resolverIdUsuario(msg, msg.key.participant || msg.key.remoteJid || "") || (msg.key.participant || msg.key.remoteJid || "");
  if (msg.key.participant) msg.key.participant = _idUnico;
  else msg.key.remoteJid = _idUnico;

  const _pnTopo = msg.key.participantAlt || msg.key.remoteJidAlt || "";
  const _isGrupoTopo = from.endsWith("@g.us");
  const _n1 = _idUnico.split(':')[0].split('@')[0].replace(/\D/g, ''); const _n2 = _pnTopo.split(':')[0].split('@')[0].replace(/\D/g, '');
  const _isDonoTopo = Boolean((config.numeroDono && (_n1 === config.numeroDono || _n2 === config.numeroDono)) || (config.lidDono && _n1 === config.lidDono) || msg.key.fromMe === true);
  const _isSubTopo = _cfgTopo.subdonos.includes(_idUnico);
  const _isVipTopo = _isDonoTopo || _isSubTopo || _cfgTopo.vips.includes(_idUnico);

  // Trava total de PV para nao-VIPs
  const _livrePvTopo = ["dono", "criador", "relatorio", "reportar", "bug", "sugestao", "meuid"];
  if (!_isGrupoTopo && !_isVipTopo && !_livrePvTopo.includes(comando) && !temSessaoPvJogo(_idUnico, msg)) {
    await reagir("💎");
    return responder("💎 *No privado (PV), o bot responde apenas ao Dono, Subdonos e VIPs!*\n👉 Use *" + config.prefixo + "dono* para falar com o criador.");
  }

  // Akinator pausado ate nova atualizacao
  if (comando === "akinator" || comando === "aki") {
    await reagir("🛠️");
    return responder("🛠️ *O jogo Akinator está temporariamente desativado para manutenção e atualização!*");
  }

  // Comando para suspender/liberar jogos especificos
  if (comando === "suspenderjogo" || comando === "liberarjogo") {
    if (!_isDonoTopo && !_isSubTopo) {
      await reagir("🚫");
      return responder("🚫 *Apenas Dono ou Subdonos podem suspender ou liberar jogos!*");
    }
    const jogoAlvo = (args[0] || "").toLowerCase().replace(/^\*/, "");
    if (!jogoAlvo) {
      const lista = Object.keys(_cfgTopo.jogosSuspensos).filter(k => _cfgTopo.jogosSuspensos[k]);
      return responder("🎮 *SUSPENSÃO DE JOGOS*\n• Usar: *" + config.prefixo + "suspenderjogo [comando]*\n• Liberar: *" + config.prefixo + "liberarjogo [comando]*\n• Suspensos agora: " + (lista.length ? lista.map(j => "*" + j).join(", ") : "_Nenhum_"));
    }
    if (comando === "suspenderjogo") {
      _cfgTopo.jogosSuspensos[jogoAlvo] = true;
      salvarCfgRapido(_cfgTopo);
      await reagir("⏸️");
      return responder("⏸️ *Jogo *" + jogoAlvo + " suspenso com sucesso!* Use *" + config.prefixo + "liberarjogo " + jogoAlvo + "* para reativar.");
    } else {
      delete _cfgTopo.jogosSuspensos[jogoAlvo];
      salvarCfgRapido(_cfgTopo);
      await reagir("▶️");
      return responder("▶️ *Jogo *" + jogoAlvo + " liberado novamente!*");
    }
  }

  if (_cfgTopo.jogosSuspensos[comando] && !_isDonoTopo) {
    await reagir("⏸️");
    return responder("⏸️ *O jogo *" + comando + " está temporariamente suspenso pela staff!*");
  }
  
  let _jaReagiu = false;
  const _origReagir = reagir;
  reagir = (em) => { _jaReagiu = true; _origReagir(em).catch(() => {}); return Promise.resolve(); };
  const _autoReagir = () => {
    if (_jaReagiu) return;
    _jaReagiu = true;
    let em = '🦇';
    if (/^(apostar|slots|rr|rrtudo|21|minas|masmorra|porta|escolherbau|bomba|corrida|loteria|bolao)/.test(comando)) em = '🎰';
    else if (/^(cla|territorios|dominar|rolardominio|saquearterritorio|guerra|aceitarguerra|guerrear|sabotar)/.test(comando)) em = '🏰';
    else if (/^(atacar|golpe|duelopvp|boss|atacarboss|habilidades|vida|senzu|torneio|defender)/.test(comando)) em = '⚔️';
    else if (/^(pescar|pesca|rankpesca)/.test(comando)) em = '🎣';
    else if (/^(pet|caixapet|listapets|equiparpet|evoluirpet|coletarpet|urubudopix)/.test(comando)) em = '🐾';
    else if (/^(loja|mercado|comprar|equipar|meustitulos|mochila|forjar|mercadonegro)/.test(comando)) em = '🛍️';
    else if (/^(menu|menu2|ajuda|card|perfil|saldo|extrato|rank)/.test(comando)) em = '🩸';
    else if (/^(termo|dueto|quarteto|quiz|rapido|detetive|anagrama|forca|velha)/.test(comando)) em = '🎮';
    _origReagir(em).catch(() => {});
  };

  
  const _remPun = msg.key.participant || msg.key.remoteJid || '';
  const _cfgPun = lerConfig();
  const _ehDonoPun = _remPun.includes(config.numeroDono) || (msg.key.participantAlt || '').includes(config.numeroDono) || _remPun.includes(config.lidDono) || msg.key.fromMe === true;
  const _ehSubPun = (_cfgPun.subdonos || []).includes(_remPun);
  if ((comando === "backup" || comando === "salvar") && _ehDonoPun) { forcarBackupAgora(); return responder("💾 *Backup manual concluído!* Cache salvo em usuarios.json, config_ativa.json e usuarios_backup.json."); }
  if (comando === "sangria") { return await comandoSangria({ sock, from, remetente: _remPun, args, isDono: _ehDonoPun, isSubdono: _ehSubPun, responder }); }
  if (from.endsWith("@g.us") && _cfgPun.sangrias?.[from]?.ativo) { comandoSangria({ sock, from, remetente: _remPun, args: ["_reg"], isDono: true, isSubdono: true, responder: () => {} }).catch(() => {}); }
  if (await comandoAntiMarcacaoComunicado({ sock, from, remetente: _remPun, msg, comando, args: typeof args !== "undefined" ? args : [], texto: typeof texto !== "undefined" ? texto : "", isDono: _ehDonoPun, isSubdono: _ehSubPun, responder, reagir })) { _autoReagir(); return true; }
  if (verificarPunicaoAtiva(_remPun, _ehDonoPun, _ehSubPun)) return;
  if (await verificarAntiMarcacao(sock, msg, from, _idUnico, _isDonoTopo, _isSubTopo)) return;
  if (await comandoSubdonoPunicao({ sock, from, remetente: _remPun, msg, comando, args: typeof args !== 'undefined' ? args : [], isDono: _ehDonoPun, isSubdono: _ehSubPun, responder, reagir })) { _autoReagir(); return; }

  const _cmdsMidiaPv = [
    's','sticker','fig','figurinha','f','toimg','togif','tovideo','roubarfig','rename','attp','ttp','qc','brat',
    'play','play2','playvid','playvideo','musica','video','mp3','mp4','ytmp3','ytmp4','tiktok','tt','insta','ig','fb','kwai','pinterest','baixar','dl',
    'bass','nightcore','slowed','esquilo','robo','reverso','estourar','grave','vinil','capa','capaaudio','audiosticker'
  ];
  try {
    const _cfgPv = lerConfig();
    const _remPv = msg.key.participant || msg.key.remoteJid || '';
    const _pnPv = msg.key.participantAlt || msg.key.remoteJidAlt || '';
    const _pvAtivo = Boolean(_cfgPv.pv?.[_remPv] || (_pnPv && _cfgPv.pv?.[_pnPv]));
    if (from.endsWith('@g.us') && _pvAtivo && _cmdsMidiaPv.includes(comando)) {
      const _destinoPv = (_pnPv && _pnPv.includes('@s.whatsapp.net')) ? _pnPv : _remPv;
      const _origSend = sock.sendMessage.bind(sock);
      sock = new Proxy(sock, {
        get(target, prop) {
          if (prop === 'sendMessage') {
            return async (jid, content, options) => {
              const ehMidia = content && (content.image || content.video || content.audio || content.sticker || content.document);
              if (jid === from && ehMidia) {
                return _origSend(_destinoPv, content);
              }
              return _origSend(jid, content, options);
            };
          }
          return typeof target[prop] === 'function' ? target[prop].bind(target) : target[prop];
        }
      });
    }
  } catch {}
  
    const _cmdsSangueBrinc = [
    'perfil','saldo','sangue','extrato','patrimonio','rank','top','diario','daily','streak','presenca','roleta','taro','oraculo',
    'cacar','caçar','pescar','pesca','bau','passe','resgatarpasse','conquistas','medalhas','missoes','resgatarmissoes','resgatarcodigo',
    'profissao','escolherprof','trabalharprof','cofre','guardar','sacarcofre','investir','resgatar','doar','transferir','vaquinha','contribuir','sacarvaquinha',
    'emprestar','aceitaremprestimo','pagaremprestimo','dividas','roubar','assaltar','saquear','assaltobanco','entrarassalto',
    'bolsa','compraracao','venderacao','leilao','lance','cla','rankcla','guerra','sabotar','territorios','dominar','coletarterritorio',
    'listapets','caixapet','pet','equiparpet','evoluirpet','desbloquearslot','coletarpet','luacheiapet','urubudopix',
    'vida','hp','meustatus','senzu','curar','habilidades','habs','comprarhab','atacar','usarhab','boss','atacarboss',
    'duelopvp','aceitarpvp','golpe','rankpvp','torneio','entrartorneio','recompensa','procurados',
    'apostar','rr','roletarussa','rrtudo','slots','cassino','cniquel','loteria','21','blackjack','pedir','parar',
    'minas','cavar','sacarminas','masmorra','bomba','corrida','bolao','votarbolao','encerrarbolao','casada','rolar','duelomoedas','d10',
    'loja','mercado','comprar','equipar','mochila','forjar','mercadonegro','comprarsombrio',
    'cruz','crucifixo','terco','espelho','tomo','libertar','amaldicoar','purificar','biblia',
    'termo','dueto','quarteto','termoajuda','quiz','rapido','detetive','acusar','anagrama','palavra','desafio','resp',
    'casar','aceitarcasamento','casal','divorcio','sorteio','entrarsorteio','drop','pegar'
  ];
  if (from.endsWith('@g.us') && _cmdsSangueBrinc.includes(comando)) {
    try {
      const _cfgBr = _cfgTopo;
      const _brOff = _cfgBr?.grupos?.[from]?.brincadeiras === false || _cfgBr?.brincadeiras === false;
      if (_brOff) {
        return responder('🚫 *O modo Brincadeiras & Sangue está desativado neste grupo!*\n👉 Um admin pode ativar com *' + config.prefixo + 'brincadeiras on*.');
      }
    } catch {}
  }

  const _cmdsLivresSelo = ["menu","menu2","ajuda","perfil","saldo","extrato","libertar","purificar","senzu","vida","hp","dono","relatorio","allium","cd","tempos"];
  if (!_cmdsLivresSelo.includes(comando)) {
    try {
      const _uDb = lerDbRapido();
      const _rem = msg.key.participant || msg.key.remoteJid || "";
      const _u = _uDb[_rem];
      if (_u && _u.seladoAte && Date.now() < _u.seladoAte) {
        const _s = Math.ceil((_u.seladoAte - Date.now()) / 1000);
        await reagir("✝️");
        return responder("✝️ *VOCÊ ESTÁ SELADO POR UMA CRUZ/TERÇO!*\nAções e apostas bloqueadas por *" + _s + "s*.\n💧 Peça *" + config.prefixo + "libertar @você*!");
      }
    } catch {}
  }

  if (await comandoLetraPro({ msg, comando, texto: typeof texto !== "undefined" ? texto : "", responder, reagir })) { _autoReagir(); return true; }
  if (await comandoNovidadesPack({ sock, from, remetente: (msg.key.participant || msg.key.remoteJid || ""), msg, comando, responder, reagir })) { _autoReagir(); return true; }
  if (await comandoPrevisaoHoje({ msg, comando, texto: typeof texto !== "undefined" ? texto : "", responder, reagir })) { _autoReagir(); return true; }
    if (await comandoLivrosBusca({ sock, from, msg, comando, texto: typeof texto !== "undefined" ? texto : "", responder, reagir })) { _autoReagir(); return true; }
  // PLAY_PRIORIDADE
  if (await comandosPlay(sock, msg, comando, typeof texto !== "undefined" ? texto : "", from, msg.key.participant || msg.key.remoteJid || from, responder, reagir)) { _autoReagir(); return true; }
  const _remCC = msg.key.participant || msg.key.remoteJid || "";
  if (await comandoContasCorreio({ sock, from, remetente: _remCC, msg, comando, args: typeof args !== "undefined" ? args : [], texto: typeof texto !== "undefined" ? texto : "", responder, reagir })) { _autoReagir(); return true; }
  if (await comandoExtrasIneditos({ sock, from, remetente: _remCC, msg, comando, responder, reagir })) { _autoReagir(); return true; }
  if (await comandoNovasIdeias({ sock, from, remetente: (msg.key.participant || msg.key.remoteJid || ""), msg, comando, args: typeof args !== "undefined" ? args : [], responder })) { _autoReagir(); return true; }
  const _remCA = msg.key.participant || msg.key.remoteJid || "";
  if (await comandoProfMercadoNegro({ sock, from, remetente: _remCA, msg, comando, args: typeof args !== "undefined" ? args : [], responder })) { _autoReagir(); return true; }
  if (await comandoClasTerritorios({ sock, from, remetente: _remCA, msg, comando, args: typeof args !== "undefined" ? args : [], responder })) { _autoReagir(); return true; }
  if (await comandoClasExpansao({ sock, from, remetente: _remCA, msg, comando, args: typeof args !== "undefined" ? args : [], responder })) { _autoReagir(); return true; }
  if (await comandoClasAcoes({ sock, from, remetente: _remCA, msg, comando, args: typeof args !== "undefined" ? args : [], responder })) { _autoReagir(); return true; }
  if (await comandoBlackjackPro({ from, remetente: _remCA, msg, comando, args: typeof args !== "undefined" ? args : [], responder })) { _autoReagir(); return true; }
  if (await comandoMinasMissoes({ from, remetente: (msg.key.participant || msg.key.remoteJid || ""), msg, comando, args: typeof args !== "undefined" ? args : [], responder })) { _autoReagir(); return true; }
  if (await comandoPetForja({ from, remetente: (msg.key.participant || msg.key.remoteJid || ""), msg, comando, args: typeof args !== "undefined" ? args : [], responder })) { _autoReagir(); return true; }
  if (await comandoPrestigioCd({ remetente: _remPun, msg, comando, args: typeof args !== "undefined" ? args : [], isDono: _ehDonoPun, isSubdono: _ehSubPun, responder })) { _autoReagir(); return true; }
  if (await comandoAlliumHelper({ msg, comando, responder, reagir })) { _autoReagir(); return true; }
  const _remCmb = msg.key.participant || msg.key.remoteJid || "";
  if (await comandoGolpesVisuais({ sock, from, remetente: _remCmb, msg, comando, args: typeof args !== "undefined" ? args : [], responder, reagir })) { _autoReagir(); return true; }
  if (await comandoCombateAnime({ sock, from, remetente: _remCmb, msg, comando, args: typeof args !== "undefined" ? args : [], responder })) { _autoReagir(); return true; }
  try {
    const _dbCmb = lerDb();
    if (_dbCmb[_remCmb]) {
      syncStatusCombate(_dbCmb[_remCmb]);
      salvarDb(_dbCmb);
      if (_dbCmb[_remCmb].nocauteAte > Date.now() && !['menu','ajuda','vida','hp','meustatus','senzu','curar','saldo','perfil'].includes(comando)) {
        const _mNoc = Math.ceil((_dbCmb[_remCmb].nocauteAte - Date.now()) / 60000);
        return responder('💀 *VOCÊ ESTÁ NOCAUTEADO (0 HP)!* Não pode fazer nada por *' + _mNoc + ' min* (ou use *senzu* para reviver agora).');
      }
      if (_dbCmb[_remCmb].atordoadoAte > Date.now() && !['menu','ajuda','vida','hp','meustatus','senzu'].includes(comando)) {
        return responder('⛩️ *PARALISADO PELO SANTUÁRIO MALEVOLENTE!* Aguarde alguns instantes para agir.');
      }
    }
  } catch {}
  const _remTB = msg.key.participant || msg.key.remoteJid || "";
  if (await comandoUtilRapido({ sock, from, msg, comando, responder, reagir })) { _autoReagir(); return true; }
  if (await comandoAdivinharNum({ sock, from, comando, responder })) { _autoReagir(); return true; }
  if (await comandoBandeiraQuemDisse({ sock, from, comando, responder })) { _autoReagir(); return true; }
  if (await comandoVelhaForcaBomba({ sock, from, remetente: _remTB, msg, comando, args: typeof args !== "undefined" ? args : [], responder })) { _autoReagir(); return true; }
  if (await comandoJogosSigiloPv({ sock, from, remetente: _remTB, msg, comando, args: typeof args !== "undefined" ? args : [], responder })) { _autoReagir(); return true; }
  if (await comandoTermoJogo({ sock, from, remetente: _remTB, msg, comando, args: typeof args !== "undefined" ? args : [], responder })) { _autoReagir(); return true; }
  const _remBAC = msg.key.participant || msg.key.remoteJid || "";
  if (await comandoBossCasamento({ sock, from, remetente: _remBAC, msg, comando, args: typeof args !== "undefined" ? args : [], responder })) { _autoReagir(); return true; }
  if (await comandoArenaPvp({ sock, from, remetente: _remBAC, msg, comando, args: typeof args !== "undefined" ? args : [], responder })) { _autoReagir(); return true; }
  const _remEG = msg.key.participant || msg.key.remoteJid || "";
  if (await comandoEventosGrupo({ sock, from, remetente: _remEG, msg, comando, args: typeof args !== "undefined" ? args : [], responder })) { _autoReagir(); return true; }
  const _remCL = msg.key.participant || msg.key.remoteJid || "";
  if (await comandoConquistasLoteria({ sock, from, remetente: _remCL, msg, comando, args: typeof args !== "undefined" ? args : [], responder })) { _autoReagir(); return true; }
  const _remTB2 = msg.key.participant || msg.key.remoteJid || "";
  if (await comandoTorneioBounty({ sock, from, remetente: _remTB2, msg, comando, args: typeof args !== "undefined" ? args : [], responder })) { _autoReagir(); return true; }
  const _remCR = msg.key.participant || msg.key.remoteJid || "";
  if (await comandoCofreRoleta({ sock, from, remetente: _remCR, msg, comando, args: typeof args !== "undefined" ? args : [], responder })) { _autoReagir(); return true; }
  const _remPD = msg.key.participant || msg.key.remoteJid || "";
  if (await comandoPasseDetetive({ sock, from, remetente: _remPD, msg, comando, args: typeof args !== "undefined" ? args : [], responder })) { _autoReagir(); return true; }
  const _remTV = msg.key.participant || msg.key.remoteJid || "";
  if (await comandoTaroVaquinha({ sock, from, remetente: _remTV, msg, comando, args: typeof args !== "undefined" ? args : [], responder })) { _autoReagir(); return true; }
  const _remMB = msg.key.participant || msg.key.remoteJid || "";
  if (await comandoMaldicaoBolao({ sock, from, remetente: _remMB, msg, comando, args: typeof args !== "undefined" ? args : [], responder })) { _autoReagir(); return true; }
  const _remAS = msg.key.participant || msg.key.remoteJid || "";
  if (await comandoArtefatosSagrados({ sock, from, remetente: _remAS, msg, comando, args: typeof args !== "undefined" ? args : [], responder })) { _autoReagir(); return true; }
  const _remPS = msg.key.participant || msg.key.remoteJid || "";
  if (await comandoAnagramaPro({ sock, from, remetente: _remPS, msg, comando, args: typeof args !== "undefined" ? args : [], responder })) { _autoReagir(); return true; }
  if (await comandoConquistasTitulos({ remetente: _remPS, msg, comando, responder })) { _autoReagir(); return true; }
  if (await comandoPescaLoja({ sock, from, remetente: _remPS, msg, comando, args: typeof args !== "undefined" ? args : [], responder })) { _autoReagir(); return true; }
  if (await comandoPescaSorteio({ sock, from, remetente: _remPS, msg, comando, args: typeof args !== "undefined" ? args : [], responder })) { _autoReagir(); return true; }
  const _remIR = msg.key.participant || msg.key.remoteJid || "";
  const _remVSE = msg.key.participant || msg.key.remoteJid || "";
  const _remNU2 = msg.key.participant || msg.key.remoteJid || "";
  if (await comandoNovidadesUteis2({ sock, from, remetente: _remNU2, msg, comando, args: typeof args !== "undefined" ? args : [], responder, reagir })) { _autoReagir(); return true; }
  if (await comandoVisualSpotifyEnquete({ sock, from, remetente: _remVSE, msg, comando, responder, reagir })) { _autoReagir(); return true; }
  if (await comandoIneditosReais({ sock, from, remetente: _remIR, msg, comando, args: typeof args !== "undefined" ? args : [], responder, reagir })) { _autoReagir(); return true; }
  if (await comandoMenusCompletos({ sock, from, remetente: (msg.key.participant || msg.key.remoteJid || ""), msg, comando, responder })) { _autoReagir(); return true; }
  if (await comandoDuelosPvp({ sock, from, remetente: (msg.key.participant || msg.key.remoteJid || ""), msg, comando, args: typeof args !== "undefined" ? args : [], responder })) { _autoReagir(); return true; }
  if (await comandoCassinoPro({ sock, from, remetente: (msg.key.participant || msg.key.remoteJid || ""), msg, comando, args: typeof args !== "undefined" ? args : [], responder })) { _autoReagir(); return true; }
  if (await comandoInvestLeilao({ sock, from, remetente: (msg.key.participant || msg.key.remoteJid || ""), msg, comando, args: typeof args !== "undefined" ? args : [], responder })) { _autoReagir(); return true; }
  if (await comandoCatboxCompactar({ sock, from, msg, comando, responder, reagir })) { _autoReagir(); return true; }
  if (await comandoMecanicasExtras({ sock, from, remetente: (msg.key.participant || msg.key.remoteJid || ""), msg, comando, args: typeof args !== "undefined" ? args : [], responder, reagir })) { _autoReagir(); return true; }
  if (await comandoNovidadesPack({ sock, from, remetente: (msg.key.participant || msg.key.remoteJid || ""), msg, comando, responder, reagir })) { _autoReagir(); return true; }
  if (await comandoPublicosNovos({ sock, from, msg, comando, responder, reagir })) { _autoReagir(); return true; }
  if (await comandoIaVipNovos({ sock, from, remetente: (msg.key.participant || msg.key.remoteJid || ""), msg, comando, responder, reagir })) { _autoReagir(); return true; }
  if (await comandoVipPlus({ sock, from, remetente: (msg.key.participant || msg.key.remoteJid || ""), msg, comando, responder, reagir })) { _autoReagir(); return true; }
  if (await comandoBrawlTag({ sock, from, msg, comando, consulta: typeof texto !== "undefined" ? texto : "", responder, reagir })) { _autoReagir(); return true; }
  if (await comandoFortnitePt({ sock, from, msg, comando, consulta: typeof texto !== "undefined" ? texto : "", responder, reagir })) { _autoReagir(); return true; }
  if (await comandoAnalisarFig({ sock, from, msg, comando, responder, reagir })) { _autoReagir(); return true; }
    if (await gerenciarProfessor({ sock, from, remetente: (msg.key.participant || msg.key.remoteJid || ""), msg, comando, consulta: typeof texto !== "undefined" ? texto : "", responder, reagir })) { _autoReagir(); return true; }
  const remetente = msg.key.participant || msg.key.remoteJid;
  const senderPn = msg.key.participantAlt || msg.key.remoteJidAlt || '';
  const isGrupo = from.endsWith('@g.us');
  const cfg = lerConfig();
  if (!cfg.subdonos) cfg.subdonos = [];
  if (!cfg.vips) cfg.vips = [];
  if (!cfg.brincadeiras) cfg.brincadeiras = {};

  const isDono = remetente.includes(config.numeroDono) || senderPn.includes(config.numeroDono) || remetente.includes(config.lidDono) || nomeUsuario === config.nomeDono;
  const isSubdono = cfg.subdonos.includes(remetente);
  const isVip = isDono || isSubdono || cfg.vips.includes(remetente);


  const cmdsStaffGrupo = ['bemvindo', 'marcar', 'abrir', 'fechar', 'ban', 'promover', 'rebaixar', 'mute', 'silenciar', 'desmute', 'brincadeiras'];
  const cmdsExigemBotAdm = ['abrir', 'fechar', 'ban', 'promover', 'rebaixar', 'mute', 'silenciar', 'desmute'];

  if (isGrupo && cmdsStaffGrupo.includes(comando)) {
    let isUserAdm = false;
    let isBotAdm = false;
    try {
      const meta = await sock.groupMetadata(from);
      const botNum = (sock.user?.id || '').split(':')[0].split('@')[0];
      const botLid = (sock.user?.lid || '').split(':')[0].split('@')[0];
      const remNum = remetente.split(':')[0].split('@')[0];
      const pnNum = senderPn.split(':')[0].split('@')[0];

      for (const p of meta.participants) {
        const ehAdm = p.admin === 'admin' || p.admin === 'superadmin';
        if (!ehAdm) continue;
        const pId = (p.id || '').split(':')[0].split('@')[0];
        const pPn = (p.phoneNumber || '').split(':')[0].split('@')[0];
        if ([remNum, pnNum].filter(Boolean).some(n => n === pId || n === pPn)) isUserAdm = true;
        if ([botNum, botLid].filter(Boolean).some(n => n === pId || n === pPn)) isBotAdm = true;
      }
    } catch {}

    if (!isUserAdm && !isDono && !isSubdono) {
      await reagir('🚫');
      return responder('🚫 *Apenas administradores do grupo ou o Criador podem usar funções de staff!*');
    }
    if (cmdsExigemBotAdm.includes(comando) && !isBotAdm) {
      await reagir('❌');
      return responder('❌ *Eu não sou administrador deste grupo para executar funções de staff!* Promova-me a ADM primeiro.');
    }
  }

  if (comando === 'brincadeiras') {
    if (!isGrupo) return responder('🩸 No privado as brincadeiras já ficam sempre ativas!');
    if (args[0] === '1') {
      cfg.brincadeiras[from] = true;
      salvarConfig(cfg);
      await reagir('🧄');
      return responder('🦇 *Modo Brincadeiras & Drops ATIVADO* neste grupo!');
    } else if (args[0] === '0') {
      cfg.brincadeiras[from] = false;
      salvarConfig(cfg);
      await reagir('🧄');
      return responder('⚰️ *Modo Brincadeiras & Drops DESATIVADO* neste grupo!');
    }
    return responder('Use *' + config.prefixo + 'brincadeiras 1* ou *' + config.prefixo + 'brincadeiras 0*.');
  }

  if (comando === 'addsubdono' && isDono) {
    const ctx = msg.message?.extendedTextMessage?.contextInfo;
    const alvo = ctx?.mentionedJid?.[0] || ctx?.participant;
    if (!alvo) return responder('❌ Marque ou responda quem será Subdono!');
    if (!cfg.subdonos.includes(alvo)) cfg.subdonos.push(alvo);
    salvarConfig(cfg);
    await reagir('🧄');
    return responder('🛡️ *Novo Subdono registrado permanentemente!*');
  }

  const livreNoPv = ['dono', 'criador', 'relatorio', 'reportar', 'bug', 'sugestao', 'meuid'];
  if (!isGrupo && !isVip && !livreNoPv.includes(comando)) {
    await reagir('💎');
    return responder('💎 *No privado (PV), o bot responde apenas ao Dono, Subdonos e VIPs!*\n👉 Use *' + config.prefixo + 'dono* para falar com o criador.');
  }

  if (cmdsVip.includes(comando) && !isVip) {
    await reagir('💎');
    return responder('💎 *Comando exclusivo para VIPs, Subdonos e Dono!* Peça ao criador para ativar seu VIP.');
  }

  if (isGrupo && cmdsBrincadeiras.includes(comando) && !cfg.brincadeiras[from]) {
    await reagir('🔒');
    return responder('🔒 As brincadeiras estão desativadas neste grupo. Um admin pode ativar com *' + config.prefixo + 'brincadeiras 1*.');
  }

  if (await comandoOcultoRd(sock, msg, comando, args, isDono, isSubdono, responder, reagir)) return;
  if (await comandosModeracao(sock, msg, comando, args, texto, from, remetente, isDono, isSubdono, responder, reagir)) return;
  if (await comandoAfk(sock, msg, comando, texto, from, remetente, nomeUsuario, responder, reagir, isDono, isSubdono)) return;
  if (await comandosDropsECruz(sock, msg, comando, args, from, remetente, nomeUsuario, responder, reagir)) return;
  if (await comandosDuelo(sock, msg, comando, args, from, remetente, responder, reagir)) return;
  if (await comandosPesquisas(sock, msg, comando, texto, from, responder, reagir)) return;
  if (await comandoVinil(sock, msg, comando, from, responder, reagir)) return;
  if (await comandosMemes(sock, msg, comando, texto, from, responder, reagir)) return;
  if (await comandoEditorAudio(sock, msg, comando, from, responder, reagir)) return;
  if (await comandoAtividade(sock, msg, comando, args, from, remetente, isDono, isSubdono, responder, reagir)) return;
  if (await comandosSistema(sock, msg, comando, args, texto, from, remetente, responder, reagir)) return;
  if (await comandoMenuEnquete(sock, msg, comando, args, from, responder, reagir)) return;
  if (await comandosGeral(sock, msg, comando, args, texto, from, remetente, isDono, isSubdono, nomeUsuario, responder, reagir)) return;
  if (await comandosFigurinhas(sock, msg, comando, args, texto, from, remetente, responder, reagir)) return;
  if (await comandosBaixarLink(sock, msg, comando, texto, from, remetente, responder, reagir)) return;
  if (await comandosDownloads(sock, msg, comando, args, texto, from, remetente, responder, reagir)) return;
  if (await comandosPlay(sock, msg, comando, texto, from, remetente, responder, reagir)) return;
  if (await comandosJogosSangue(sock, msg, comando, args, from, remetente, nomeUsuario, responder, reagir)) return;
  const _remRel = msg.key.participant || msg.key.remoteJid || "";
  let _saldoAntesRel = 0;
  try { _saldoAntesRel = lerDbRapido()[_remRel]?.sangue || 0; } catch {}
  if (await aplicarReliquiasAntes({ sock, from, remetente: _remRel, msg, comando, responder })) { _autoReagir(); return true; }
  const _resEco = await comandosEconomia(sock, msg, comando, args, texto, from, remetente, nomeUsuario, responder, reagir);
  if (_resEco) { aplicarReliquiasDepois(_remRel, _saldoAntesRel); return; }
  if (await comandosMercado(sock, msg, comando, args, texto, from, remetente, nomeUsuario, responder, reagir)) return;
  if (await comandoDoar(sock, msg, comando, args, from, remetente, responder, reagir)) return;
    if (await comandosDiversao(sock, msg, comando, args, texto, from, nomeUsuario, responder, reagir)) return;
  if (await comandosGrupo(sock, msg, comando, args, texto, from, nomeUsuario, responder, reagir)) return;
  if (await comandosReconhecer(sock, msg, comando, texto, from, responder, reagir)) return;
  if (await comandosDuolingo(sock, msg, comando, args, texto, from, remetente, responder, reagir)) return;
  if (await comandosBlocoC(sock, msg, comando, args, texto, from, remetente, responder, reagir)) return;
  if (await comandosBlocoB(sock, msg, comando, args, texto, from, responder, reagir)) return;
  if (await comandosJogosGrupo(sock, msg, comando, args, texto, from, remetente, responder, reagir)) return;
  if (await comandosSuperPack(sock, msg, comando, args, texto, from, remetente, responder, reagir)) return;
  if (await comandosExtras(sock, msg, comando, args, texto, from, remetente, isDono, isSubdono, responder, reagir)) return;
  if (await comandosTokens(sock, msg, comando, args, from, isDono, responder, reagir)) return;
  if (await comandosChavesIa(comando, args, isDono, responder, reagir)) return;
  if (await comandosDono(sock, msg, comando, args, texto, from, remetente, nomeUsuario, isDono, isVip, responder, reagir)) return;
}

module.exports = { executarCase };
