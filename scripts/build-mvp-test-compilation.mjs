import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ffmpegPath from "ffmpeg-static";
import sharp from "sharp";

const require = createRequire(import.meta.url);
const ffprobePath = require("ffprobe-static").path;
const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoDir = path.resolve(appDir, "../..");
const outDir = path.join(repoDir, "test-artifacts/videos");
const buildDir = path.join(outDir, "mvp-test-build");
const publicDir = path.join(appDir, "public");

const width = 1920;
const height = 1080;
const fps = 30;
const introDuration = 22;
const outroDuration = 24;
const audioGap = 0.8;

const colors = {
  bg: "#071011",
  bg2: "#101515",
  panel: "#0d181a",
  panel2: "#101c1f",
  stroke: "#264547",
  text: "#f3fbf7",
  muted: "#94ada7",
  cyan: "#63e5d2",
  green: "#9cf064",
  amber: "#ffc857",
  blue: "#7db7ff",
};

const tests = [
  {
    id: "01-online",
    title: "01 / 100% online",
    subtitle: "Both devices online. Receiver armed first. Sender transfers 0.01.",
    leftLabel: "POCO X7 Pro / Sender / ONLINE",
    rightLabel: "Samsung Tab S9 FE+ / Receiver / ONLINE",
    evidence: "Evidence: prepareReceiver + offlineSend. No captured automation error.",
    left: "test-videos/01-online-poco.mp4",
    right: "test-videos/01-online-samsung.mp4",
    leftDuration: 126.316278,
    rightDuration: 126.697078,
    rightAccent: colors.cyan,
  },
  {
    id: "02-hybrid-sender-online",
    title: "02 / Hybrid: sender online, receiver offline",
    subtitle: "Receiver is armed, then disconnected. Sender stays online and sends 0.01.",
    leftLabel: "POCO X7 Pro / Sender / ONLINE",
    rightLabel: "Samsung Tab S9 FE+ / Receiver / OFFLINE AFTER ARM",
    evidence: "Evidence: Samsung reached PRONTO, then ping returned network unreachable.",
    left: "test-videos/02-hybrid-sender-online-poco.mp4",
    right: "test-videos/02-hybrid-sender-online-samsung.mp4",
    leftDuration: 131.628522,
    rightDuration: 133.997178,
    rightAccent: colors.amber,
  },
  {
    id: "03-hybrid-receiver-online",
    title: "03 / Hybrid: receiver online, sender offline",
    subtitle: "Receiver remains online. Sender disables network before sending 0.01.",
    leftLabel: "POCO X7 Pro / Sender / OFFLINE",
    rightLabel: "Samsung Tab S9 FE+ / Receiver / ONLINE",
    evidence: "Evidence: POCO ping returned network unreachable before the send flow.",
    left: "test-videos/03-hybrid-receiver-online-poco.mp4",
    right: "test-videos/03-hybrid-receiver-online-samsung.mp4",
    leftDuration: 147.243167,
    rightDuration: 132.1056,
    rightAccent: colors.cyan,
  },
  {
    id: "04-offline-sync",
    title: "04 / 100% offline, then sync attempt",
    subtitle: "Both devices offline. Signed local promise is sent; receiver reconnects later.",
    leftLabel: "POCO X7 Pro / Sender / OFFLINE",
    rightLabel: "Samsung Tab S9 FE+ / Receiver / OFFLINE, THEN ONLINE",
    evidence: "Evidence: local promise created and syncProtocol triggered after reconnect.",
    left: "test-videos/04-offline-sync-poco.mp4",
    right: "test-videos/04-offline-sync-samsung.mp4",
    leftDuration: 268.640778,
    rightDuration: 276.883989,
    rightAccent: colors.blue,
  },
];

const totalDuration =
  introDuration +
  tests.reduce((sum, test) => sum + Math.max(test.leftDuration, test.rightDuration), 0) +
  outroDuration;

const testSceneStarts = tests.reduce((starts, test, index) => {
  const previousStart = starts[index - 1] ?? introDuration;
  const previousTest = tests[index - 1];
  starts.push(index === 0 ? introDuration : previousStart + Math.max(previousTest.leftDuration, previousTest.rightDuration));
  return starts;
}, []);
const outroStart =
  introDuration + tests.reduce((sum, test) => sum + Math.max(test.leftDuration, test.rightDuration), 0);

function probeDuration(filePath) {
  const value = execFileSync(ffprobePath, [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "default=noprint_wrappers=1:nokey=1",
    filePath,
  ]).toString("utf8").trim();
  const duration = Number(value);
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error(`Could not probe duration for ${filePath}`);
  }
  return duration;
}

