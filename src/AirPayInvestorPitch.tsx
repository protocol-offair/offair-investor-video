import type { CSSProperties, ReactNode } from "react";
import {
  AbsoluteFill,
  Easing,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const colors = {
  ink: "#06100f",
  ink2: "#0a171c",
  panel: "rgba(10, 24, 28, 0.82)",
  panel2: "rgba(17, 19, 14, 0.82)",
  line: "rgba(173, 235, 216, 0.18)",
  text: "#eef8f4",
  muted: "#9fb9b4",
  cyan: "#65e4d5",
  mint: "#a6f25f",
  amber: "#ffc857",
  coral: "#ff6b6b",
  violet: "#b390ff",
};

const seconds = (value: number) => Math.round(value * 30);

const scenes = [
  { id: "title", from: 0, duration: 8 },
  { id: "market", from: 8, duration: 14 },
  { id: "gap", from: 22, duration: 14 },
  { id: "solution", from: 36, duration: 16 },
  { id: "offline", from: 52, duration: 16 },
  { id: "architecture", from: 68, duration: 14 },
  { id: "trust", from: 82, duration: 14 },
  { id: "proof", from: 96, duration: 12 },
  { id: "cta", from: 108, duration: 8 },
] as const;

type SceneId = (typeof scenes)[number]["id"];

const ease = Easing.bezier(0.16, 1, 0.3, 1);

const clamp = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

const panelBase: CSSProperties = {
  border: `1px solid ${colors.line}`,
  background: colors.panel,
  boxShadow: "0 24px 90px rgba(0, 0, 0, 0.3)",
  backdropFilter: "blur(16px)",
};

function useLocalProgress(duration: number) {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [0, duration], [0, 1], {
    ...clamp,
    easing: ease,
  });
  const enter = interpolate(frame, [0, 18], [0, 1], { ...clamp, easing: ease });
  const exit = interpolate(frame, [duration - 18, duration], [1, 0], {
    ...clamp,
    easing: ease,
  });
  return { frame, progress, opacity: Math.min(enter, exit) };
}

