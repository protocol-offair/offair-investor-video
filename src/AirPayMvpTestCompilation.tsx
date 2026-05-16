import type { CSSProperties } from "react";
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const fps = 30;
const s = (seconds: number) => Math.ceil(seconds * fps);

const colors = {
  bg: "#071011",
  panel: "rgba(10, 18, 22, 0.9)",
  panel2: "rgba(18, 22, 24, 0.88)",
  stroke: "rgba(222, 245, 238, 0.17)",
  text: "#f3fbf7",
  muted: "#94ada7",
  cyan: "#63e5d2",
  green: "#9cf064",
  amber: "#ffc857",
  red: "#ff6b6b",
  blue: "#7db7ff",
};

const introFrames = s(8);
const outroFrames = s(8);
const gapFrames = s(2);
const ease = Easing.bezier(0.16, 1, 0.3, 1);
const clamp = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

type Language = "pt-BR" | "en-US";

interface DeviceRecording {
  label: string;
  role: string;
  status: string;
  src: string;
  duration: number;
  accent: string;
}

interface TestSegment {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  amount: string;
  evidence: string[];
  duration: number;
  audioId: string;
  devices: [DeviceRecording, DeviceRecording];
}

const tests: TestSegment[] = [
  {
    id: "online",
    number: "01",
    title: "100% online",
    subtitle: "Both devices connected. Receiver armed first, sender transfers 0.01.",
    amount: "0.01 SOL",
    duration: 126.697078,
    audioId: "01-online",
    evidence: ["Samsung prepareReceiver", "POCO offlineSend", "No captured automation error"],
    devices: [
      {
        label: "POCO X7 Pro",
        role: "Sender",
        status: "ONLINE",
        src: "test-videos/01-online-poco.mp4",
        duration: 126.316278,
        accent: colors.green,
      },
      {
        label: "Samsung Tab S9 FE+",
        role: "Receiver",
        status: "ONLINE",
        src: "test-videos/01-online-samsung.mp4",
        duration: 126.697078,
        accent: colors.cyan,
      },
    ],
  },
  {
    id: "sender-online",
    number: "02",
    title: "Hybrid: sender online, receiver offline",
    subtitle: "Receiver prepared, then disconnected. Sender remains online and sends.",
    amount: "0.01 SOL",
    duration: 133.997178,
    audioId: "02-sender-online",
    evidence: ["Samsung reached PRONTO", "Samsung ping: Network is unreachable", "POCO stayed online"],
    devices: [
      {
        label: "POCO X7 Pro",
        role: "Sender",
        status: "ONLINE",
        src: "test-videos/02-hybrid-sender-online-poco.mp4",
        duration: 131.628522,
        accent: colors.green,
      },
      {
        label: "Samsung Tab S9 FE+",
        role: "Receiver",
        status: "OFFLINE AFTER ARM",
        src: "test-videos/02-hybrid-sender-online-samsung.mp4",
        duration: 133.997178,
        accent: colors.amber,
      },
    ],
  },
  {
    id: "receiver-online",
    number: "03",
    title: "Hybrid: receiver online, sender offline",
    subtitle: "Receiver stays connected. Sender disables Wi-Fi and mobile data before sending.",
    amount: "0.01 SOL",
    duration: 147.243167,
    audioId: "03-receiver-online",
    evidence: ["Samsung reached PRONTO", "POCO ping: Network is unreachable", "No captured automation error"],
    devices: [
      {
        label: "POCO X7 Pro",
        role: "Sender",
        status: "OFFLINE",
        src: "test-videos/03-hybrid-receiver-online-poco.mp4",
        duration: 147.243167,
        accent: colors.amber,
      },
      {
        label: "Samsung Tab S9 FE+",
        role: "Receiver",
        status: "ONLINE",
        src: "test-videos/03-hybrid-receiver-online-samsung.mp4",
        duration: 132.1056,
        accent: colors.cyan,
      },
    ],
  },
  {
    id: "offline-sync",
    number: "04",
    title: "100% offline, then sync attempt",
    subtitle: "Both devices disconnected. Local promise sent, then Samsung reconnects and syncProtocol runs.",
    amount: "0.01 SOL / OFFAIR",
    duration: 276.883989,
    audioId: "04-offline",
    evidence: ["Both pings: Network is unreachable", "Signed local promise sent", "syncProtocol triggered after reconnect"],
    devices: [
      {
        label: "POCO X7 Pro",
        role: "Sender",
        status: "OFFLINE",
        src: "test-videos/04-offline-sync-poco.mp4",
        duration: 268.640778,
        accent: colors.amber,
      },
      {
        label: "Samsung Tab S9 FE+",
        role: "Receiver",
        status: "OFFLINE, THEN ONLINE",
        src: "test-videos/04-offline-sync-samsung.mp4",
        duration: 276.883989,
        accent: colors.blue,
      },
    ],
  },
];

