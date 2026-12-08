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
var webp_exports = {};
__export(webp_exports, {
  addStickerMetadata: () => addStickerMetadata,
  inspectWebp: () => inspectWebp,
  readStickerMetadata: () => readStickerMetadata
});
module.exports = __toCommonJS(webp_exports);
var import_node_crypto = require("node:crypto");
function chunk(type, payload) {
  const header = Buffer.alloc(8);
  header.write(type, 0, "ascii");
  header.writeUInt32LE(payload.length, 4);
  return Buffer.concat([header, payload, payload.length % 2 ? Buffer.alloc(1) : Buffer.alloc(0)]);
}
function addStickerMetadata(webp, meta) {
  const info = inspectWebp(webp);
  const json = Buffer.from(JSON.stringify({
    "sticker-pack-id": (0, import_node_crypto.randomUUID)(),
    "sticker-pack-name": meta.packName,
    "sticker-pack-publisher": meta.publisher ?? "",
    emojis: meta.emojis ?? [""]
  }), "utf8");
  const tiff = Buffer.from([
    73,
    73,
    42,
    0,
    8,
    0,
    0,
    0,
    1,
    0,
    65,
    87,
    7,
    0,
    0,
    0,
    0,
    0,
    22,
    0,
    0,
    0
  ]);
  tiff.writeUInt32LE(json.length, 14);
  const exif = chunk("EXIF", Buffer.concat([tiff, json]));
  const chunks = [];
  let offset = 12, hasVp8x = false, hasAlpha = false;
  while (offset < webp.length) {
    const type = webp.toString("ascii", offset, offset + 4), size = webp.readUInt32LE(offset + 4);
    const end = offset + 8 + size + size % 2;
    if (type === "ALPH" || type === "VP8L") hasAlpha = true;
    if (type !== "EXIF") chunks.push(Buffer.from(webp.subarray(offset, end)));
    if (type === "VP8X") hasVp8x = true;
    offset = end;
  }
  if (!hasVp8x) {
    const vp8x = Buffer.alloc(10);
    vp8x[0] = hasAlpha ? 16 : 0;
    vp8x.writeUIntLE(info.width - 1, 4, 3);
    vp8x.writeUIntLE(info.height - 1, 7, 3);
    chunks.unshift(chunk("VP8X", vp8x));
  }
  chunks[0][8] = chunks[0][8] | 8;
  const body = Buffer.concat([Buffer.from("WEBP", "ascii"), ...chunks, exif]);
  const riff = Buffer.alloc(8);
  riff.write("RIFF", 0, "ascii");
  riff.writeUInt32LE(body.length, 4);
  return Buffer.concat([riff, body]);
}
function readStickerMetadata(webp) {
  const at = webp.indexOf("EXIF", 12, "ascii");
  if (at < 0) return void 0;
  const size = webp.readUInt32LE(at + 4), payload = webp.subarray(at + 8, at + 8 + size);
  return JSON.parse(payload.subarray(22, 22 + payload.readUInt32LE(14)).toString("utf8"));
}
function inspectWebp(data) {
  if (data.length < 20 || data.toString("ascii", 0, 4) !== "RIFF" || data.toString("ascii", 8, 12) !== "WEBP")
    throw new Error("N\xE3o \xE9 um arquivo WebP.");
  if (data.readUInt32LE(4) + 8 !== data.length) throw new Error("Tamanho RIFF inconsistente.");
  let offset = 12, width = 0, height = 0, animated = false, frames = 0, durationMs = 0;
  while (offset + 8 <= data.length) {
    const type = data.toString("ascii", offset, offset + 4);
    const size = data.readUInt32LE(offset + 4);
    const body = offset + 8;
    if (body + size > data.length) throw new Error("Bloco WebP truncado.");
    if (type === "VP8X") {
      animated = (data[body] & 2) !== 0;
      width = data.readUIntLE(body + 4, 3) + 1;
      height = data.readUIntLE(body + 7, 3) + 1;
    } else if (type === "ANMF") {
      frames++;
      durationMs += data.readUIntLE(body + 12, 3);
    } else if ((type === "VP8 " || type === "VP8L") && !width) {
      if (type === "VP8L") {
        const bits = data.readUInt32LE(body + 1);
        width = (bits & 16383) + 1;
        height = (bits >> 14 & 16383) + 1;
      } else {
        width = data.readUInt16LE(body + 6) & 16383;
        height = data.readUInt16LE(body + 8) & 16383;
      }
      frames = 1;
    }
    offset = body + size + size % 2;
  }
  if (offset !== data.length) throw new Error("Final do WebP inconsistente.");
  if (!animated && !frames) frames = 1;
  return { width, height, animated, frames, durationMs };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  addStickerMetadata,
  inspectWebp,
  readStickerMetadata
});
