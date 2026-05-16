import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const speechUrl = process.env.PAPERCLIP_SPEECH_URL ?? "http://127.0.0.1:18091";
const outputDir = path.resolve("public/audio");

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
  const text = readFileSync("scripts/gateway-admin-voiceover.pt-BR.txt", "utf8").trim();
  const response = await fetch(`${speechUrl}/synthesize`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-paperclip-speech-token": readSpeechToken(),
    },
    body: JSON.stringify({
      text,
      language: "pt-BR",
      voiceId: "pt_BR-faber-medium",
      format: "mp3",
    }),
  });

  if (!response.ok) {
    throw new Error(`Paperclip speech failed: ${response.status} ${await response.text()}`);
  }

  const payload = await response.json();
  mkdirSync(outputDir, { recursive: true });
  const outputPath = path.join(outputDir, "airpay-gateway-admin-demo-pt-BR.mp3");
  writeFileSync(outputPath, Buffer.from(payload.audioBase64, "base64"));
  console.log(`pt-BR: ${payload.voiceId} -> ${outputPath} (${payload.durationSec?.toFixed?.(2) ?? "?"}s)`);
}

await main();
