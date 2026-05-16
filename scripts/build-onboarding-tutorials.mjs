import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ffmpegPath = require("ffmpeg-static");
const ffprobePath = require("ffprobe-static").path;

const repoRoot = path.resolve("../..");
const outputDir = path.join(repoRoot, "test-artifacts/videos/onboarding");
const schedulePath = path.join(outputDir, "onboarding-audio-schedule.json");

const tutorials = [
  {
    id: "setup-en",
    title: "Create account and wallet",
    language: "en-US",
    video: "test-artifacts/videos/onboarding/raw/setup-emulator.mp4",
    audio: "apps/investor-video/public/audio/airpay-onboarding-setup-en-US.mp3",
    output: "test-artifacts/videos/onboarding/airpay-onboarding-setup-en-2026-05-10.mp4",
  },
  {
    id: "setup-pt",
    title: "Criar conta e carteira",
    language: "pt-BR",
    video: "test-artifacts/videos/onboarding/raw/setup-emulator.mp4",
    audio: "apps/investor-video/public/audio/airpay-onboarding-setup-pt-BR.mp3",
    output: "test-artifacts/videos/onboarding/airpay-onboarding-setup-pt-BR-2026-05-10.mp4",
  },
  {
    id: "receive-en",
    title: "Receive",
    language: "en-US",
    video: "test-artifacts/videos/onboarding/raw/receive-emulator.mp4",
    audio: "apps/investor-video/public/audio/airpay-onboarding-receive-en-US.mp3",
    output: "test-artifacts/videos/onboarding/airpay-onboarding-receive-en-2026-05-10.mp4",
  },
  {
    id: "receive-pt",
    title: "Receber",
    language: "pt-BR",
    video: "test-artifacts/videos/onboarding/raw/receive-emulator.mp4",
    audio: "apps/investor-video/public/audio/airpay-onboarding-receive-pt-BR.mp3",
    output: "test-artifacts/videos/onboarding/airpay-onboarding-receive-pt-BR-2026-05-10.mp4",
  },
  {
    id: "pay-en",
    title: "Pay and transfer",
    language: "en-US",
    video: "test-artifacts/videos/onboarding/raw/pay-emulator.mp4",
    audio: "apps/investor-video/public/audio/airpay-onboarding-pay-en-US.mp3",
    output: "test-artifacts/videos/onboarding/airpay-onboarding-pay-en-2026-05-10.mp4",
  },
  {
    id: "pay-pt",
    title: "Pagar e transferir",
    language: "pt-BR",
    video: "test-artifacts/videos/onboarding/raw/pay-emulator.mp4",
    audio: "apps/investor-video/public/audio/airpay-onboarding-pay-pt-BR.mp3",
    output: "test-artifacts/videos/onboarding/airpay-onboarding-pay-pt-BR-2026-05-10.mp4",
  },
];

function probeDuration(filePath) {
  const absolute = path.resolve(repoRoot, filePath);
  const value = execFileSync(ffprobePath, [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "default=noprint_wrappers=1:nokey=1",
    absolute,
  ]).toString("utf8");
  return Number(value.trim());
}

function runFfmpeg(args) {
  execFileSync(ffmpegPath, ["-y", ...args], { stdio: "inherit" });
}

mkdirSync(outputDir, { recursive: true });

const schedule = [];
for (const tutorial of tutorials) {
  const videoDuration = probeDuration(tutorial.video);
  const audioDuration = probeDuration(tutorial.audio);
  const audioStart = 0.5;
  const duration = Math.max(videoDuration, audioStart + audioDuration) + 1.0;
  const videoPad = Math.max(0, duration - videoDuration);
  const audioPad = Math.max(0, duration - audioStart - audioDuration);

  schedule.push({
    id: tutorial.id,
    language: tutorial.language,
    videoDuration,
    audioStart,
    audioDuration,
    audioEnd: audioStart + audioDuration,
    finalDuration: duration,
    audioSegments: 1,
  });

  const videoFilters = `${[
    `[0:v]scale=864:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=0x10141A,tpad=stop_mode=clone:stop_duration=${videoPad.toFixed(3)},fps=30,setsar=1,format=yuv420p`,
    tutorial.id.startsWith("setup")
      ? "drawbox=enable='between(t,96,106)':x=118:y=250:w=844:h=465:color=0x10141A:t=fill,drawbox=enable='between(t,96,106)':x=118:y=250:w=844:h=465:color=0x45D8ED@0.24:t=4"
      : null,
  ].filter(Boolean).join(",")}[v]`;

  runFfmpeg([
    "-i",
    path.resolve(repoRoot, tutorial.video),
    "-i",
    path.resolve(repoRoot, tutorial.audio),
    "-filter_complex",
    [
      videoFilters,
      `[1:a]adelay=${Math.round(audioStart * 1000)}|${Math.round(audioStart * 1000)},apad=pad_dur=${audioPad.toFixed(3)},loudnorm=I=-16:TP=-1.5:LRA=11[a]`,
    ].join(";"),
    "-map",
    "[v]",
    "-map",
    "[a]",
    "-t",
    duration.toFixed(3),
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
    path.resolve(repoRoot, tutorial.output),
  ]);

  console.log(`${tutorial.id}: ${tutorial.output} (${duration.toFixed(2)}s)`);
}

writeFileSync(schedulePath, JSON.stringify(schedule, null, 2));
console.log(`schedule: ${schedulePath}`);
