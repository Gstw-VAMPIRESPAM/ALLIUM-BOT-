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
var convert_exports = {};
__export(convert_exports, {
  DEFAULT_SECONDS: () => DEFAULT_SECONDS,
  MAX_ANIMATED_BYTES: () => MAX_ANIMATED_BYTES,
  MAX_AUDIO_BYTES: () => MAX_AUDIO_BYTES,
  MAX_IMAGE_PIXELS: () => MAX_IMAGE_PIXELS,
  MAX_INPUT_BYTES: () => MAX_INPUT_BYTES,
  MAX_SECONDS: () => MAX_SECONDS,
  MAX_SOUND_BYTES: () => MAX_SOUND_BYTES,
  MAX_SOUND_SECONDS: () => MAX_SOUND_SECONDS,
  MAX_STATIC_BYTES: () => MAX_STATIC_BYTES,
  MAX_VIDEO_PIXELS: () => MAX_VIDEO_PIXELS,
  STICKER_SIZE: () => STICKER_SIZE,
  createAnimatedSticker: () => createAnimatedSticker,
  createStaticSticker: () => createStaticSticker,
  normalizeStickerAudio: () => normalizeStickerAudio,
  stillToAnimated: () => stillToAnimated
});
module.exports = __toCommonJS(convert_exports);
var import_promises = require("node:fs/promises");
var import_node_path = require("node:path");
var import_ffmpeg = require("./ffmpeg.js");
var import_webp = require("./webp.js");
const STICKER_SIZE = 512;
const MAX_STATIC_BYTES = 1e5;
const MAX_ANIMATED_BYTES = 1100 * 1024;
const MAX_SECONDS = 15;
const DEFAULT_SECONDS = 15;
const MAX_SOUND_SECONDS = 15;
const MAX_SOUND_BYTES = 1100 * 1024;
const MAX_INPUT_BYTES = 16 * 1024 * 1024;
const MAX_AUDIO_BYTES = Math.max(256e3, MAX_SOUND_SECONDS * 12e3);
const MAX_VIDEO_PIXELS = 4096 * 2304;
const MAX_IMAGE_PIXELS = 1e8;
const METADATA_RESERVE = 2e3;
const SILENCE_DB = -50;
const LADDER = [
  [15, 60, 512],
  [12, 50, 512],
  [10, 45, 448],
  [10, 35, 384],
  [8, 30, 320],
  [6, 25, 256],
  [5, 20, 192]
];
function withMetadata(webp, meta) {
  return meta?.packName || meta?.publisher ? (0, import_webp.addStickerMetadata)(webp, meta) : webp;
}
function seekArgs(start) {
  return start > 0 ? ["-ss", start.toFixed(3)] : [];
}
function formatSeconds(seconds) {
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
function checkResolution(info, maxPixels, kind) {
  const { width = 0, height = 0 } = info;
  if (width * height > maxPixels || Math.max(width, height) > 16384)
    throw new import_ffmpeg.ConversionError(`Esse ${kind} tem resolu\xE7\xE3o alta demais (${width}\xD7${height}). ` + (kind === "v\xEDdeo" ? "Mande em 4K ou menos." : "Mande uma foto menor."), "RESOLUCAO");
}
function checkInput(input) {
  if (!input.length) throw new import_ffmpeg.ConversionError("O arquivo veio vazio.", "ARQUIVO-VAZIO");
  if (input.length > MAX_INPUT_BYTES) throw new import_ffmpeg.ConversionError("O arquivo passa de 16 MB.", "TAMANHO");
}
function framingFilter(fit, fps) {
  const S = STICKER_SIZE;
  const steps = [fps ? `fps=${fps}` : ""];
  if (fit === "cortar") steps.push(`scale=${S}:${S}:force_original_aspect_ratio=increase:flags=lanczos`, `crop=${S}:${S}`);
  else steps.push(`scale=${S}:${S}:force_original_aspect_ratio=decrease:force_divisible_by=2:flags=lanczos`);
  steps.push("setsar=1");
  return steps.filter(Boolean).join(",");
}
function stepFilter(fit, [fps, , detail], w, h, prefix = "") {
  const S = STICKER_SIZE;
  const steps = [prefix, `fps=${fps}`];
  if (detail < S) {
    const dw = Math.max(2, Math.round(w * detail / S / 2) * 2), dh = Math.max(2, Math.round(h * detail / S / 2) * 2);
    steps.push(`scale=${dw}:${dh}:flags=area`, `scale=${w}:${h}:flags=bicubic`);
  }
  if (fit === "inteiro") {
    steps.push("format=rgba", `pad=${S}:${S}:(ow-iw)/2:(oh-ih)/2:color=black@0`, "format=yuva420p");
  } else steps.push("format=yuv420p");
  return steps.filter(Boolean).join(",");
}
async function encodeWebp(source, output, filter, quality, timeoutMs = 12e4) {
  await (0, import_ffmpeg.ffmpeg)([
    "-loglevel",
    "error",
    "-i",
    source,
    "-an",
    "-vf",
    filter,
    "-c:v",
    "libwebp_anim",
    "-lossless",
    "0",
    "-quality",
    String(quality),
    "-compression_level",
    "4",
    "-loop",
    "0",
    "-f",
    "webp",
    output
  ], timeoutMs);
  return (await (0, import_promises.stat)(output)).size;
}
async function extractAudio(source, start, seconds, output) {
  const fadeOut = Math.max(0, seconds - 0.12).toFixed(3);
  const { stderr } = await (0, import_ffmpeg.ffmpeg)([
    "-loglevel",
    "info",
    ...seekArgs(start),
    "-t",
    seconds.toFixed(3),
    "-i",
    source,
    "-map",
    "0:a:0",
    "-vn",
    "-sn",
    "-dn",
    "-ac",
    "1",
    "-ar",
    "24000",
    // aresample ... first_pts=0: o Ogg precisa começar no instante zero. Em vídeos cujo som começa um pouco depois (ou
    // antes) da imagem, o arquivo saía com o início deslocado, e há aparelhos em que o WhatsApp recusa tocar um áudio
    // assim ("Não foi possível reproduzir o som"). O filtro completa o começo com silêncio, sem perder o sincronismo.
    "-af",
    `aresample=async=1:first_pts=0,afade=t=in:d=0.02,afade=t=out:st=${fadeOut}:d=0.12,volumedetect`,
    "-c:a",
    "libopus",
    "-b:a",
    "24k",
    "-application",
    "audio",
    "-map_metadata",
    "-1",
    "-f",
    "ogg",
    output
  ], 6e4);
  const audio = await (0, import_promises.readFile)(output);
  if (!audio.length) throw new import_ffmpeg.ConversionError("O \xE1udio saiu vazio.", "AUDIO");
  if (audio.length > MAX_AUDIO_BYTES) throw new import_ffmpeg.ConversionError("O \xE1udio ficou grande demais.", "AUDIO");
  const raw = /max_volume:\s*(-?[\d.]+|-inf) dB/.exec(stderr)?.[1];
  const maxVolume = raw === "-inf" ? -Infinity : Number(raw);
  return { audio, silent: raw !== void 0 && maxVolume <= SILENCE_DB };
}
async function normalizeStickerAudio(input) {
  return (0, import_ffmpeg.withTempDir)(async (dir) => {
    const source = (0, import_node_path.join)(dir, "entrada"), output = (0, import_node_path.join)(dir, "som.ogg");
    await (0, import_promises.writeFile)(source, input);
    const info = await (0, import_ffmpeg.probe)(source);
    if (!info.hasAudio) throw new import_ffmpeg.ConversionError("O arquivo de som n\xE3o tem \xE1udio.", "AUDIO");
    const seconds = Math.min(MAX_SOUND_SECONDS, info.durationSec ?? MAX_SOUND_SECONDS);
    const { audio } = await extractAudio(source, 0, seconds, output);
    return { audio, durationMs: Math.round(seconds * 1e3) };
  });
}
async function stillToAnimated(webp, durationMs) {
  const seconds = Math.min(MAX_SOUND_SECONDS, Math.max(1, durationMs / 1e3));
  return (0, import_ffmpeg.withTempDir)(async (dir) => {
    const source = (0, import_node_path.join)(dir, "parada.webp"), output = (0, import_node_path.join)(dir, "animada.webp");
    await (0, import_promises.writeFile)(source, webp);
    await (0, import_ffmpeg.ffmpeg)([
      "-loglevel",
      "error",
      "-loop",
      "1",
      "-framerate",
      "1",
      "-t",
      seconds.toFixed(2),
      "-i",
      source,
      "-vf",
      `scale=${STICKER_SIZE}:${STICKER_SIZE}:force_original_aspect_ratio=decrease,pad=${STICKER_SIZE}:${STICKER_SIZE}:-1:-1:color=0x00000000,format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='if(eq(mod(N,2),1)*lt(X,2)*lt(Y,2),alpha(X,Y)*0.96,alpha(X,Y))'`,
      "-c:v",
      "libwebp_anim",
      "-lossless",
      "0",
      "-quality",
      "80",
      "-compression_level",
      "4",
      "-loop",
      "0",
      "-f",
      "webp",
      output
    ], 6e4);
    return (0, import_promises.readFile)(output);
  });
}
async function createStaticSticker(input, fit = "cortar", meta) {
  checkInput(input);
  return (0, import_ffmpeg.withTempDir)(async (dir) => {
    const source = (0, import_node_path.join)(dir, "entrada"), output = (0, import_node_path.join)(dir, "figurinha.webp");
    await (0, import_promises.writeFile)(source, input);
    const info = await (0, import_ffmpeg.probe)(source);
    if (!info.hasVideo) throw new import_ffmpeg.ConversionError("N\xE3o encontrei uma imagem nesse arquivo.", "SEM-IMAGEM");
    checkResolution(info, MAX_IMAGE_PIXELS, "imagem");
    const S = STICKER_SIZE;
    const filter = fit === "cortar" ? `scale=${S}:${S}:force_original_aspect_ratio=increase:flags=lanczos,crop=${S}:${S},setsar=1` : `scale=${S}:${S}:force_original_aspect_ratio=decrease:flags=lanczos,format=rgba,pad=${S}:${S}:(ow-iw)/2:(oh-ih)/2:color=black@0,setsar=1`;
    for (const quality of [80, 65, 50, 35, 20]) {
      await (0, import_ffmpeg.ffmpeg)([
        "-loglevel",
        "error",
        "-i",
        source,
        "-frames:v",
        "1",
        "-vf",
        filter,
        "-c:v",
        "libwebp",
        "-quality",
        String(quality),
        "-compression_level",
        "6",
        "-f",
        "webp",
        output
      ], 3e4);
      const sticker = withMetadata(await (0, import_promises.readFile)(output), meta);
      if (sticker.length <= MAX_STATIC_BYTES) {
        (0, import_webp.inspectWebp)(sticker);
        return { sticker, animated: false, durationMs: 0, trimmed: false, hasAudio: false };
      }
    }
    throw new import_ffmpeg.ConversionError("N\xE3o consegui deixar a figurinha abaixo de 100 KB.", "LIMITE-100KB");
  });
}
async function createAnimatedSticker(input, options = {}) {
  checkInput(input);
  const fit = options.fit ?? "cortar";
  const timed = async (step, work) => {
    const t = performance.now();
    try {
      return await work();
    } finally {
      options.onStep?.(step, performance.now() - t);
    }
  };
  return (0, import_ffmpeg.withTempDir)(async (dir) => {
    const source = (0, import_node_path.join)(dir, "entrada"), base = (0, import_node_path.join)(dir, "base.mkv");
    await (0, import_promises.writeFile)(source, input);
    const info = await timed("analisar", () => (0, import_ffmpeg.probe)(source));
    if (!info.hasVideo) throw new import_ffmpeg.ConversionError("N\xE3o encontrei v\xEDdeo nesse arquivo.", "SEM-VIDEO");
    checkResolution(info, MAX_VIDEO_PIXELS, "v\xEDdeo");
    const start = Math.max(0, options.startSeconds ?? 0);
    const total = info.durationSec;
    if (total !== void 0 && start > 0 && start > total - 0.2)
      throw new import_ffmpeg.ConversionError(`O v\xEDdeo tem s\xF3 ${formatSeconds(total)}. Escolha um in\xEDcio antes disso.`, "TRECHO");
    const sound = !!options.withAudio && info.hasAudio;
    const limit = (sound ? MAX_SOUND_BYTES : MAX_ANIMATED_BYTES) - METADATA_RESERVE;
    const wanted = Math.min(sound ? MAX_SOUND_SECONDS : MAX_SECONDS, options.maxSeconds ?? DEFAULT_SECONDS);
    const seconds = Math.min(wanted, (total ?? start + wanted) - start);
    if (seconds < 0.2) throw new import_ffmpeg.ConversionError("O trecho \xE9 curto demais (m\xEDnimo 0,2 s).", "TRECHO");
    const audioTask = options.withAudio && info.hasAudio ? timed("\xE1udio", () => extractAudio(source, start, seconds, (0, import_node_path.join)(dir, "audio.ogg"))).then(
      (result) => {
        if (!result.silent) options.onAudio?.(result.audio);
        return { ...result, error: void 0 };
      },
      (error) => ({ audio: void 0, silent: false, error })
    ) : void 0;
    const baseFps = Math.min(15, Math.round(info.fps ?? 15)) || 15;
    await timed("decodificar", () => (0, import_ffmpeg.ffmpeg)([
      "-loglevel",
      "error",
      ...seekArgs(start),
      "-t",
      seconds.toFixed(3),
      "-i",
      source,
      "-map",
      "0:v:0",
      "-an",
      "-sn",
      "-dn",
      "-vf",
      framingFilter(fit, baseFps),
      "-c:v",
      "libx264",
      "-preset",
      "ultrafast",
      "-crf",
      "22",
      "-pix_fmt",
      "yuv420p",
      base
    ], 12e4).catch((error) => {
      throw error instanceof import_ffmpeg.ToolError && !/não foi encontrado/.test(error.message) ? new import_ffmpeg.ConversionError("N\xE3o consegui ler o v\xEDdeo. Ele pode estar corrompido ou num formato n\xE3o suportado.", "ARQUIVO-ILEGIVEL") : error;
    }));
    const baseInfo = await (0, import_ffmpeg.probe)(base);
    const w = baseInfo.width ?? STICKER_SIZE, h = baseInfo.height ?? STICKER_SIZE;
    let first = 0;
    if (seconds > 3) {
      const win = 0.5, mid = seconds / 2 - win / 2, end = seconds - win;
      const select = `select='between(t,0,${win})+between(t,${mid.toFixed(2)},${(mid + win).toFixed(2)})+between(t,${end.toFixed(2)},${seconds.toFixed(2)})',setpts=N/${baseFps}/TB`;
      const fitsEstimate = async (i) => {
        const size = await encodeWebp(base, (0, import_node_path.join)(dir, `amostra-${i}.webp`), stepFilter(fit, LADDER[i], w, h, select), LADDER[i][1], 6e4);
        return size * seconds / (3 * win) <= limit * 0.85;
      };
      first = await timed("estimar", async () => {
        const check = (steps) => Promise.all(steps.map(fitsEstimate));
        const [top, middle] = await check([0, 3]);
        if (top) return 0;
        const [a, b] = await check(middle ? [1, 2] : [4, 5]);
        if (middle) return a ? 1 : b ? 2 : 3;
        return a ? 4 : b ? 5 : 6;
      });
    }
    let sticker;
    for (let i = first; i < LADDER.length && !sticker; i++) {
      const output = (0, import_node_path.join)(dir, `final-${i}.webp`), step = LADDER[i];
      const size = await timed(`codificar (degrau ${i + 1})`, () => encodeWebp(base, output, stepFilter(fit, step, w, h), step[1]));
      if (size <= limit) sticker = withMetadata(await (0, import_promises.readFile)(output), options.meta);
    }
    if (!sticker) throw sound ? new import_ffmpeg.ConversionError("N\xE3o consegui deixar a anima\xE7\xE3o abaixo de 1 MB. Tente um trecho mais curto.", "LIMITE-1MB") : new import_ffmpeg.ConversionError("N\xE3o consegui deixar a anima\xE7\xE3o abaixo de 500 KB. Tente um trecho mais curto.", "LIMITE-500KB");
    const webp = (0, import_webp.inspectWebp)(sticker);
    if (!webp.animated || webp.frames < 2) throw new import_ffmpeg.ConversionError("Esse v\xEDdeo \xE9 curto ou parado demais para virar anima\xE7\xE3o.", "ANIMACAO");
    if (webp.width !== STICKER_SIZE || webp.height !== STICKER_SIZE) throw new import_ffmpeg.ToolError(`Figurinha saiu com ${webp.width}\xD7${webp.height}.`);
    const audio = await audioTask;
    return {
      sticker,
      animated: true,
      durationMs: webp.durationMs,
      trimmed: (total ?? 0) > start + seconds + 0.05,
      hasAudio: info.hasAudio,
      startSeconds: start,
      clipSeconds: seconds,
      soundOnly: sticker.length > MAX_ANIMATED_BYTES || seconds > MAX_SECONDS + 0.05,
      audio: audio?.audio,
      audioSilent: audio?.silent,
      audioError: audio?.error
    };
  });
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  DEFAULT_SECONDS,
  MAX_ANIMATED_BYTES,
  MAX_AUDIO_BYTES,
  MAX_IMAGE_PIXELS,
  MAX_INPUT_BYTES,
  MAX_SECONDS,
  MAX_SOUND_BYTES,
  MAX_SOUND_SECONDS,
  MAX_STATIC_BYTES,
  MAX_VIDEO_PIXELS,
  STICKER_SIZE,
  createAnimatedSticker,
  createStaticSticker,
  normalizeStickerAudio,
  stillToAnimated
});
