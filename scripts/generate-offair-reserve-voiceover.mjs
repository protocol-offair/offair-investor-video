import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const investorRoot = path.resolve(scriptDir, "..");
const speechUrl = process.env.PAPERCLIP_SPEECH_URL ?? "http://127.0.0.1:18091";
const outputDir = path.join(investorRoot, "public/audio");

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

async function main() {
  mkdirSync(outputDir, { recursive: true });
  const text = readFileSync(path.join(scriptDir, "onboarding-voiceovers/en-US/offair-reserve.txt"), "utf8").trim();
  const response = await fetch(`${speechUrl}/synthesize`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-paperclip-speech-token": readSpeechToken(),
    },
    body: JSON.stringify({
      text,
      language: "en-US",
      voiceId: "en_US-lessac-medium",
      format: "mp3",
    }),
  });

  if (!response.ok) {
    throw new Error(`Paperclip speech failed: ${response.status} ${await response.text()}`);
  }

  const payload = await response.json();
  const outputPath = path.join(outputDir, "airpay-offair-reserve-en-US.mp3");
  writeFileSync(outputPath, Buffer.from(payload.audioBase64, "base64"));
  console.log(`en-US: ${payload.voiceId} -> ${outputPath} (${payload.durationSec?.toFixed?.(2) ?? "?"}s)`);
}

await main();
