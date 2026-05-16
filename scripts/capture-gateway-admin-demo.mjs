import { spawn } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { WebSocket } from "ws";

const outputDir = path.resolve("public/gateway-admin-demo");
const userDataDir = `/tmp/airpay-gateway-admin-video-${process.pid}`;
const debugPort = Number(process.env.AIRPAY_GATEWAY_CHROME_DEBUG_PORT ?? 9228);
const adminUrl = process.env.AIRPAY_GATEWAY_ADMIN_URL ?? "http://127.0.0.1:3015/gateway/admin";

const demoState = {
  apiBase: process.env.AIRPAY_GATEWAY_API_BASE ?? "http://127.0.0.1:8001",
  merchantKey: process.env.AIRPAY_GATEWAY_DEMO_API_KEY ?? "airpay_gateway_dev_key",
  adminKey: process.env.AIRPAY_GATEWAY_ADMIN_KEY ?? "airpay_gateway_admin_dev_key",
  amount: "0.01",
  orderId: `video-${Date.now().toString(36)}`,
  webhookUrl: "",
  webhookSecret: "",
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class CdpClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.nextId = 1;
    this.pending = new Map();
    this.events = new Map();
  }

  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    this.ws.on("message", (data) => {
      const message = JSON.parse(data.toString("utf8"));
      if (message.id && this.pending.has(message.id)) {
        const { resolve, reject } = this.pending.get(message.id);
        this.pending.delete(message.id);
        if (message.error) reject(new Error(`${message.error.message}: ${message.error.data ?? ""}`));
        else resolve(message.result);
        return;
      }

      const listeners = this.events.get(message.method);
      if (listeners?.length) {
        const listener = listeners.shift();
        listener(message.params ?? {});
      }
    });

    await new Promise((resolve, reject) => {
      this.ws.once("open", resolve);
      this.ws.once("error", reject);
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      setTimeout(() => {
        if (!this.pending.has(id)) return;
        this.pending.delete(id);
        reject(new Error(`CDP timeout: ${method}`));
      }, 12000);
    });
  }

  waitEvent(method, timeout = 12000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`CDP event timeout: ${method}`)), timeout);
      const listeners = this.events.get(method) ?? [];
      listeners.push((params) => {
        clearTimeout(timer);
        resolve(params);
      });
      this.events.set(method, listeners);
    });
  }

  close() {
    this.ws?.close();
  }
}

async function waitForChrome() {
  const endpoint = `http://127.0.0.1:${debugPort}/json/list`;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(endpoint);
      if (response.ok) {
        const targets = await response.json();
        const page = targets.find((target) => target.type === "page" && target.webSocketDebuggerUrl);
        if (page) return page;
      }
    } catch {
      await sleep(250);
    }
  }
  throw new Error("Chrome did not expose the debugging endpoint.");
}

async function waitForExpression(cdp, expression, timeout = 12000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    const result = await cdp.send("Runtime.evaluate", {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (result.result?.value) return;
    await sleep(250);
  }
  throw new Error(`Timed out waiting for expression: ${expression}`);
}

async function evaluate(cdp, expression) {
  return cdp.send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
}

async function clickButton(cdp, label) {
  const escaped = JSON.stringify(label);
  const result = await evaluate(
    cdp,
    `(() => {
      const button = Array.from(document.querySelectorAll("button")).find((item) => item.textContent.includes(${escaped}));
      if (!button || button.disabled) return false;
      button.click();
      return true;
    })()`,
  );
  if (!result.result?.value) {
    throw new Error(`Button unavailable: ${label}`);
  }
}

async function capture(cdp, fileName) {
  const screenshot = await cdp.send("Page.captureScreenshot", {
    format: "png",
    fromSurface: true,
    captureBeyondViewport: false,
  });
  writeFileSync(path.join(outputDir, fileName), Buffer.from(screenshot.data, "base64"));
  console.log(`captured ${fileName}`);
}

async function main() {
  mkdirSync(outputDir, { recursive: true });
  rmSync(userDataDir, { recursive: true, force: true });

  const chrome = spawn("google-chrome", [
    "--headless=old",
    "--no-sandbox",
    "--disable-gpu",
    "--disable-dev-shm-usage",
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${userDataDir}`,
    "--window-size=1440,1000",
    "about:blank",
  ], { stdio: ["ignore", "ignore", "pipe"] });

  chrome.stderr.on("data", (chunk) => {
    const line = chunk.toString("utf8");
    if (!line.includes("DevTools listening") && !line.includes("global descriptor lookup")) {
      process.stderr.write(line);
    }
  });

  let cdp;
  try {
    const page = await waitForChrome();
    cdp = new CdpClient(page.webSocketDebuggerUrl);
    await cdp.connect();
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1440,
      height: 1000,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const loaded = cdp.waitEvent("Page.loadEventFired");
    await cdp.send("Page.navigate", { url: adminUrl });
    await loaded;
    await waitForExpression(cdp, `document.body.innerText.includes("AirPay Gateway Admin")`);

    await evaluate(
      cdp,
      `localStorage.setItem("airpay.gateway.admin.v1", ${JSON.stringify(JSON.stringify(demoState))}); location.reload();`,
    );
    await cdp.waitEvent("Page.loadEventFired");
    await waitForExpression(
      cdp,
      `Array.from(document.querySelectorAll("input")).some((input) => input.value === ${JSON.stringify(demoState.adminKey)})`,
    );

    await clickButton(cdp, "Atualizar");
    await waitForExpression(cdp, `document.body.innerText.includes("Painel atualizado.") || document.body.innerText.includes("Dry-run")`);
    await sleep(500);
    await capture(cdp, "01-overview.png");

    await clickButton(cdp, "Criar intent");
    await waitForExpression(cdp, `document.body.innerText.includes("Intent criada")`, 14000);
    await sleep(500);
    await capture(cdp, "02-created-intent.png");

    await evaluate(cdp, `window.scrollTo(0, 520); true`);
    await sleep(500);
    await capture(cdp, "03-intent-details.png");

    await evaluate(cdp, `window.scrollTo(0, 1020); true`);
    await sleep(500);
    await capture(cdp, "04-ledgers.png");

    await evaluate(cdp, `window.scrollTo(0, 0); true`);
    await sleep(400);
    await clickButton(cdp, "Rodar worker");
    await waitForExpression(cdp, `document.body.innerText.includes("Confirmados no tick")`, 14000);
    await sleep(500);
    await capture(cdp, "05-worker.png");
  } finally {
    cdp?.close();
    chrome.kill("SIGTERM");
    await sleep(500);
    if (!chrome.killed) chrome.kill("SIGKILL");
    rmSync(userDataDir, { recursive: true, force: true });
  }
}

await main();
