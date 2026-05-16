import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const speechUrl = process.env.PAPERCLIP_SPEECH_URL ?? "http://127.0.0.1:18091";
const outputDir = path.resolve("public/audio");

const jobs = [
  ...[
    "00-intro",
    "01-online",
    "02-sender-online",
    "03-receiver-online",
    "04-offline",
    "04-sync-note",
    "05-outro",
  ].flatMap((segment) => [
    {
      input: `scripts/mvp-test-voiceovers/pt-BR/${segment}.txt`,
      output: `mvp-tests-pt-BR-${segment}.mp3`,
      language: "pt-BR",
      voiceId: "pt_BR-faber-medium",
    },
    {
      input: `scripts/mvp-test-voiceovers/en-US/${segment}.txt`,
      output: `mvp-tests-en-US-${segment}.mp3`,
      language: "en-US",
      voiceId: "en_US-lessac-medium",
    },
  ]),
];

function readSpeechToken() {
  if (process.env.PAPERCLIP_SPEECH_TOKEN) {
    return process.env.PAPERCLIP_SPEECH_TOKEN;
  }

  const secretBase64 = execFileSync("kubectl", [
    "-n",
    "paperclip",
    "get",
    "secret",
    "paperclip-secrets",
    "-o",
    "jsonpath={.data.BETTER_AUTH_SECRET}",
  ]).toString("utf8");
  const secret = Buffer.from(secretBase64, "base64").toString("utf8").trim();
  return createHash("sha256").update(`${secret}:paperclip:speech`).digest("hex");
}

async function synthesize(job, token) {
  const text = readFileSync(job.input, "utf8").trim();
  const response = await fetch(`${speechUrl}/synthesize`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-paperclip-speech-token": token,
    },
    body: JSON.stringify({
      text,
      language: job.language,
      voiceId: job.voiceId,
      format: "mp3",
    }),
  });

  if (!response.ok) {
    throw new Error(`Paperclip speech failed for ${job.language}: ${response.status} ${await response.text()}`);
  }

  const payload = await response.json();
  const audio = Buffer.from(payload.audioBase64, "base64");
  const outputPath = path.join(outputDir, job.output);
  writeFileSync(outputPath, audio);
  console.log(
    `${job.language}: ${payload.voiceId} -> ${outputPath} (${payload.durationSec?.toFixed?.(2) ?? "?"}s)`,
  );
}

mkdirSync(outputDir, { recursive: true });
const token = readSpeechToken();
for (const job of jobs) {
  await synthesize(job, token);
}
