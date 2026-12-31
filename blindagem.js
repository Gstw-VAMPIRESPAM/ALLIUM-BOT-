const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

process.on('uncaughtException', (err) => console.error('\x1b[38;5;197m🛡️ [ESCUDO] Erro:\x1b[0m', err?.message || err));
process.on('unhandledRejection', (err) => console.error('\x1b[38;5;197m🛡️ [ESCUDO] Promessa:\x1b[0m', err?.message || err));

// Faxina de temporarios antigos em ./dados
try {
  for (const f of fs.readdirSync('dados')) {
    if (/^(tmp_|gartic_|probe_|cb_|cmp_|wf_|story_|prof_|duo_|ed_|vin_|play_|vid_|dl_|cap_|int_|meme_|idtts_|vipvoz_|vipia_|idp_|gem_|ltr_|st_)/.test(f)) {
      fs.unlinkSync(path.join('dados', f));
    }
  }
} catch {}

execFileSync('node', ['-c', 'index.js']);
for (const f of fs.readdirSync('casos')) {
  if (!f.endsWith('.js')) continue;
  execFileSync('node', ['-c', 'casos/' + f]);
  const mod = require('./casos/' + f);
  if (!mod || (typeof mod === 'object' && Object.keys(mod).length === 0)) throw new Error('Export vazio em casos/' + f);
}
console.log('\x1b[38;5;141m🛡️ [BLINDAGEM OK] Faxina feita e todos os módulos validados! Iniciando Allium...\x1b[0m');
require('./index.js');
