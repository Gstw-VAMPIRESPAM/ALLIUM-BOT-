const fs = require('fs');

// 1. Trava ia_extras.js para exigir VIP/Dono
let iaEx = fs.readFileSync('casos/ia_extras.js', 'utf8');
if (!iaEx.includes('ehVipOuDono')) {
  iaEx = "const { ehVipOuDono } = require('./ia_vip_novos');\n" + iaEx;
  iaEx = iaEx.replace(
    'async function comandoIaExtras({ sock, from, msg, comando, responder, reagir }) {',
    'async function comandoIaExtras({ sock, from, remetente, msg, comando, responder, reagir }) {'
  );
  iaEx = iaEx.replace(
    'if (!cmds.includes(comando)) return false;',
    'if (!cmds.includes(comando)) return false;\n  if (!ehVipOuDono((remetente || from).split(":")[0])) return responder("👑 *Comando de IA Exclusivo VIP!*\\nTodos os comandos que usam Inteligência Artificial são exclusivos para membros *VIP*.");'
  );
  fs.writeFileSync('casos/ia_extras.js', iaEx);
}

// 2. Trava idiomas_pro.js para exigir VIP/Dono
let idP = fs.readFileSync('casos/idiomas_pro.js', 'utf8');
if (!idP.includes('ehVipOuDono')) {
  idP = "const { ehVipOuDono } = require('./ia_vip_novos');\n" + idP;
  idP = idP.replace(
    'async function comandoIdiomasPro({ sock, from, msg, comando, responder, reagir }) {',
    'async function comandoIdiomasPro({ sock, from, remetente, msg, comando, responder, reagir }) {'
  );
  idP = idP.replace(
    'if (!cmds.includes(comando)) return false;',
    'if (!cmds.includes(comando)) return false;\n  if (!ehVipOuDono((remetente || from).split(":")[0])) return responder("👑 *Recurso de Idiomas com IA Exclusivo VIP!*\\nDisponível apenas para membros *VIP*.");'
  );
  fs.writeFileSync('casos/idiomas_pro.js', idP);
}

// 3. Conecta ia_vip_novos e publicos_novos em casos/index.js
let ci = fs.readFileSync('casos/index.js', 'utf8');
if (!ci.includes('ia_vip_novos')) {
  ci = "const { comandoIaVipNovos } = require('./ia_vip_novos');\nconst { comandoPublicosNovos } = require('./publicos_novos');\n" + ci;
  ci = ci.replace(
    'if (await comandoIaExtras({ sock, from, msg, comando, responder, reagir })) return true;',
    'if (await comandoIaExtras({ sock, from, remetente: (msg.key.participant || msg.key.remoteJid || ""), msg, comando, responder, reagir })) return true;\n  if (await comandoIaVipNovos({ sock, from, remetente: (msg.key.participant || msg.key.remoteJid || ""), msg, comando, responder, reagir })) return true;\n  if (await comandoPublicosNovos({ sock, from, msg, comando, responder, reagir })) return true;'
  );
  ci = ci.replace(
    'if (await comandoIdiomasPro({ sock, from, msg, comando, responder, reagir })) return true;',
    'if (await comandoIdiomasPro({ sock, from, remetente: (msg.key.participant || msg.key.remoteJid || ""), msg, comando, responder, reagir })) return true;'
  );
  fs.writeFileSync('casos/index.js', ci);
}

// 4. Atualiza menus_completos.js separando Público vs IA VIP
let mc = fs.readFileSync('casos/menus_completos.js', 'utf8');
mc = mc.replace(
  '• *${p}clima [cidade]* | *${p}cep [num]* | *${p}qr [texto]*',
  '• *${p}anime [nome]* | *${p}pokemon [nome]* | *${p}faltam [DD/MM]* | *${p}fato*\n      • *${p}clima [cidade]* | *${p}cep [num]* | *${p}qr [texto]*'
);
mc = mc.replace(
  '⚡ *Vantagens Passivas:*',
  '📸 *${p}legenda* (marque foto) — Cria 3 legendas com IA\n      👁️ *${p}analisarimg [pergunta]* (marque foto) — IA lê e analisa a imagem\n      💡 *${p}ideia [tema]* | 🧭 *${p}conselho [situação]* | 📖 *${p}historia [tema]*\n      🌐 *${p}traduzir* | 📋 *${p}resumir* | ✍️ *${p}corrigir* | 🎙️ *${p}transcrever* | 💡 *${p}explicar*\n      🗣️ *${p}pronuncia* | 📖 *${p}vocabulario* | 💬 *${p}dialogo* | 📐 *${p}gramatica*\n\n      ⚡ *Vantagens Passivas:*'
);
fs.writeFileSync('casos/menus_completos.js', mc);
