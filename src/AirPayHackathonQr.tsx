import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const colors = {
  bg: "#06100f",
  bg2: "#0a171c",
  panel: "rgba(7, 18, 22, 0.86)",
  text: "#f3fbf7",
  muted: "#a9bbb8",
  cyan: "#65e4d5",
  mint: "#a6f25f",
  amber: "#ffc857",
  coral: "#ff6b6b",
};

const ease = Easing.bezier(0.16, 1, 0.3, 1);
const clamp = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

function LogoMark() {
  const frame = useCurrentFrame();
  const pulse = interpolate(Math.sin(frame / 14), [-1, 1], [0.92, 1.05], clamp);

  return (
    <div
      style={{
        width: 92,
        height: 92,
        borderRadius: 18,
        background: `linear-gradient(135deg, ${colors.cyan}, ${colors.mint} 55%, ${colors.amber})`,
        display: "grid",
        placeItems: "center",
        color: colors.bg,
        fontSize: 42,
        fontWeight: 900,
        transform: `scale(${pulse})`,
        boxShadow: "0 24px 90px rgba(101, 228, 213, 0.26)",
      }}
    >
      A
    </div>
  );
}

function Background() {
  const frame = useCurrentFrame();
  const drift = interpolate(frame, [0, 720], [0, -140], clamp);
  const wave = interpolate(Math.sin(frame / 28), [-1, 1], [0.18, 0.46], clamp);

  return (
    <AbsoluteFill
      style={{
        background:
          `linear-gradient(160deg, ${colors.bg} 0%, ${colors.bg2} 58%, #121008 100%)`,
        overflow: "hidden",
      }}
    >
      <AbsoluteFill
        style={{
          opacity: 0.48,
          backgroundImage:
            "linear-gradient(rgba(101,228,213,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(166,242,95,0.08) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          transform: `translate3d(${drift}px, ${drift / 2}px, 0)`,
        }}
      />
      <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
        {Array.from({ length: 18 }).map((_, index) => {
          const y = 180 + index * 96;
          const phase = (frame + index * 9) % 96;
          const opacity = interpolate(phase, [0, 34, 96], [0.08, 0.62, 0.08], clamp);
          return (
            <path
              key={index}
              d={`M ${-80 + index * 24} ${y} C 230 ${y - 80}, 420 ${y + 120}, 1160 ${y - 20}`}
              fill="none"
              stroke={index % 3 === 0 ? colors.cyan : index % 3 === 1 ? colors.mint : colors.amber}
              strokeWidth={2}
              strokeOpacity={opacity * wave}
            />
          );
        })}
      </svg>
      <div
        style={{
          position: "absolute",
          inset: 46,
          border: "1px solid rgba(243, 251, 247, 0.14)",
        }}
      />
    </AbsoluteFill>
  );
}

function Kicker({ text }: { text: string }) {
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 12,
        border: "1px solid rgba(166, 242, 95, 0.34)",
        background: "rgba(166, 242, 95, 0.09)",
        color: colors.mint,
        padding: "14px 18px",
        fontSize: 25,
        fontWeight: 800,
        letterSpacing: 0,
        textTransform: "uppercase",
      }}
    >
      <span style={{ width: 12, height: 12, background: colors.mint, borderRadius: 3 }} />
      {text}
    </div>
  );
}

function QrCard() {
  const frame = useCurrentFrame();
  const enter = spring({ frame: frame - 70, fps: 30, config: { damping: 18, stiffness: 110 } });
  const glow = interpolate(Math.sin(frame / 12), [-1, 1], [0.28, 0.7], clamp);

  return (
    <div
      style={{
        width: 742,
        margin: "44px auto 0",
        padding: 34,
        border: `1px solid rgba(101, 228, 213, ${glow})`,
        background: colors.panel,
        boxShadow: "0 40px 140px rgba(0,0,0,0.42)",
        transform: `scale(${0.82 + enter * 0.18}) translateY(${(1 - enter) * 42}px)`,
        opacity: enter,
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          background: "#ffffff",
          padding: 34,
          display: "grid",
          placeItems: "center",
          position: "relative",
        }}
      >
        <Img src={staticFile("airpay-colosseum-qr.png")} style={{ width: 560, height: 560 }} />
      </div>
      <div style={{ marginTop: 24, color: colors.text, textAlign: "center", fontSize: 32, fontWeight: 840 }}>
        Scan to explore AirPay
      </div>
      <div style={{ marginTop: 10, color: colors.muted, textAlign: "center", fontSize: 24 }}>
        arena.colosseum.org/projects/explore/airpay
      </div>
    </div>
  );
}

export function AirPayHackathonQr() {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const titleIn = spring({ frame: frame - 10, fps, config: { damping: 20, stiffness: 110 } });
  const subtitleOpacity = interpolate(frame, [42, 72], [0, 1], { ...clamp, easing: ease });
  const footerOpacity = interpolate(frame, [durationInFrames - 75, durationInFrames - 35], [0, 1], {
    ...clamp,
    easing: ease,
  });
  const progress = interpolate(frame, [0, durationInFrames], [0, 1], clamp);

  return (
    <AbsoluteFill style={{ fontFamily: 'Inter, ui-sans-serif, system-ui, "Segoe UI", sans-serif' }}>
      <Audio src={staticFile("audio/airpay-hackathon-qr-en-US.mp3")} />
      <Background />
      <AbsoluteFill style={{ padding: "72px 70px", color: colors.text }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
            <LogoMark />
            <div>
              <div style={{ fontSize: 36, fontWeight: 900 }}>AirPay</div>
              <div style={{ fontSize: 22, color: colors.muted }}>Resilient P2P payments on Solana</div>
            </div>
          </div>
          <Kicker text="Frontier Hackathon 2026" />
        </div>

        <div style={{ marginTop: 88, transform: `translateY(${(1 - titleIn) * 44}px)`, opacity: titleIn }}>
          <h1
            style={{
              margin: 0,
              fontSize: 105,
              lineHeight: 0.95,
              letterSpacing: 0,
              fontWeight: 920,
              textWrap: "balance",
            }}
          >
            I am competing in the hackathon with AirPay.
          </h1>
          <p
            style={{
              marginTop: 34,
              maxWidth: 860,
              fontSize: 39,
              lineHeight: 1.2,
              color: colors.muted,
              opacity: subtitleOpacity,
            }}
          >
            A hybrid payment protocol for online settlement, offline promises, and deferred Solana sync.
          </p>
        </div>

        <QrCard />

        <div
          style={{
            position: "absolute",
            left: 70,
            right: 70,
            bottom: 56,
            opacity: footerOpacity,
          }}
        >
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14 }}>
            {[
              ["ONLINE", colors.cyan],
              ["HYBRID", colors.amber],
              ["OFFLINE", colors.mint],
            ].map(([label, color]) => (
              <div
                key={label}
                style={{
                  border: "1px solid rgba(243, 251, 247, 0.14)",
                  background: "rgba(243, 251, 247, 0.045)",
                  padding: "18px 10px",
                  textAlign: "center",
                  color,
                  fontSize: 24,
                  fontWeight: 900,
                }}
              >
                {label}
              </div>
            ))}
          </div>
          <div style={{ marginTop: 28, height: 5, background: "rgba(243, 251, 247, 0.12)" }}>
            <div
              style={{
                height: "100%",
                width: `${progress * 100}%`,
                background: `linear-gradient(90deg, ${colors.cyan}, ${colors.mint}, ${colors.amber})`,
              }}
            />
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
