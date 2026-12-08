"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var errors_exports = {};
__export(errors_exports, {
  DownloadError: () => DownloadError,
  ErrorLog: () => ErrorLog,
  SendError: () => SendError,
  classifyError: () => classifyError,
  errorFooter: () => errorFooter,
  formatErrorDetail: () => formatErrorDetail,
  formatErrorList: () => formatErrorList,
  newErrorRef: () => newErrorRef,
  technicalText: () => technicalText
});
module.exports = __toCommonJS(errors_exports);
var import_node_crypto = require("node:crypto");
var import_node_fs = require("node:fs");
var import_node_path = require("node:path");
var import_ffmpeg = require("./ffmpeg.js");
var import_link_download = require("./link-download.js");
var import_queue = require("./queue.js");
class DownloadError extends Error {
}
class SendError extends Error {
}
const NETWORK_CODES = /* @__PURE__ */ new Set([
  "ECONNRESET",
  "ETIMEDOUT",
  "ENOTFOUND",
  "EAI_AGAIN",
  "ECONNREFUSED",
  "ENETUNREACH",
  "EHOSTUNREACH",
  "EPIPE",
  "ECONNABORTED",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_SOCKET",
  "UND_ERR_HEADERS_TIMEOUT"
]);
const NETWORK_TEXT = /socket hang up|fetch failed|connection closed|timed out|network|getaddrinfo|tls|ssl/i;
function systemCodes(error) {
  const codes = [];
  for (let e = error, depth = 0; e && depth < 4; e = e.cause, depth++)
    if (typeof e.code === "string") codes.push(e.code);
  return codes;
}
function technicalText(error) {
  const parts = [];
  for (let e = error, depth = 0; e && depth < 4; e = e.cause, depth++)
    parts.push(e instanceof Error ? `${e.name !== "Error" ? e.name : e.constructor.name}: ${e.message}` : String(e));
  return parts.join(" \u2190 ");
}
function classifyError(error) {
  const codes = systemCodes(error);
  const text = technicalText(error);
  if (error instanceof import_ffmpeg.ConversionError) return { code: error.code, user: `N\xE3o consegui criar a figurinha: ${error.message}` };
  if (error instanceof import_link_download.LinkError) return { code: error.code, user: error.message };
  if (error instanceof DownloadError) return { code: "WA-DOWNLOAD", user: "N\xE3o consegui baixar o arquivo do WhatsApp (ele pode ter expirado). Reenvie e tente de novo." };
  if (error instanceof import_queue.TimeoutError) return { code: "DEMOROU", user: "Demorou demais para processar. Tente um v\xEDdeo mais curto ou mais leve." };
  if (codes.includes("ENOSPC")) return { code: "DISCO-CHEIO", user: "O computador do bot est\xE1 sem espa\xE7o livre. Avise quem cuida dele." };
  if (codes.includes("ENOMEM") || /out of memory|allocation failed/i.test(text))
    return { code: "MEMORIA", user: "O computador do bot ficou sem mem\xF3ria. Tente um v\xEDdeo menor." };
  if (error instanceof import_ffmpeg.ToolError) {
    if (/não foi encontrado/.test(error.message)) return { code: "FFMPEG-FALTA", user: "O bot est\xE1 sem o FFmpeg instalado. Avise quem cuida dele." };
    if (/tempo limite/.test(error.message)) return { code: "FFMPEG-TEMPO", user: "A convers\xE3o demorou demais. Tente um v\xEDdeo mais curto ou mais leve." };
    return { code: "FFMPEG", user: "O conversor falhou com esse arquivo. Tente outro v\xEDdeo." };
  }
  const network = codes.some((code) => NETWORK_CODES.has(code)) || NETWORK_TEXT.test(text);
  if (error instanceof SendError)
    return network ? { code: "ENVIO-REDE", user: "Fiz a figurinha, mas a internet falhou na hora de enviar. Tente de novo." } : { code: "ENVIO", user: "Fiz a figurinha, mas o WhatsApp n\xE3o aceitou o envio. Tente de novo." };
  if (network) return { code: "REDE", user: "A conex\xE3o com a internet falhou no meio. Tente de novo em instantes." };
  return { code: "INTERNO", user: "Algo deu errado do meu lado." };
}
const newErrorRef = () => (0, import_node_crypto.randomBytes)(3).toString("hex");
const errorFooter = (code, ref) => `_(erro ${code} \xB7 ref ${ref})_`;
class ErrorLog {
  constructor(dir, maxBytes = 1024 * 1024) {
    this.maxBytes = maxBytes;
    this.file = (0, import_node_path.join)(dir, "erros.jsonl");
    try {
      (0, import_node_fs.mkdirSync)(dir, { recursive: true });
      if ((0, import_node_fs.existsSync)(this.file)) {
        for (const line of (0, import_node_fs.readFileSync)(this.file, "utf8").trim().split("\n").slice(-50)) {
          try {
            this.recent.push(JSON.parse(line));
          } catch {
          }
        }
      }
    } catch {
    }
  }
  maxBytes;
  file;
  recent = [];
  /**
   * Registra o erro (síncrono, para funcionar até no meio de uma queda) e devolve o registro.
   * Nunca lança: um problema ao gravar não pode derrubar o bot.
   */
  record(error, where, context, known) {
    const entry = {
      ref: known?.ref ?? newErrorRef(),
      at: (/* @__PURE__ */ new Date()).toISOString(),
      code: known?.code ?? classifyError(error).code,
      where,
      context: context && Object.fromEntries(Object.entries(context).filter(([, v]) => v !== void 0)),
      message: technicalText(error).slice(0, 2e3),
      stack: error instanceof Error ? error.stack?.split("\n").slice(1, 9).map((l) => l.trim()).join("\n") : void 0
    };
    this.recent.push(entry);
    if (this.recent.length > 50) this.recent.shift();
    try {
      if ((0, import_node_fs.existsSync)(this.file) && (0, import_node_fs.statSync)(this.file).size > this.maxBytes) (0, import_node_fs.renameSync)(this.file, this.file.replace(/\.jsonl$/, ".antigo.jsonl"));
      (0, import_node_fs.appendFileSync)(this.file, `${JSON.stringify(entry)}
`);
    } catch {
    }
    return entry;
  }
  /** Os últimos `count` erros, do mais novo para o mais antigo. */
  list(count = 10) {
    return this.recent.slice(-count).reverse();
  }
  find(ref) {
    const wanted = ref.toLowerCase().replace(/^#/, "");
    return [...this.recent].reverse().find((entry) => entry.ref === wanted);
  }
}
const shortTime = (iso) => {
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};
function formatErrorList(entries) {
  if (!entries.length) return "Nenhum erro registrado. \u{1F389}";
  return [
    "*\xDAltimos erros* (mais novo primeiro):",
    ...entries.map((e) => `${shortTime(e.at)} \xB7 *${e.code}* \xB7 ref ${e.ref} \xB7 ${e.where} \u2014 ${e.message.slice(0, 90)}`),
    "",
    "Detalhes de um erro: *!erros <ref>*"
  ].join("\n");
}
function formatErrorDetail(entry) {
  const context = Object.entries(entry.context ?? {}).map(([k, v]) => `${k}=${v}`).join(", ");
  return [
    `*Erro ${entry.code}* \xB7 ref ${entry.ref}`,
    `Quando: ${shortTime(entry.at)} \xB7 Onde: ${entry.where}`,
    context && `Contexto: ${context}`,
    `Mensagem: ${entry.message}`,
    entry.stack && `Pilha:
${entry.stack}`
  ].filter(Boolean).join("\n");
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  DownloadError,
  ErrorLog,
  SendError,
  classifyError,
  errorFooter,
  formatErrorDetail,
  formatErrorList,
  newErrorRef,
  technicalText
});