function Background() {
  const frame = useCurrentFrame();
  const drift = interpolate(frame, [0, seconds(116)], [0, -180], clamp);
  const pulse = interpolate(Math.sin(frame / 36), [-1, 1], [0.18, 0.52], clamp);

  return (
    <AbsoluteFill
      style={{
        background:
          `linear-gradient(135deg, ${colors.ink} 0%, ${colors.ink2} 48%, #121008 100%)`,
        overflow: "hidden",
      }}
    >
      <AbsoluteFill
        style={{
          opacity: 0.5,
          backgroundImage:
            "linear-gradient(rgba(101,228,213,0.11) 1px, transparent 1px), linear-gradient(90deg, rgba(166,242,95,0.07) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
          transform: `translate3d(${drift}px, ${drift / 3}px, 0)`,
        }}
      />
      <AbsoluteFill
        style={{
          opacity: 0.48,
          background:
            "linear-gradient(90deg, transparent 0%, rgba(101,228,213,0.12) 30%, transparent 60%), linear-gradient(180deg, transparent 0%, rgba(255,200,87,0.08) 65%, transparent 100%)",
          transform: `translate3d(${drift / 2}px, 0, 0)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 72,
          border: `1px solid rgba(238,248,244,${pulse})`,
          opacity: 0.16,
        }}
      />
      <CircuitField />
    </AbsoluteFill>
  );
}

function CircuitField() {
  const frame = useCurrentFrame();
  const points = [
    [168, 180, colors.cyan],
    [412, 812, colors.mint],
    [720, 248, colors.amber],
    [1080, 820, colors.violet],
    [1450, 220, colors.coral],
    [1660, 710, colors.cyan],
    [1260, 480, colors.mint],
  ] as const;

  return (
    <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} viewBox="0 0 1920 1080">
      {points.map(([x, y, color], index) => {
        const phase = (frame + index * 17) % 90;
        const opacity = interpolate(phase, [0, 30, 90], [0.18, 0.7, 0.18], clamp);
        return (
          <g key={`${x}-${y}`} opacity={opacity}>
            <rect x={x - 7} y={y - 7} width={14} height={14} fill={color} rx={2} />
            <path
              d={`M ${x} ${y} H ${x + 124 - index * 8} V ${y + (index % 2 === 0 ? 86 : -76)}`}
              fill="none"
              stroke={color}
              strokeWidth={2}
              strokeOpacity={0.34}
            />
          </g>
        );
      })}
    </svg>
  );
}

function Shell({ children, duration, label }: { children: ReactNode; duration: number; label: string }) {
  const { frame, opacity } = useLocalProgress(duration);
  const y = interpolate(frame, [0, 24], [28, 0], { ...clamp, easing: ease });

  return (
    <AbsoluteFill
      style={{
        opacity,
        transform: `translateY(${y}px)`,
        padding: "70px 88px",
        fontFamily:
          'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        color: colors.text,
      }}
    >
      <TopBar label={label} />
      {children}
      <Footer />
    </AbsoluteFill>
  );
}

function TopBar({ label }: { label: string }) {
  return (
    <div
      style={{
        position: "absolute",
        top: 44,
        left: 88,
        right: 88,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        fontSize: 22,
        color: colors.muted,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <LogoMark size={36} />
        <strong style={{ color: colors.text, fontWeight: 720 }}>AirPay</strong>
        <span style={{ color: colors.muted }}>{label}</span>
      </div>
      <div style={{ color: colors.muted }}>Frontier Hackathon 2026</div>
    </div>
  );
}

function Footer() {
  return (
    <div
      style={{
        position: "absolute",
        left: 88,
        right: 88,
        bottom: 42,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        color: "rgba(238,248,244,0.62)",
        fontSize: 20,
      }}
    >
      <span>airpay.digital-directive.com</span>
      <span>github.com/cardozoarthur/airpay</span>
    </div>
  );
}

function LogoMark({ size = 64 }: { size?: number }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size / 6,
        background:
          "linear-gradient(135deg, rgba(101,228,213,0.92), rgba(166,242,95,0.9) 52%, rgba(255,200,87,0.92))",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "#06100f",
        fontWeight: 900,
        fontSize: size * 0.44,
      }}
    >
      A
    </div>
  );
}

function SceneTitle({
  kicker,
  title,
  body,
  maxWidth = 980,
}: {
  kicker: string;
  title: string;
  body?: string;
  maxWidth?: number;
}) {
  const frame = useCurrentFrame();
  const titleY = interpolate(frame, [6, 26], [32, 0], { ...clamp, easing: ease });
  const bodyOpacity = interpolate(frame, [20, 46], [0, 1], { ...clamp, easing: ease });

  return (
    <div style={{ maxWidth }}>
      <div
        style={{
          color: colors.cyan,
          fontSize: 26,
          fontWeight: 760,
          textTransform: "uppercase",
          marginBottom: 24,
        }}
      >
        {kicker}
      </div>
      <h1
        style={{
          margin: 0,
          fontSize: 92,
          lineHeight: 0.98,
          letterSpacing: 0,
          fontWeight: 860,
          transform: `translateY(${titleY}px)`,
        }}
      >
        {title}
      </h1>
      {body ? (
        <p
          style={{
            marginTop: 28,
            color: colors.muted,
            fontSize: 32,
            lineHeight: 1.32,
            opacity: bodyOpacity,
          }}
        >
          {body}
        </p>
      ) : null}
    </div>
  );
}

function TitleScene({ duration }: { duration: number }) {
  const frame = useCurrentFrame();
  const scale = spring({ frame, fps: 30, config: { damping: 18, stiffness: 120 } });
  const lineWidth = interpolate(frame, [26, 70], [0, 760], { ...clamp, easing: ease });

  return (
    <Shell duration={duration} label="Investor motion deck">
      <div
        style={{
          height: "100%",
          display: "grid",
          gridTemplateColumns: "1fr 520px",
          alignItems: "center",
          gap: 70,
        }}
      >
        <div>
          <div style={{ transform: `scale(${scale})`, transformOrigin: "left center" }}>
            <SceneTitle
              kicker="Resilient P2P payments"
              title="Payments that keep moving."
              body="Online settlement, hybrid recovery, and signed offline promises in one self-custody wallet."
              maxWidth={1080}
            />
          </div>
          <div
            style={{
              marginTop: 42,
              width: lineWidth,
              height: 4,
              background: `linear-gradient(90deg, ${colors.cyan}, ${colors.mint}, ${colors.amber})`,
            }}
          />
        </div>
        <ModeDial />
      </div>
    </Shell>
  );
}

function ModeDial() {
  const frame = useCurrentFrame();
  const modes = [
    ["ONLINE", colors.cyan, 0],
    ["HYBRID", colors.amber, 1],
    ["OFFLINE", colors.mint, 2],
  ] as const;
  const rotation = interpolate(frame, [0, seconds(8)], [-18, 22], clamp);

  return (
    <div
      style={{
        ...panelBase,
        height: 520,
        borderRadius: 8,
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 44,
          border: "1px solid rgba(238,248,244,0.18)",
          transform: `rotate(${rotation}deg)`,
        }}
      />
      {modes.map(([label, color, index]) => {
        const y = 96 + index * 132;
        const opacity = interpolate(frame, [18 + index * 12, 38 + index * 12], [0, 1], {
          ...clamp,
          easing: ease,
        });
        return (
          <div
            key={label}
            style={{
              position: "absolute",
              left: 52,
              right: 52,
              top: y,
              height: 72,
              display: "flex",
              alignItems: "center",
              gap: 22,
              opacity,
            }}
          >
            <div style={{ width: 20, height: 20, background: color, borderRadius: 3 }} />
            <span style={{ fontSize: 36, fontWeight: 820 }}>{label}</span>
          </div>
        );
      })}
    </div>
  );
}

function MarketScene({ duration }: { duration: number }) {
  return (
    <Shell duration={duration} label="Market signal">
      <Grid2>
        <SceneTitle
          kicker="The opportunity"
          title="Digital payments scaled. Resilience did not."
          body="Wallet value is moving into the tens of trillions, yet connectivity remains a single operational dependency."
        />
        <div style={{ display: "grid", gap: 20 }}>
          <Metric value="$13.9T" label="digital wallet transaction value in 2023" accent={colors.cyan} />
          <Metric value=">$25T" label="projected digital wallet value by 2027" accent={colors.mint} />
          <Metric value="24/7" label="user expectation, even when networks fail" accent={colors.amber} />
        </div>
      </Grid2>
    </Shell>
  );
}

function GapScene({ duration }: { duration: number }) {
  const frame = useCurrentFrame();
  const outage = interpolate(frame, [36, 130, 260], [0.1, 1, 0.35], clamp);
  const labels = ["Rural coverage", "Large events", "Transit", "Disaster response"];

  return (
    <Shell duration={duration} label="Resilience gap">
      <Grid2>
        <SceneTitle
          kicker="The failure mode"
          title="When networks fail, commerce stops."
          body="Cash survives disconnection. Most digital payment stacks still do not."
        />
        <div style={{ ...panelBase, borderRadius: 8, height: 620, padding: 34, position: "relative" }}>
          <NetworkVisual outage={outage} />
          <div style={{ position: "absolute", bottom: 34, left: 34, right: 34, display: "grid", gap: 12 }}>
            {labels.map((label, index) => (
              <Pill key={label} text={label} accent={[colors.coral, colors.amber, colors.cyan, colors.mint][index]} />
            ))}
          </div>
        </div>
      </Grid2>
    </Shell>
  );
}

function SolutionScene({ duration }: { duration: number }) {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [10, 330], [0, 1], clamp);

  return (
    <Shell duration={duration} label="Product strategy">
      <SceneTitle
        kicker="AirPay solution"
        title="Route each payment through the safest available path."
        body="Online when possible. Hybrid when one side can sync. Offline promises when both sides are disconnected."
        maxWidth={1500}
      />
      <div style={{ marginTop: 54, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 22 }}>
        <RouteCard title="Online" body="Real-time Solana submission and immediate settlement." accent={colors.cyan} delay={0} />
        <RouteCard title="Hybrid" body="One device stays connected and anchors the transaction path." accent={colors.amber} delay={12} />
        <RouteCard title="Offline" body="A signed, bounded promise waits for deferred reconciliation." accent={colors.mint} delay={24} />
      </div>
      <div style={{ marginTop: 40, height: 8, background: "rgba(238,248,244,0.1)", overflow: "hidden" }}>
        <div
          style={{
            width: `${progress * 100}%`,
            height: "100%",
            background: `linear-gradient(90deg, ${colors.cyan}, ${colors.amber}, ${colors.mint})`,
          }}
        />
      </div>
    </Shell>
  );
}

function OfflineScene({ duration }: { duration: number }) {
  const steps = [
    ["01", "NFC bootstrap", "nearby identity exchange"],
    ["02", "BLE payload", "local encrypted transfer"],
    ["03", "Signed promise", "wallet and device signatures"],
    ["04", "Risk limits", "amount, count, reserve capacity"],
    ["05", "Journal + sync", "tamper-evident record to Solana"],
  ] as const;

  return (
    <Shell duration={duration} label="Offline protocol">
      <Grid2>
        <SceneTitle
          kicker="Offline mode"
          title="Bounded risk, not blind trust."
          body="AirPay treats disconnected payments like digital checks: useful promises, never unbounded final money."
        />
        <div style={{ display: "grid", gap: 14 }}>
          {steps.map(([index, title, body], stepIndex) => (
            <Step key={index} index={index} title={title} body={body} stepIndex={stepIndex} />
          ))}
        </div>
      </Grid2>
    </Shell>
  );
}

function ArchitectureScene({ duration }: { duration: number }) {
  const layers = [
    ["Mobile wallet", "Keys, UX, NFC, BLE, local signing", colors.cyan],
    ["Shared protocol", "Payloads, hashes, policies, journals", colors.mint],
    ["FastAPI backend", "Device registry, risk, budget, reconciliation", colors.amber],
    ["Solana / Anchor", "Audit, reserves, claims, settlement batches", colors.violet],
  ] as const;

  return (
    <Shell duration={duration} label="Architecture">
      <SceneTitle
        kicker="System design"
        title="Four layers. One settlement story."
        body="The backend supports operations, but custody and signing stay at the edge."
        maxWidth={1400}
      />
      <div style={{ marginTop: 50, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 18 }}>
        {layers.map(([title, body, accent], index) => (
          <LayerCard key={title} title={title} body={body} accent={accent} index={index} />
        ))}
      </div>
      <DataRail />
    </Shell>
  );
}

function TrustScene({ duration }: { duration: number }) {
  const checks = [
    "Seed generated and stored on device",
    "Private key never leaves the wallet",
    "Transactions signed locally",
    "Backend cannot move user funds",
  ];

  return (
    <Shell duration={duration} label="Trust model">
      <Grid2>
        <SceneTitle
          kicker="Regulatory posture"
          title="Self-custody by design."
          body="AirPay is positioned as wallet and protocol software, not a bank, custodian, or fiat rail."
        />
        <div style={{ ...panelBase, borderRadius: 8, padding: 34, display: "grid", gap: 22 }}>
          {checks.map((check, index) => (
            <CheckLine key={check} text={check} index={index} />
          ))}
        </div>
      </Grid2>
    </Shell>
  );
}

function ProofScene({ duration }: { duration: number }) {
  const scenarios = [
    ["100% online", colors.cyan],
    ["sender online / receiver offline", colors.amber],
    ["receiver online / sender offline", colors.violet],
    ["100% offline + sync attempt", colors.mint],
  ] as const;

  return (
    <Shell duration={duration} label="MVP proof">
      <SceneTitle
        kicker="What is working"
        title="MVP validated on real Android devices."
        body="The public repo includes the website, Android app, backend, shared protocol, Solana contracts, test docs, and latest APK release path."
        maxWidth={1500}
      />
      <div style={{ marginTop: 48, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 18 }}>
        {scenarios.map(([label, accent], index) => (
          <ScenarioCard key={label} label={label} accent={accent} index={index} />
        ))}
      </div>
    </Shell>
  );
}

function CtaScene({ duration }: { duration: number }) {
  const frame = useCurrentFrame();
  const glow = interpolate(Math.sin(frame / 10), [-1, 1], [0.24, 0.72], clamp);

  return (
    <Shell duration={duration} label="Call to action">
      <div style={{ height: "100%", display: "grid", placeItems: "center" }}>
        <div style={{ textAlign: "center", maxWidth: 1280 }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 34 }}>
            <LogoMark size={92} />
          </div>
          <h1 style={{ fontSize: 96, lineHeight: 1, margin: 0, fontWeight: 880 }}>
            Resilient payments for the next billion transactions.
          </h1>
          <div
            style={{
              margin: "42px auto 0",
              display: "flex",
              justifyContent: "center",
              gap: 18,
              fontSize: 36,
              fontWeight: 820,
            }}
          >
            <span style={{ color: colors.cyan }}>Invest.</span>
            <span style={{ color: colors.amber }}>Build.</span>
            <span style={{ color: colors.mint }}>Partner.</span>
          </div>
          <div
            style={{
              margin: "46px auto 0",
              width: 680,
              height: 4,
              background: `rgba(166,242,95,${glow})`,
            }}
          />
          <p style={{ marginTop: 30, fontSize: 22, color: colors.muted }}>
            Sources: Worldpay, Federal Reserve, G+D, Solana docs, AirPay public repo.
          </p>
        </div>
      </div>
    </Shell>
  );
}

function Grid2({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        height: "100%",
        display: "grid",
        gridTemplateColumns: "1fr 620px",
        alignItems: "center",
        gap: 72,
      }}
    >
      {children}
    </div>
  );
}

function Metric({ value, label, accent }: { value: string; label: string; accent: string }) {
  const frame = useCurrentFrame();
  const scale = spring({ frame, fps: 30, config: { damping: 18, stiffness: 120 } });
  return (
    <div style={{ ...panelBase, borderRadius: 8, padding: "30px 34px", transform: `scale(${scale})` }}>
      <div style={{ fontSize: 72, fontWeight: 880, color: accent }}>{value}</div>
      <div style={{ marginTop: 8, fontSize: 25, lineHeight: 1.25, color: colors.muted }}>{label}</div>
    </div>
  );
}

function NetworkVisual({ outage }: { outage: number }) {
  const active = 1 - outage;
  const nodes = [
    [90, 86],
    [316, 64],
    [480, 186],
    [148, 290],
    [392, 372],
    [250, 212],
  ];
  return (
    <svg viewBox="0 0 560 420" style={{ width: "100%", height: 420 }}>
      {nodes.slice(0, -1).map(([x, y], index) => {
        const [x2, y2] = nodes[index + 1];
        return (
          <line
            key={`${x}-${y}`}
            x1={x}
            y1={y}
            x2={x2}
            y2={y2}
            stroke={index % 2 === 0 ? colors.cyan : colors.amber}
            strokeWidth={4}
            strokeOpacity={active * 0.72 + 0.08}
          />
        );
      })}
      {nodes.map(([x, y], index) => (
        <g key={`${x}-${y}`}>
          <rect
            x={x - 18}
            y={y - 18}
            width={36}
            height={36}
            rx={4}
            fill={index % 2 === 0 ? colors.cyan : colors.amber}
            opacity={active * 0.8 + 0.12}
          />
          {outage > 0.58 ? (
            <path d={`M ${x - 22} ${y - 22} L ${x + 22} ${y + 22}`} stroke={colors.coral} strokeWidth={5} />
          ) : null}
        </g>
      ))}
      <text x={24} y={394} fill={outage > 0.58 ? colors.coral : colors.mint} fontSize={24} fontWeight={800}>
        {outage > 0.58 ? "network unavailable" : "payment route active"}
      </text>
    </svg>
  );
}

function Pill({ text, accent }: { text: string; accent: string }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "14px 16px",
        border: "1px solid rgba(238,248,244,0.16)",
        background: "rgba(238,248,244,0.05)",
        fontSize: 24,
      }}
    >
      <span style={{ width: 12, height: 12, background: accent, borderRadius: 2 }} />
      {text}
    </div>
  );
}

function RouteCard({ title, body, accent, delay }: { title: string; body: string; accent: string; delay: number }) {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [delay, delay + 24], [0, 1], { ...clamp, easing: ease });
  const y = interpolate(frame, [delay, delay + 24], [28, 0], { ...clamp, easing: ease });
  return (
    <div
      style={{
        ...panelBase,
        minHeight: 270,
        borderRadius: 8,
        padding: 30,
        opacity,
        transform: `translateY(${y}px)`,
      }}
    >
      <div style={{ width: 42, height: 8, background: accent, marginBottom: 28 }} />
      <h2 style={{ margin: 0, fontSize: 42 }}>{title}</h2>
      <p style={{ color: colors.muted, fontSize: 24, lineHeight: 1.32 }}>{body}</p>
    </div>
  );
}

function Step({
  index,
  title,
  body,
  stepIndex,
}: {
  index: string;
  title: string;
  body: string;
  stepIndex: number;
}) {
  const frame = useCurrentFrame();
  const start = 18 + stepIndex * 14;
  const opacity = interpolate(frame, [start, start + 20], [0, 1], { ...clamp, easing: ease });
  const x = interpolate(frame, [start, start + 20], [42, 0], { ...clamp, easing: ease });

  return (
    <div
      style={{
        ...panelBase,
        borderRadius: 8,
        padding: 24,
        display: "grid",
        gridTemplateColumns: "86px 1fr",
        gap: 20,
        opacity,
        transform: `translateX(${x}px)`,
      }}
    >
      <div style={{ color: colors.ink, background: colors.mint, height: 72, display: "grid", placeItems: "center", fontSize: 28, fontWeight: 900 }}>
        {index}
      </div>
      <div>
        <h3 style={{ margin: 0, fontSize: 30 }}>{title}</h3>
        <p style={{ margin: "6px 0 0", color: colors.muted, fontSize: 22 }}>{body}</p>
      </div>
    </div>
  );
}

function LayerCard({
  title,
  body,
  accent,
  index,
}: {
  title: string;
  body: string;
  accent: string;
  index: number;
}) {
  const frame = useCurrentFrame();
  const start = 14 + index * 10;
  const opacity = interpolate(frame, [start, start + 20], [0, 1], { ...clamp, easing: ease });
  const y = interpolate(frame, [start, start + 20], [36, 0], { ...clamp, easing: ease });

  return (
    <div style={{ ...panelBase, borderRadius: 8, padding: 26, minHeight: 310, opacity, transform: `translateY(${y}px)` }}>
      <div style={{ height: 10, width: 70, background: accent, marginBottom: 26 }} />
      <h2 style={{ margin: 0, fontSize: 34, lineHeight: 1.08 }}>{title}</h2>
      <p style={{ color: colors.muted, fontSize: 23, lineHeight: 1.32 }}>{body}</p>
    </div>
  );
}

function DataRail() {
  const frame = useCurrentFrame();
  const x = interpolate(frame % 120, [0, 120], [0, 1], clamp);
  return (
    <div style={{ position: "relative", marginTop: 54, height: 52 }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 24, height: 2, background: "rgba(238,248,244,0.16)" }} />
      <div
        style={{
          position: "absolute",
          left: `${x * 94}%`,
          top: 11,
          width: 30,
          height: 30,
          background: colors.cyan,
          borderRadius: 4,
        }}
      />
      <div style={{ display: "flex", justifyContent: "space-between", color: colors.muted, fontSize: 20 }}>
        <span>local keys</span>
        <span>policy gates</span>
        <span>risk metadata</span>
        <span>settlement proof</span>
      </div>
    </div>
  );
}

function CheckLine({ text, index }: { text: string; index: number }) {
  const frame = useCurrentFrame();
  const start = 18 + index * 18;
  const progress = interpolate(frame, [start, start + 20], [0, 1], { ...clamp, easing: ease });
  return (
    <div style={{ display: "grid", gridTemplateColumns: "44px 1fr", gap: 18, alignItems: "center", opacity: progress }}>
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: 6,
          background: colors.mint,
          display: "grid",
          placeItems: "center",
          color: colors.ink,
          fontWeight: 900,
          fontSize: 24,
        }}
      >
        {progress > 0.8 ? "OK" : ""}
      </div>
      <div style={{ fontSize: 29, color: colors.text }}>{text}</div>
    </div>
  );
}

function ScenarioCard({ label, accent, index }: { label: string; accent: string; index: number }) {
  const frame = useCurrentFrame();
  const start = 8 + index * 10;
  const progress = interpolate(frame, [start, start + 20], [0, 1], { ...clamp, easing: ease });
  return (
    <div
      style={{
        ...panelBase,
        borderRadius: 8,
        minHeight: 190,
        padding: 24,
        opacity: progress,
        transform: `scale(${0.94 + progress * 0.06})`,
      }}
    >
      <div style={{ width: 42, height: 42, background: accent, borderRadius: 6, marginBottom: 24 }} />
      <h3 style={{ margin: 0, fontSize: 30, lineHeight: 1.12 }}>{label}</h3>
      <p style={{ margin: "16px 0 0", fontSize: 20, color: colors.muted }}>validated flow</p>
    </div>
  );
}

export const AirPayInvestorPitch = () => {
  return (
    <AbsoluteFill>
      <Background />
      {scenes.map((scene) => (
        <Sequence key={scene.id} from={seconds(scene.from)} durationInFrames={seconds(scene.duration)}>
          <Scene id={scene.id} duration={seconds(scene.duration)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

function Scene({ id, duration }: { id: SceneId; duration: number }) {
  switch (id) {
    case "title":
      return <TitleScene duration={duration} />;
    case "market":
      return <MarketScene duration={duration} />;
    case "gap":
      return <GapScene duration={duration} />;
    case "solution":
      return <SolutionScene duration={duration} />;
    case "offline":
      return <OfflineScene duration={duration} />;
    case "architecture":
      return <ArchitectureScene duration={duration} />;
    case "trust":
      return <TrustScene duration={duration} />;
    case "proof":
      return <ProofScene duration={duration} />;
    case "cta":
      return <CtaScene duration={duration} />;
  }
}
