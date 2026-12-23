const fs = require('fs');
let as = fs.readFileSync('casos/artefatos_sagrados.js', 'utf8');

// 1. Corrige *tomo para zerar TODOS os cooldowns do jogador!
const novoTomo = `  // 2. *tomo — Zera imediatamente todos os cooldowns do jogador!
  if (comando === 'tomo') {
    if ((u.tomos || 0) <= 0) {
      if ((u.sangue || 0) < precos.tomo) {
        return responder('📕 Você não tem *Tomo Sombrio* na mochila (custa *' + fmtNum(precos.tomo) + ' 🩸* para usar direto).');
      }
      u.sangue -= precos.tomo;
    } else {
      u.tomos -= 1;
    }
    u.ultimoDiario = 0;
    u.ultimaCaca = 0;
    u.ultimoRoubo = 0;
    u.ultimoAssalto = 0;
    u.ultimoBau = 0;
    u.ultimoTrabProf = 0;
    u.ultimaRoleta6h = 0;
    u.ultimoTaro = 0;
    u.ultimaSabotagem = 0;
    salvarDb(db);
    return responder('📕🔥 *TOMO SOMBRIO INVOCADO!*\\nTodos os seus tempos de espera (*cooldowns*) foram zerados na hora!');
  }`;

as = as.replace(/\/\/ 2\. \*tomo[\s\S]*?return responder\('📕🔥 \*TOMO SOMBRIO INVOCADO!\*[\s\S]*?\);\n  \}/, novoTomo);

// 2. Corrige *terco para selar por 1 hora (60 min) acumulando tempo, sem tirar sangue!
as = as.replace(
  "const drenado = Math.floor((db[alvo].sangue || 0) * 0.05);\n        db[alvo].sangue = Math.max(0, (db[alvo].sangue || 0) - drenado);\n        db[alvo].seladoAte = Date.now() + 15 * 60000;\n        u.sangue = (u.sangue || 0) + drenado;",
  "const baseTempo = Math.max(Date.now(), db[alvo].seladoAte || 0);\n        db[alvo].seladoAte = baseTempo + 60 * 60000;"
);

as = as.replace(
  "sela o alvo por *15 minutos* e drena *5%* do sangue da carteira dele para você!",
  "sela o alvo por *1 hora (60 min)* acumulativos contra tudo que envolva sangue!"
);

as = as.replace(
  "Use *' + p + 'terco @usuario* para selar por 15 min e drenar 5% do sangue!",
  "Use *' + p + 'terco @usuario* para selar por 1 hora (acumulativo)!"
);

as = as.replace(
  "selou @' + alvo.split('@')[0] + ' por *15 minutos* contra apostas/jogos e drenou *+' + fmtNum(drenado) + ' 🩸*!",
  "selou @' + alvo.split('@')[0] + ' por *+1 hora (60 min)* contra qualquer comando que envolva sangue!"
);

// 3. Espelho de Obsidiana também acumula tempo ao refletir
as = as.replace(
  "u.seladoAte = Date.now() + 10 * 60000;",
  "u.seladoAte = Math.max(Date.now(), u.seladoAte || 0) + 15 * 60000;"
);

fs.writeFileSync('casos/artefatos_sagrados.js', as);