function plannedAudioSegments(label) {
  const desired = [
    { id: "00-intro", preferredAt: 1 },
    { id: "01-online", preferredAt: testSceneStarts[0] + 2 },
    { id: "02-sender-online", preferredAt: testSceneStarts[1] + 2 },
    { id: "03-receiver-online", preferredAt: testSceneStarts[2] + 2 },
    { id: "04-offline", preferredAt: testSceneStarts[3] + 2 },
    { id: "04-sync-note", preferredAt: testSceneStarts[3] + 104 },
    { id: "05-outro", preferredAt: outroStart + 1 },
  ];

  let previousEnd = 0;
  const planned = desired.map((segment) => {
    const audioFile = path.join(publicDir, "audio", `mvp-tests-${label}-${segment.id}.mp3`);
    const duration = probeDuration(audioFile);
    const at = Math.max(segment.preferredAt, previousEnd + audioGap);
    previousEnd = at + duration;
    return {
      ...segment,
      at,
      duration,
      audioFile,
    };
  });

  for (let index = 1; index < planned.length; index += 1) {
    const previous = planned[index - 1];
    const current = planned[index];
    if (current.at < previous.at + previous.duration + audioGap - 0.001) {
      throw new Error(`Audio overlap detected for ${label}: ${previous.id} -> ${current.id}`);
    }
  }

  const finalEnd = Math.max(...planned.map((segment) => segment.at + segment.duration));
  if (finalEnd > totalDuration) {
    throw new Error(
      `Audio schedule for ${label} exceeds video duration by ${(finalEnd - totalDuration).toFixed(2)}s.`,
    );
  }

  return planned;
}

function runFfmpeg(args) {
  const result = spawnSync(ffmpegPath, args, {
    cwd: appDir,
    stdio: "inherit",
  });

  if (result.status !== 0) {
    throw new Error(`ffmpeg failed with exit code ${result.status}`);
  }
}

function escapeXml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function text({ lines, x, y, size, color, weight = 600, lineHeight = 1.25, anchor = "start" }) {
  const tspans = lines
    .map((line, index) => {
      const dy = index === 0 ? 0 : size * lineHeight;
      return `<tspan x="${x}" dy="${dy}">${escapeXml(line)}</tspan>`;
    })
    .join("");

  return `<text x="${x}" y="${y}" fill="${color}" font-family="DejaVu Sans, Arial, sans-serif" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}">${tspans}</text>`;
}

function sceneShell(extra = "") {
  return `
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0%" stop-color="${colors.bg}"/>
      <stop offset="62%" stop-color="${colors.bg2}"/>
      <stop offset="100%" stop-color="#171209"/>
    </linearGradient>
    <pattern id="grid" width="70" height="70" patternUnits="userSpaceOnUse">
      <path d="M 70 0 L 0 0 0 70" fill="none" stroke="${colors.cyan}" stroke-opacity="0.10" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="1920" height="1080" fill="url(#bg)"/>
  <rect width="1920" height="1080" fill="url(#grid)" opacity="0.8"/>
  <rect x="56" y="56" width="1808" height="968" fill="none" stroke="${colors.stroke}" stroke-width="2"/>
  ${extra}
</svg>`;
}

async function renderPng(file, svg) {
  await sharp(Buffer.from(svg)).png().toFile(file);
  return file;
}

async function buildCard({ id, lines }) {
  const png = path.join(buildDir, `${id}.png`);
  const output = path.join(buildDir, `${id}.mp4`);
  const svg = sceneShell(`
    <rect x="86" y="850" width="1748" height="2" fill="${colors.green}" opacity="0.55"/>
    ${text({ lines: [lines[0]], x: 120, y: 312, size: 68, color: colors.text, weight: 800 })}
    ${text({ lines: [lines[1]], x: 120, y: 414, size: 34, color: colors.cyan, weight: 700 })}
    ${text({ lines: [lines[2]], x: 120, y: 496, size: 28, color: colors.muted, weight: 500 })}
  `);
  await renderPng(png, svg);

  runFfmpeg([
    "-y",
    "-loop",
    "1",
    "-framerate",
    String(fps),
    "-t",
    String(id === "00-intro" ? introDuration : outroDuration),
    "-i",
    png,
    "-an",
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "23",
    "-pix_fmt",
    "yuv420p",
    "-r",
    String(fps),
    output,
  ]);

  return output;
}

