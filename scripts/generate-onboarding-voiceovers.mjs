import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const speechUrl = process.env.PAPERCLIP_SPEECH_URL ?? "http://127.0.0.1:18091";
const outputDir = path.resolve("public/audio");

const jobs = [
  {
    input: "scripts/onboarding-voiceovers/en-US/setup.txt",
    output: "airpay-onboarding-setup-en-US.mp3",
    language: "en-US",
    voiceId: "en_US-lessac-medium",
  },
  {
    input: "scripts/onboarding-voiceovers/en-US/receive.txt",
    output: "airpay-onboarding-receive-en-US.mp3",
    language: "en-US",
    voiceId: "en_US-lessac-medium",
  },
  {
    input: "scripts/onboarding-voiceovers/en-US/pay.txt",
    output: "airpay-onboarding-pay-en-US.mp3",
    language: "en-US",
    voiceId: "en_US-lessac-medium",
  },
  {
    input: "scripts/onboarding-voiceovers/pt-BR/setup.txt",
    output: "airpay-onboarding-setup-pt-BR.mp3",
    language: "pt-BR",
    voiceId: "pt_BR-faber-medium",
  },
  {
    input: "scripts/onboarding-voiceovers/pt-BR/receive.txt",
    output: "airpay-onboarding-receive-pt-BR.mp3",
    language: "pt-BR",
    voiceId: "pt_BR-faber-medium",
  },
  {
    input: "scripts/onboarding-voiceovers/pt-BR/pay.txt",
    output: "airpay-onboarding-pay-pt-BR.mp3",
    language: "pt-BR",
    voiceId: "pt_BR-faber-medium",
  },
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
  const outputPath = path.join(outputDir, job.output);
  writeFileSync(outputPath, Buffer.from(payload.audioBase64, "base64"));
  console.log(`${job.language}: ${payload.voiceId} -> ${outputPath} (${payload.durationSec?.toFixed?.(2) ?? "?"}s)`);
}

mkdirSync(outputDir, { recursive: true });
const token = readSpeechToken();
for (const job of jobs) {
  await synthesize(job, token);
}
