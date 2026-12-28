const fs = require('fs');
const PATH_DB = './dados/usuarios.json';
const PATH_CFG = './dados/config_ativa.json';

let cacheDb = null, sujoDb = false;
let cacheCfg = null, sujoCfg = false;

function lerDbRapido() {
  if (!cacheDb) {
    cacheDb = fs.existsSync(PATH_DB) ? JSON.parse(fs.readFileSync(PATH_DB, 'utf8')) : {};
  }
  return cacheDb;
}

function salvarDbRapido(db) {
  if (db) cacheDb = db;
  sujoDb = true;
}

function lerCfgRapido() {
  if (!cacheCfg) {
    cacheCfg = fs.existsSync(PATH_CFG) ? JSON.parse(fs.readFileSync(PATH_CFG, 'utf8')) : { pv: {}, interativo: {} };
  }
  return cacheCfg;
}

function salvarCfgRapido(cfg) {
  if (cfg) cacheCfg = cfg;
  sujoCfg = true;
}

function forcarBackupAgora() {
  if (cacheDb) fs.writeFileSync(PATH_DB, JSON.stringify(cacheDb, null, 2));
  if (cacheCfg) fs.writeFileSync(PATH_CFG, JSON.stringify(cacheCfg, null, 2));
  if (fs.existsSync(PATH_DB)) fs.copyFileSync(PATH_DB, './dados/usuarios_backup.json');
  sujoDb = false; sujoCfg = false;
}

function resolverIdUsuario(msg, remetente) {
  const db = lerDbRapido();
  const raw = String(remetente || msg?.key?.participant || msg?.key?.remoteJid || '').split(':')[0];
  const pnRaw = String(msg?.key?.participantAlt || msg?.key?.participantPn || msg?.key?.senderPn || '').split(':')[0];
  if (raw && db[raw]) return raw;
  if (pnRaw && db[pnRaw]) return pnRaw;
  return raw || pnRaw;
}

setInterval(() => {
  if (sujoDb && cacheDb) { sujoDb = false; fs.writeFile(PATH_DB, JSON.stringify(cacheDb, null, 2), () => {}); }
  if (sujoCfg && cacheCfg) { sujoCfg = false; fs.writeFile(PATH_CFG, JSON.stringify(cacheCfg, null, 2), () => {}); }
}, 4000);

process.on('SIGINT', () => { forcarBackupAgora(); process.exit(0); });
process.on('SIGTERM', () => { forcarBackupAgora(); process.exit(0); });

module.exports = { lerDbRapido, salvarDbRapido, lerCfgRapido, salvarCfgRapido, forcarBackupAgora, resolverIdUsuario };
