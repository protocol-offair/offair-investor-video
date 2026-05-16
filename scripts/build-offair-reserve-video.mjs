import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const require = createRequire(import.meta.url);
const ffmpegPath = require("ffmpeg-static");
const ffprobePath = require("ffprobe-static").path;

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const investorRoot = path.resolve(scriptDir, "..");
const repoRoot = path.resolve(scriptDir, "../../..");
const outputDir = path.join(repoRoot, "test-artifacts/videos/onboarding");
const schedulePath = path.join(outputDir, "offair-reserve-audio-schedule.json");
const inputVideo = path.join(repoRoot, "test-artifacts/videos/onboarding/raw/pay-emulator.mp4");
const inputAudio = path.join(investorRoot, "public/audio/airpay-offair-reserve-en-US.mp3");
const outputVideo = path.join(outputDir, "airpay-offair-reserve-en-2026-05-10.mp4");
const overlayDir = path.join(outputDir, "overlays");

function probeDuration(filePath) {
  const value = execFileSync(ffprobePath, [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "default=noprint_wrappers=1:nokey=1",
    filePath,
  ]).toString("utf8");
  return Number(value.trim());
}

function escapeXml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

async function writeOverlay({ file, title, body }) {
  const svg = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" xmlns="http://www.w3.org/2000/svg">
  <rect x="54" y="132" width="972" height="172" rx="30" fill="#0B1118" fill-opacity="0.86"/>
  <rect x="54" y="132" width="972" height="172" rx="30" fill="none" stroke="#45D8ED" stroke-opacity="0.38" stroke-width="3"/>
  <circle cx="93" cy="188" r="8" fill="#45D8ED"/>
  <text x="118" y="197" font-family="DejaVu Sans, Arial, sans-serif" font-size="34" font-weight="700" fill="#EAF2FF">${escapeXml(title)}</text>
  <text x="88" y="254" font-family="DejaVu Sans, Arial, sans-serif" font-size="24" font-weight="500" fill="#B7C2D6">${escapeXml(body)}</text>
</svg>`;
  await sharp(Buffer.from(svg)).png().toFile(file);
}

mkdirSync(outputDir, { recursive: true });
mkdirSync(overlayDir, { recursive: true });

const videoDuration = probeDuration(inputVideo);
const audioDuration = probeDuration(inputAudio);
const audioStart = 0.35;
const finalDuration = Math.max(videoDuration, audioStart + audioDuration + 0.8);
const videoPad = Math.max(0, finalDuration - videoDuration);
const audioPad = Math.max(0, finalDuration - audioStart - audioDuration);

const overlays = [
  {
    from: 0.5,
    to: 8.0,
    title: "OffAir reserve lives in Send",
    body: "Open Send before creating offline promises.",
    file: path.join(overlayDir, "offair-reserve-01.png"),
  },
  {
    from: 12.0,
    to: 21.5,
    title: "Check protocol state first",
    body: "SOL in reserve unlocks promise capacity.",
    file: path.join(overlayDir, "offair-reserve-02.png"),
  },
  {
    from: 24.0,
    to: 35.0,
    title: "Use the Reserve vault card",
    body: "Enter a SOL amount and tap Fund reserve.",
    file: path.join(overlayDir, "offair-reserve-03.png"),
  },
  {
    from: 35.5,
    to: finalDuration - 0.5,
    title: "What the reserve backs",
    body: "Offline promises settle later from reserved SOL.",
    file: path.join(overlayDir, "offair-reserve-04.png"),
  },
];

for (const overlay of overlays) {
  await writeOverlay(overlay);
}

const overlayInputs = overlays.flatMap((overlay) => ["-i", overlay.file]);
const filterSteps = [
  `[0:v]scale=864:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=0x10141A,tpad=stop_mode=clone:stop_duration=${videoPad.toFixed(3)},fps=30,setsar=1,format=rgba[base]`,
];
let currentLabel = "base";
overlays.forEach((overlay, index) => {
  const nextLabel = `ov${index}`;
  filterSteps.push(
    `[${currentLabel}][${index + 2}:v]overlay=0:0:enable='between(t,${overlay.from},${overlay.to})'[${nextLabel}]`,
  );
  currentLabel = nextLabel;
});
filterSteps.push(`[${currentLabel}]format=yuv420p[v]`);

execFileSync(ffmpegPath, [
  "-y",
  "-i",
  inputVideo,
  "-i",
  inputAudio,
  ...overlayInputs,
  "-filter_complex",
  [
    ...filterSteps,
    `[1:a]adelay=${Math.round(audioStart * 1000)}|${Math.round(audioStart * 1000)},apad=pad_dur=${audioPad.toFixed(3)},loudnorm=I=-16:TP=-1.5:LRA=11[a]`,
  ].join(";"),
  "-map",
  "[v]",
  "-map",
  "[a]",
  "-t",
  finalDuration.toFixed(3),
  "-c:v",
  "libx264",
  "-preset",
  "veryfast",
  "-crf",
  "22",
  "-c:a",
  "aac",
  "-b:a",
  "160k",
  "-movflags",
  "+faststart",
  outputVideo,
], { stdio: "inherit" });

writeFileSync(schedulePath, JSON.stringify({
  id: "offair-reserve-en",
  language: "en-US",
  videoDuration,
  audioStart,
  audioDuration,
  audioEnd: audioStart + audioDuration,
  finalDuration,
  audioSegments: 1,
}, null, 2));

console.log(`video: ${outputVideo} (${finalDuration.toFixed(2)}s)`);
console.log(`schedule: ${schedulePath}`);