const timeline = tests.reduce<Array<TestSegment & { from: number; durationFrames: number }>>((acc, test, index) => {
  const previous = acc[index - 1];
  const from = previous ? previous.from + previous.durationFrames + gapFrames : introFrames;
  return [
    ...acc,
    {
      ...test,
      from,
      durationFrames: s(test.duration),
    },
  ];
}, []);

export const MVP_TEST_COMPILATION_FRAMES =
  introFrames + timeline.reduce((total, test) => total + test.durationFrames + gapFrames, 0) + outroFrames;

function audioPrefix(language: Language) {
  return language === "pt-BR" ? "mvp-tests-pt-BR" : "mvp-tests-en-US";
}

function LocalProgress({ durationFrames }: { durationFrames: number }) {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [0, durationFrames], [0, 1], clamp);
  const width = `${Math.round(progress * 1000) / 10}%`;
  return (
    <div
      style={{
        position: "absolute",
        left: 76,
        right: 76,
        bottom: 54,
        height: 5,
        background: "rgba(243,251,247,0.12)",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          width,
          height: "100%",
          background: `linear-gradient(90deg, ${colors.cyan}, ${colors.green}, ${colors.amber})`,
        }}
      />
    </div>
  );
}

function Background() {
  const frame = useCurrentFrame();
  const drift = interpolate(frame, [0, MVP_TEST_COMPILATION_FRAMES], [0, -240], clamp);

  return (
    <AbsoluteFill style={{ background: `linear-gradient(135deg, ${colors.bg}, #101515 58%, #171209)`, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          opacity: 0.38,
          backgroundImage:
            "linear-gradient(rgba(99,229,210,0.14) 1px, transparent 1px), linear-gradient(90deg, rgba(255,200,87,0.08) 1px, transparent 1px)",
          backgroundSize: "70px 70px",
          transform: `translate3d(${drift}px, ${drift / 2}px, 0)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 56,
          border: `1px solid ${colors.stroke}`,
        }}
      />
    </AbsoluteFill>
  );
}

function Intro({ language }: { language: Language }) {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 24], [0, 1], { ...clamp, easing: ease });
  const y = interpolate(frame, [0, 36], [28, 0], { ...clamp, easing: ease });

  return (
    <AbsoluteFill style={{ opacity, transform: `translateY(${y}px)`, color: colors.text, padding: 92, fontFamily: "Inter, Arial, sans-serif" }}>
      <div style={{ fontSize: 24, color: colors.cyan, fontWeight: 800, textTransform: "uppercase" }}>AirPay MVP Tests</div>
      <div style={{ marginTop: 28, fontSize: 84, lineHeight: 0.98, fontWeight: 880, maxWidth: 1180 }}>
        Real Android payment-flow evidence
      </div>
      <div style={{ marginTop: 34, fontSize: 31, lineHeight: 1.35, color: colors.muted, maxWidth: 1000 }}>
        {language === "pt-BR"
          ? "POCO X7 Pro como sender e Samsung Tab S9 FE+ como receiver. Cada teste preserva as gravações completas dos dois dispositivos."
          : "POCO X7 Pro as sender and Samsung Tab S9 FE+ as receiver. Each test preserves the full recordings from both devices."}
      </div>
      <div style={{ position: "absolute", left: 92, bottom: 86, color: colors.muted, fontSize: 24 }}>
        ADB controlled. No Maestro. Notifications suppressed.
      </div>
    </AbsoluteFill>
  );
}

function TestScene({ test }: { test: TestSegment & { durationFrames: number } }) {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 28, test.durationFrames - 18, test.durationFrames], [0, 1, 1, 0], {
    ...clamp,
    easing: ease,
  });
  const y = interpolate(frame, [0, 28], [20, 0], { ...clamp, easing: ease });

  return (
    <AbsoluteFill
      style={{
        opacity,
        transform: `translateY(${y}px)`,
        padding: "58px 76px 76px",
        color: colors.text,
        fontFamily: "Inter, Arial, sans-serif",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 32 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <span style={{ color: colors.cyan, fontSize: 24, fontWeight: 900 }}>TEST {test.number}</span>
            <span style={pillStyle(colors.green)}>FULL RECORDINGS PRESERVED</span>
          </div>
          <h1 style={{ margin: "14px 0 0", fontSize: 52, lineHeight: 1.02, letterSpacing: 0 }}>{test.title}</h1>
          <p style={{ margin: "12px 0 0", fontSize: 23, lineHeight: 1.25, color: colors.muted, maxWidth: 960 }}>
            {test.subtitle}
          </p>
        </div>
        <div style={{ ...panelStyle, minWidth: 290, padding: "18px 22px" }}>
          <div style={{ fontSize: 18, color: colors.muted, fontWeight: 700 }}>Amount</div>
          <div style={{ marginTop: 6, fontSize: 34, fontWeight: 900, color: colors.amber }}>{test.amount}</div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 34, marginTop: 30, alignItems: "stretch", justifyContent: "center" }}>
        {test.devices.map((device) => (
          <DevicePanel key={device.src} device={device} segmentFrames={test.durationFrames} />
        ))}
        <EvidencePanel evidence={test.evidence} />
      </div>

      <LocalProgress durationFrames={test.durationFrames} />
    </AbsoluteFill>
  );
}

function DevicePanel({ device, segmentFrames }: { device: DeviceRecording; segmentFrames: number }) {
  const frame = useCurrentFrame();
  const videoFrames = Math.min(s(device.duration), segmentFrames);
  const completed = frame >= videoFrames;

  return (
    <div style={{ ...panelStyle, width: 535, height: 792, padding: 18, position: "relative" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 24, fontWeight: 860 }}>{device.label}</div>
          <div style={{ marginTop: 4, fontSize: 17, color: colors.muted }}>{device.role}</div>
        </div>
        <span style={pillStyle(device.accent)}>{device.status}</span>
      </div>
      <div
        style={{
          position: "relative",
          height: 690,
          border: `1px solid ${colors.stroke}`,
          background: "#050909",
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {!completed ? (
          <Sequence durationInFrames={videoFrames} layout="none">
            <OffthreadVideo
              src={staticFile(device.src)}
              muted
              style={{
                width: "100%",
                height: "100%",
                objectFit: "contain",
              }}
            />
          </Sequence>
        ) : (
          <div style={{ padding: 34, textAlign: "center" }}>
            <div style={{ color: device.accent, fontSize: 19, fontWeight: 900 }}>DEVICE RECORDING COMPLETE</div>
            <div style={{ marginTop: 12, color: colors.muted, fontSize: 17, lineHeight: 1.35 }}>
              The paired test keeps running until the longer device recording finishes.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function EvidencePanel({ evidence }: { evidence: string[] }) {
  return (
    <div style={{ ...panelStyle, width: 460, height: 792, padding: 26 }}>
      <div style={{ color: colors.cyan, fontSize: 20, fontWeight: 900, textTransform: "uppercase" }}>Evidence notes</div>
      <div style={{ marginTop: 26, display: "flex", flexDirection: "column", gap: 18 }}>
        {evidence.map((item, index) => (
          <div key={item} style={{ display: "grid", gridTemplateColumns: "34px 1fr", gap: 14, alignItems: "start" }}>
            <div
              style={{
                width: 34,
                height: 34,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "rgba(99,229,210,0.12)",
                color: colors.cyan,
                fontSize: 17,
                fontWeight: 900,
              }}
            >
              {index + 1}
            </div>
            <div style={{ fontSize: 24, lineHeight: 1.25 }}>{item}</div>
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", left: 26, right: 26, bottom: 26, color: colors.muted, fontSize: 18, lineHeight: 1.35 }}>
        Usable recordings only. Failed 02 and 02b attempts are excluded by the manifest.
      </div>
    </div>
  );
}

function Outro({ language }: { language: Language }) {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 28], [0, 1], { ...clamp, easing: ease });

  return (
    <AbsoluteFill style={{ opacity, color: colors.text, padding: 92, fontFamily: "Inter, Arial, sans-serif" }}>
      <div style={{ color: colors.green, fontSize: 24, fontWeight: 900, textTransform: "uppercase" }}>MVP status</div>
      <div style={{ marginTop: 24, fontSize: 68, lineHeight: 1.04, maxWidth: 1220, fontWeight: 900 }}>
        {language === "pt-BR"
          ? "Online, híbrido e offline foram demonstrados em dispositivos reais."
          : "Online, hybrid, and offline flows were demonstrated on real devices."}
      </div>
      <div style={{ marginTop: 28, fontSize: 30, lineHeight: 1.35, color: colors.muted, maxWidth: 1160 }}>
        {language === "pt-BR"
          ? "A próxima evidência deve fechar a reconciliação final sem compromisso pendente ao final do sync."
          : "The next evidence pass should close final reconciliation with no pending commitment after sync."}
      </div>
      <div style={{ position: "absolute", left: 92, bottom: 82, fontSize: 24, color: colors.muted }}>
        airpay.digital-directive.com  |  github.com/cardozoarthur/airpay
      </div>
    </AbsoluteFill>
  );
}

function AudioTrack({ language }: { language: Language }) {
  const prefix = audioPrefix(language);
  const offline = timeline.find((test) => test.id === "offline-sync");

  return (
    <>
      <Sequence from={s(1)} layout="none">
        <Audio src={staticFile(`audio/${prefix}-00-intro.mp3`)} />
      </Sequence>
      {timeline.map((test) => (
        <Sequence key={test.id} from={test.from + s(2)} layout="none">
          <Audio src={staticFile(`audio/${prefix}-${test.audioId}.mp3`)} />
        </Sequence>
      ))}
      {offline ? (
        <Sequence from={offline.from + s(104)} layout="none">
          <Audio src={staticFile(`audio/${prefix}-04-sync-note.mp3`)} />
        </Sequence>
      ) : null}
      <Sequence from={MVP_TEST_COMPILATION_FRAMES - outroFrames + s(1)} layout="none">
        <Audio src={staticFile(`audio/${prefix}-05-outro.mp3`)} />
      </Sequence>
    </>
  );
}

function pillStyle(color: string): CSSProperties {
  return {
    border: `1px solid ${color}`,
    color,
    background: `${color}1c`,
    padding: "8px 11px",
    fontSize: 14,
    fontWeight: 900,
    letterSpacing: 0,
    whiteSpace: "nowrap",
  };
}

const panelStyle: CSSProperties = {
  border: `1px solid ${colors.stroke}`,
  background: colors.panel,
  boxShadow: "0 24px 70px rgba(0,0,0,0.35)",
  backdropFilter: "blur(14px)",
};

export function AirPayMvpTestCompilation({ language }: { language: Language }) {
  const { durationInFrames } = useVideoConfig();

  return (
    <AbsoluteFill>
      <Background />
      <AudioTrack language={language} />
      <Sequence durationInFrames={introFrames}>
        <Intro language={language} />
      </Sequence>
      {timeline.map((test) => (
        <Sequence key={test.id} from={test.from} durationInFrames={test.durationFrames}>
          <TestScene test={test} />
        </Sequence>
      ))}
      <Sequence from={durationInFrames - outroFrames} durationInFrames={outroFrames}>
        <Outro language={language} />
      </Sequence>
    </AbsoluteFill>
  );
}