async function buildTestAssets(test) {
  const basePng = path.join(buildDir, `${test.id}-base.png`);
  const overlayPng = path.join(buildDir, `${test.id}-overlay.png`);
  const phoneW = 560;
  const phoneH = 790;
  const phoneY = 212;
  const leftX = 334;
  const rightX = 1026;

  await renderPng(
    basePng,
    sceneShell(`
      <rect x="${leftX - 18}" y="${phoneY - 18}" width="${phoneW + 36}" height="${phoneH + 36}" rx="8" fill="${colors.panel}" opacity="0.96"/>
      <rect x="${rightX - 18}" y="${phoneY - 18}" width="${phoneW + 36}" height="${phoneH + 36}" rx="8" fill="${colors.panel}" opacity="0.96"/>
      <rect x="${leftX - 18}" y="${phoneY - 18}" width="${phoneW + 36}" height="4" fill="${colors.green}" opacity="0.95"/>
      <rect x="${rightX - 18}" y="${phoneY - 18}" width="${phoneW + 36}" height="4" fill="${test.rightAccent}" opacity="0.95"/>
    `),
  );

  const overlaySvg = `
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <rect x="56" y="56" width="1808" height="968" fill="none" stroke="${colors.stroke}" stroke-width="2"/>
  <rect x="${leftX - 18}" y="${phoneY - 18}" width="${phoneW + 36}" height="${phoneH + 36}" rx="8" fill="none" stroke="${colors.green}" stroke-opacity="0.35" stroke-width="2"/>
  <rect x="${rightX - 18}" y="${phoneY - 18}" width="${phoneW + 36}" height="${phoneH + 36}" rx="8" fill="none" stroke="${test.rightAccent}" stroke-opacity="0.35" stroke-width="2"/>
  ${text({ lines: [test.title], x: 76, y: 78, size: 36, color: colors.text, weight: 800 })}
  ${text({ lines: [test.subtitle], x: 76, y: 126, size: 24, color: colors.muted, weight: 500 })}
  ${text({ lines: [test.leftLabel], x: leftX, y: 174, size: 23, color: colors.green, weight: 700 })}
  ${text({ lines: [test.rightLabel], x: rightX, y: 174, size: 23, color: test.rightAccent, weight: 700 })}
  ${text({ lines: ["Full recordings preserved. Shorter device freezes after its own recording completes."], x: 76, y: 966, size: 20, color: colors.amber, weight: 600 })}
  ${text({ lines: [test.evidence], x: 76, y: 1018, size: 22, color: colors.text, weight: 600 })}
</svg>`;
  await renderPng(overlayPng, overlaySvg);

  return { basePng, overlayPng, phoneW, phoneH, phoneY, leftX, rightX };
}

async function buildTestClip(test) {
  const output = path.join(buildDir, `${test.id}.mp4`);
  const duration = Math.max(test.leftDuration, test.rightDuration);
  const leftPad = Math.max(0, duration - test.leftDuration);
  const rightPad = Math.max(0, duration - test.rightDuration);
  const { basePng, overlayPng, phoneW, phoneH, phoneY, leftX, rightX } = await buildTestAssets(test);

  const phoneFilter = (inputIndex, outputName, padDuration) => {
    const pad = padDuration > 0.02 ? `,tpad=stop_mode=clone:stop_duration=${padDuration.toFixed(3)}` : "";
    return `[${inputIndex}:v]setpts=PTS-STARTPTS,scale=${phoneW}:${phoneH}:force_original_aspect_ratio=decrease,pad=${phoneW}:${phoneH}:(ow-iw)/2:(oh-ih)/2:color=0x030808,setsar=1${pad},trim=duration=${duration.toFixed(3)},setpts=PTS-STARTPTS[${outputName}]`;
  };

  const filter = [
    phoneFilter(1, "left", leftPad),
    phoneFilter(2, "right", rightPad),
    `[0:v][left]overlay=x=${leftX}:y=${phoneY}:eof_action=pass[base1]`,
    `[base1][right]overlay=x=${rightX}:y=${phoneY}:eof_action=pass[base2]`,
    `[base2][3:v]overlay=x=0:y=0:eof_action=pass,format=yuv420p[v]`,
  ].join(";");

  runFfmpeg([
    "-y",
    "-loop",
    "1",
    "-framerate",
    String(fps),
    "-t",
    duration.toFixed(3),
    "-i",
    basePng,
    "-i",
    path.join(publicDir, test.left),
    "-i",
    path.join(publicDir, test.right),
    "-loop",
    "1",
    "-framerate",
    String(fps),
    "-t",
    duration.toFixed(3),
    "-i",
    overlayPng,
    "-filter_complex",
    filter,
    "-map",
    "[v]",
    "-t",
    duration.toFixed(3),
    "-r",
    String(fps),
    "-an",
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "24",
    "-pix_fmt",
    "yuv420p",
    output,
  ]);

  return output;
}

