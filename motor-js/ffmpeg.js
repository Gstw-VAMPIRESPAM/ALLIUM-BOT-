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
var ffmpeg_exports = {};
__export(ffmpeg_exports, {
  ConversionError: () => ConversionError,
  PARALLEL: () => PARALLEL,
  ToolError: () => ToolError,
  animatedWebpSupported: () => animatedWebpSupported,
  checkTools: () => checkTools,
  ffmpeg: () => ffmpeg,
  ffmpegVersion: () => ffmpegVersion,
  mapLimit: () => mapLimit,
  probe: () => probe,
  runFull: () => runFull,
  withTempDir: () => withTempDir
});
module.exports = __toCommonJS(ffmpeg_exports);
var import_node_child_process = require("node:child_process");
var import_promises = require("node:fs/promises");
var import_node_os = require("node:os");
var import_node_path = require("node:path");
class ConversionError extends Error {
  constructor(message, code = "CONVERSAO") {
    super(message);
    this.code = code;
  }
  code;
}
class ToolError extends Error {
}
const FFMPEG = process.env.FFMPEG_PATH || "ffmpeg";
const FFPROBE = process.env.FFPROBE_PATH || "ffprobe";
function runFull(file, args, timeoutMs = 6e4) {
  return new Promise((resolve, reject) => {
    (0, import_node_child_process.execFile)(
      file,
      args,
      { timeout: timeoutMs, killSignal: "SIGKILL", maxBuffer: 4 * 1024 * 1024, windowsHide: true },
      (error, stdout, stderr) => {
        if (!error) {
          resolve({ stdout, stderr });
          return;
        }
        const code = error.code;
        if (code === "ENOENT") reject(new ToolError(`"${file}" n\xE3o foi encontrado. Instale o FFmpeg e coloque-o no PATH.`));
        else if (error.killed) reject(new ToolError(`${file} passou do tempo limite (${timeoutMs / 1e3} s).`));
        else reject(new ToolError(`${file} falhou: ${String(stderr || error.message).trim().slice(-500)}`));
      }
    );
  });
}
const ffmpeg = (args, timeoutMs) => runFull(FFMPEG, ["-hide_banner", "-nostdin", "-y", ...args], timeoutMs);
async function mapLimit(items, limit, work) {
  const results = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await work(items[i], i);
    }
  });
  await Promise.all(workers);
  return results;
}
const PARALLEL = Math.max(1, Math.min(4, (0, import_node_os.availableParallelism)()));
async function withTempDir(work) {
  const dir = await (0, import_promises.mkdtemp)((0, import_node_path.join)((0, import_node_os.tmpdir)(), "figurinha-som-"));
  try {
    return await work(dir);
  } finally {
    await (0, import_promises.rm)(dir, { recursive: true, force: true, maxRetries: 3 });
  }
}
async function probe(path) {
  let out;
  try {
    out = (await runFull(FFPROBE, [
      "-v",
      "error",
      "-show_entries",
      "format=duration:stream=codec_type,width,height,avg_frame_rate",
      "-of",
      "json",
      path
    ], 2e4)).stdout;
  } catch (error) {
    if (error instanceof ToolError && /não foi encontrado/.test(error.message)) throw error;
    throw new ConversionError("N\xE3o consegui ler esse arquivo. Ele pode estar corrompido ou num formato n\xE3o suportado.", "ARQUIVO-ILEGIVEL");
  }
  const data = JSON.parse(out);
  const video = data.streams?.find((s) => s.codec_type === "video");
  const duration = Number(data.format?.duration);
  const [num, den] = (video?.avg_frame_rate ?? "").split("/").map(Number);
  const fps = num && den ? num / den : void 0;
  return {
    hasVideo: !!video,
    hasAudio: !!data.streams?.some((s) => s.codec_type === "audio"),
    durationSec: Number.isFinite(duration) && duration > 0 ? duration : void 0,
    width: video?.width,
    height: video?.height,
    fps: fps && Number.isFinite(fps) && fps > 0 && fps < 1e3 ? fps : void 0
  };
}
let animatedWebp;
function animatedWebpSupported() {
  animatedWebp ??= runFull(FFMPEG, ["-hide_banner", "-demuxers"], 1e4).then(({ stdout }) => /\swebp_anim\s/.test(stdout), () => false);
  return animatedWebp;
}
async function ffmpegVersion() {
  try {
    const { stdout } = await runFull(FFMPEG, ["-hide_banner", "-version"], 1e4);
    return /version\s+n?([\w.]+)/.exec(stdout)?.[1];
  } catch {
    return void 0;
  }
}
async function checkTools() {
  const problems = [];
  try {
    const { stdout } = await runFull(FFMPEG, ["-hide_banner", "-encoders"], 2e4);
    for (const encoder of ["libwebp_anim", "libwebp", "libopus", "libx264"])
      if (!new RegExp(`\\s${encoder}\\s`).test(stdout)) problems.push(`O FFmpeg instalado n\xE3o tem o encoder "${encoder}".`);
  } catch (error) {
    problems.push(error instanceof Error ? error.message : String(error));
  }
  try {
    await runFull(FFPROBE, ["-version"], 2e4);
  } catch (error) {
    problems.push(error instanceof Error ? error.message : String(error));
  }
  return problems;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  ConversionError,
  PARALLEL,
  ToolError,
  animatedWebpSupported,
  checkTools,
  ffmpeg,
  ffmpegVersion,
  mapLimit,
  probe,
  runFull,
  withTempDir
});
