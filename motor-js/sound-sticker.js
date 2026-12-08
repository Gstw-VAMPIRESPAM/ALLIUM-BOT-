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
var sound_sticker_exports = {};
__export(sound_sticker_exports, {
  SOUND_STICKER_BYTES: () => SOUND_STICKER_BYTES,
  STICKER_AUDIO: () => STICKER_AUDIO,
  SoundMemory: () => SoundMemory,
  buildSoundStickerWrapper: () => buildSoundStickerWrapper,
  createStreamingSidecar: () => createStreamingSidecar,
  installSoundStickerDecoder: () => installSoundStickerDecoder,
  installSoundStickerEncoder: () => installSoundStickerEncoder,
  readSoundSticker: () => readSoundSticker,
  sendSoundSticker: () => sendSoundSticker,
  stickerAudio: () => stickerAudio,
  uploadStickerAudio: () => uploadStickerAudio
});
module.exports = __toCommonJS(sound_sticker_exports);
var import_node_crypto = require("node:crypto");
var import_node_fs = require("node:fs");
var import_node_path = require("node:path");
var import_baileys = require("@whiskeysockets/baileys");
const FIELD_STICKER = 26;
const FIELD_STICKER_AUDIO = 26;
const FIELD_SOUND_WRAPPER = 134;
const FIELD_FUTURE_PROOF_MESSAGE = 1;
const SIDECAR_CHUNK = 64 * 1024;
const SOUND_STICKER_BYTES = /* @__PURE__ */ Symbol.for("bot-figurinha-som.wrapper");
function varint(value) {
  const bytes = [];
  do {
    let byte = value % 128;
    value = Math.floor(value / 128);
    if (value) byte |= 128;
    bytes.push(byte);
  } while (value);
  return Buffer.from(bytes);
}
function lengthField(field, payload) {
  return Buffer.concat([varint(field * 8 + 2), varint(payload.length), payload]);
}
function buildSoundStickerWrapper(sticker, audio) {
  const stickerBytes = Buffer.concat([
    import_baileys.proto.Message.StickerMessage.encode(sticker).finish(),
    lengthField(FIELD_STICKER_AUDIO, import_baileys.proto.Message.AudioMessage.encode(audio).finish())
  ]);
  const innerMessage = lengthField(FIELD_STICKER, stickerBytes);
  return lengthField(FIELD_FUTURE_PROOF_MESSAGE, innerMessage);
}
let encoderInstalled = false;
function installSoundStickerEncoder() {
  if (encoderInstalled) return;
  const original = import_baileys.proto.Message.encode;
  const patched = function encode(message, writer) {
    const wrapper = message?.[SOUND_STICKER_BYTES];
    if (!wrapper) return original.call(import_baileys.proto.Message, message, writer);
    const { stickerMessage: _visibleOnlyToBaileys, ...rest } = message;
    const out = original.call(import_baileys.proto.Message, rest, writer);
    out.uint32(FIELD_SOUND_WRAPPER * 8 + 2).bytes(wrapper);
    return out;
  };
  import_baileys.proto.Message.encode = patched;
  encoderInstalled = true;
}
const STICKER_AUDIO = "soundStickerAudio";
function stickerAudio(sticker) {
  return sticker?.[STICKER_AUDIO];
}
function lengthFields(data) {
  const fields = [];
  let pos = 0;
  const varintAt = () => {
    let result = 0, shift = 0, byte;
    do {
      if (pos >= data.length) throw new Error("protobuf truncado");
      byte = data[pos++];
      result += (byte & 127) * 2 ** shift;
      shift += 7;
    } while (byte & 128);
    return result;
  };
  while (pos < data.length) {
    const tag = varintAt(), field = Math.floor(tag / 8), wire = tag % 8;
    if (wire === 0) varintAt();
    else if (wire === 1) pos += 8;
    else if (wire === 5) pos += 4;
    else if (wire === 2) {
      const size = varintAt();
      fields.push([field, data.subarray(pos, pos + size)]);
      pos += size;
    } else throw new Error(`tipo de campo ${wire} n\xE3o suportado`);
    if (pos > data.length) throw new Error("protobuf truncado");
  }
  return fields;
}
const fieldBytes = (data, field) => lengthFields(data).find(([number]) => number === field)?.[1];
function readSoundSticker(message) {
  try {
    const wrapper = fieldBytes(message, FIELD_SOUND_WRAPPER);
    const inner = wrapper && fieldBytes(wrapper, FIELD_FUTURE_PROOF_MESSAGE);
    const stickerBytes = inner && fieldBytes(inner, FIELD_STICKER);
    if (!stickerBytes) return void 0;
    const audioBytes = fieldBytes(stickerBytes, FIELD_STICKER_AUDIO);
    return {
      sticker: import_baileys.proto.Message.StickerMessage.decode(stickerBytes),
      audio: audioBytes ? import_baileys.proto.Message.AudioMessage.decode(audioBytes) : void 0
    };
  } catch {
    return void 0;
  }
}
const SOUND_TAG = Buffer.from([178, 8]);
let decoderInstalled = false;
function installSoundStickerDecoder() {
  if (decoderInstalled) return;
  const original = import_baileys.proto.Message.decode;
  const patched = function decode(...args) {
    const [source, length] = args;
    let bytes;
    if (source instanceof Uint8Array) bytes = source;
    else if (source && typeof length === "number") bytes = source.buf.subarray(source.pos, source.pos + length);
    const message = original.apply(import_baileys.proto.Message, args);
    if (bytes && !message.stickerMessage && Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).indexOf(SOUND_TAG) >= 0) {
      const sound = readSoundSticker(bytes);
      if (sound) {
        if (sound.audio) sound.sticker[STICKER_AUDIO] = sound.audio;
        message.stickerMessage = sound.sticker;
      }
    }
    return message;
  };
  import_baileys.proto.Message.decode = patched;
  decoderInstalled = true;
}
async function createStreamingSidecar(audio, mediaKey, fileEncSha256) {
  const { iv, cipherKey, macKey } = await (0, import_baileys.getMediaKeys)(Buffer.from(mediaKey), "audio");
  if (!iv || !cipherKey || !macKey) throw new Error("N\xE3o consegui derivar as chaves do \xE1udio.");
  const cipher = (0, import_node_crypto.createCipheriv)("aes-256-cbc", cipherKey, iv);
  const encrypted = Buffer.concat([cipher.update(audio), cipher.final()]);
  const mac = (0, import_node_crypto.createHmac)("sha256", macKey).update(iv).update(encrypted).digest().subarray(0, 10);
  const hash = (0, import_node_crypto.createHash)("sha256").update(encrypted).update(mac).digest();
  if (hash.length !== fileEncSha256.length || !(0, import_node_crypto.timingSafeEqual)(hash, Buffer.from(fileEncSha256)))
    throw new Error("O \xE1udio cifrado n\xE3o confere com o que foi enviado ao servidor.");
  const parts = [];
  for (let start = 0; start < encrypted.length; start += SIDECAR_CHUNK) {
    const previous = start === 0 ? iv : encrypted.subarray(start - 16, start);
    const chunk = encrypted.subarray(start, start + SIDECAR_CHUNK);
    parts.push((0, import_node_crypto.createHmac)("sha256", macKey).update(previous).update(chunk).digest().subarray(0, 10));
  }
  return Buffer.concat(parts);
}
const uploadOptions = (socket) => ({ upload: socket.waUploadToServer, mediaUploadTimeoutMs: 6e4 });
async function uploadStickerAudio(socket, audio) {
  const sound = await (0, import_baileys.prepareWAMessageMedia)({ audio, mimetype: "audio/ogg; codecs=opus", seconds: 1 }, uploadOptions(socket));
  const audioMessage = sound.audioMessage;
  if (!audioMessage?.mediaKey || !audioMessage.fileEncSha256) throw new Error("Falha ao preparar o \xE1udio da figurinha.");
  audioMessage.streamingSidecar = await createStreamingSidecar(audio, audioMessage.mediaKey, audioMessage.fileEncSha256);
  return audioMessage;
}
async function sendSoundSticker(socket, jid, input) {
  if (!socket.user?.id) throw new Error("Socket ainda n\xE3o autenticado.");
  const [visual, audioMessage] = await Promise.all([
    (0, import_baileys.prepareWAMessageMedia)({ sticker: input.sticker, isAnimated: true, width: 512, height: 512 }, uploadOptions(socket)),
    (input.uploadedAudio ?? Promise.reject(new Error("sem upload pr\xE9vio"))).catch(() => uploadStickerAudio(socket, input.audio))
  ]);
  if (!visual.stickerMessage) throw new Error("Falha ao preparar as m\xEDdias da figurinha.");
  audioMessage.seconds = Math.max(1, Math.ceil(input.durationMs / 1e3));
  const message = (0, import_baileys.generateWAMessageFromContent)(jid, visual, { userJid: socket.user.id, quoted: input.quoted });
  const content = message.message;
  if (!content?.stickerMessage || !message.key.id) throw new Error("Falha ao montar a mensagem.");
  content.stickerMessage.isAnimated = true;
  content[SOUND_STICKER_BYTES] = buildSoundStickerWrapper(content.stickerMessage, audioMessage);
  installSoundStickerEncoder();
  await socket.relayMessage(jid, content, { messageId: message.key.id });
  return { id: message.key.id, audio: audioMessage };
}
class SoundMemory {
  constructor(dir, limit = 1e3) {
    this.limit = limit;
    this.file = (0, import_node_path.join)(dir, "figurinhas-com-som.json");
    try {
      const saved = JSON.parse((0, import_node_fs.readFileSync)(this.file, "utf8"), import_baileys.BufferJSON.reviver);
      for (const [id, audio] of saved) if (id && audio) this.items.set(id, audio);
    } catch {
    }
  }
  limit;
  items = /* @__PURE__ */ new Map();
  file;
  saveTimer;
  get size() {
    return this.items.size;
  }
  get(id) {
    return id ? this.items.get(id) : void 0;
  }
  remember(id, audio) {
    if (!id || !audio?.mediaKey || !audio.directPath) return;
    this.items.delete(id);
    this.items.set(id, audio);
    while (this.items.size > this.limit) this.items.delete(this.items.keys().next().value);
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.flush(), 2e3);
    this.saveTimer.unref?.();
  }
  flush() {
    clearTimeout(this.saveTimer);
    try {
      (0, import_node_fs.mkdirSync)((0, import_node_path.dirname)(this.file), { recursive: true });
      const temp = `${this.file}.tmp`;
      (0, import_node_fs.writeFileSync)(temp, JSON.stringify([...this.items], import_baileys.BufferJSON.replacer));
      (0, import_node_fs.renameSync)(temp, this.file);
    } catch {
    }
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  SOUND_STICKER_BYTES,
  STICKER_AUDIO,
  SoundMemory,
  buildSoundStickerWrapper,
  createStreamingSidecar,
  installSoundStickerDecoder,
  installSoundStickerEncoder,
  readSoundSticker,
  sendSoundSticker,
  stickerAudio,
  uploadStickerAudio
});