function concatVideo(parts, output) {
  const list = path.join(buildDir, "concat.txt");
  writeFileSync(list, parts.map((part) => `file '${part.replaceAll("'", "'\\''")}'`).join("\n"), "utf8");

  runFfmpeg(["-y", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", output]);
}

function buildAudio(language) {
  const label = language === "pt-BR" ? "pt-BR" : "en-US";
  const audioSegments = plannedAudioSegments(label);
  const output = path.join(buildDir, `mvp-tests-${label}.m4a`);
  const inputs = ["-f", "lavfi", "-t", totalDuration.toFixed(3), "-i", "anullsrc=r=48000:cl=stereo"];

  for (const segment of audioSegments) {
    inputs.push("-i", segment.audioFile);
  }

  const prepared = audioSegments.map((segment, index) => {
    const inputIndex = index + 1;
    const delayMs = Math.round(segment.at * 1000);
    return `[${inputIndex}:a]aresample=48000,pan=stereo|c0=c0|c1=c0,adelay=${delayMs}|${delayMs}[a${index}]`;
  });
  const mixInputs = ["[0:a]", ...audioSegments.map((_, index) => `[a${index}]`)].join("");
  const filter = `${prepared.join(";")};${mixInputs}amix=inputs=${audioSegments.length + 1}:duration=first:dropout_transition=0,loudnorm=I=-16:TP=-1.5:LRA=11[aout]`;

  runFfmpeg([
    "-y",
    ...inputs,
    "-filter_complex",
    filter,
    "-map",
    "[aout]",
    "-t",
    totalDuration.toFixed(3),
    "-c:a",
    "aac",
    "-b:a",
    "160k",
    output,
  ]);

  writeFileSync(
    path.join(buildDir, `mvp-tests-${label}-audio-schedule.json`),
    `${JSON.stringify(audioSegments.map(({ id, preferredAt, at, duration }) => ({ id, preferredAt, at, duration, end: at + duration })), null, 2)}\n`,
    "utf8",
  );
  return output;
}

function mux(baseVideo, audio, output) {
  runFfmpeg([
    "-y",
    "-i",
    baseVideo,
    "-i",
    audio,
    "-map",
    "0:v:0",
    "-map",
    "1:a:0",
    "-c:v",
    "copy",
    "-c:a",
    "copy",
    "-movflags",
    "+faststart",
    output,
  ]);
}

if (!ffmpegPath || !existsSync(ffmpegPath)) {
  throw new Error("ffmpeg-static did not provide a usable binary.");
}

rmSync(buildDir, { recursive: true, force: true });
mkdirSync(buildDir, { recursive: true });
mkdirSync(outDir, { recursive: true });

const intro = await buildCard({
  id: "00-intro",
  lines: [
    "AirPay MVP Test Evidence",
    "Real Android devices: online, hybrid and offline payment flows",
    "The original device recordings are preserved end to end.",
  ],
});
const clips = [];
for (const test of tests) {
  clips.push(await buildTestClip(test));
}
const outro = await buildCard({
  id: "05-outro",
  lines: [
    "AirPay MVP Coverage",
    "100% online, both hybrid modes, and offline promise with sync attempt",
    "Current caveat: final offline settlement still needs a clean no-pending replay.",
  ],
});

const baseVideo = path.join(buildDir, "airpay-mvp-tests-base.mp4");
concatVideo([intro, ...clips, outro], baseVideo);

const enAudio = buildAudio("en-US");
const ptAudio = buildAudio("pt-BR");

mux(baseVideo, enAudio, path.join(outDir, "airpay-mvp-tests-en-2026-05-10.mp4"));
mux(baseVideo, ptAudio, path.join(outDir, "airpay-mvp-tests-pt-BR-2026-05-10.mp4"));

console.log("MVP test compilation finished.");
console.log(`Base duration: ${totalDuration.toFixed(3)}s`);
console.log(`EN: ${path.join(outDir, "airpay-mvp-tests-en-2026-05-10.mp4")}`);
console.log(`PT-BR: ${path.join(outDir, "airpay-mvp-tests-pt-BR-2026-05-10.mp4")}`);
