const fs = require('fs');
const { execFileSync } = require('child_process');

// 1. Escudo global contra quedas por erro em comandos
process.on('uncaughtException', (err) => console.error('\x1b[38;5;197m🛡️ [ESCUDO] Erro capturado:\x1b[0m', err?.message || err));
process.on('unhandledRejection', (err) => console.error('\x1b[38;5;197m🛡️ [ESCUDO] Promessa falhou:\x1b[0m', err?.message || err));

// 2. Validar sintaxe e exports de TODOS os modulos antes de abrir o WhatsApp
execFileSync('node', ['-c', 'index.js']);
for (const f of fs.readdirSync('casos')) {
  if (!f.endsWith('.js')) continue;
  execFileSync('node', ['-c', 'casos/' + f]);
  const mod = require('./casos/' + f);
  if (!mod || (typeof mod === 'object' && Object.keys(mod).length === 0)) {
    throw new Error('Export vazio em casos/' + f);
  }
}
console.log('\x1b[38;5;141m🛡️ [BLINDAGEM OK] Todos os módulos validados! Iniciando Allium...\x1b[0m');
require('./index.js');