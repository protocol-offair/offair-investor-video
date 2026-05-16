import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

export const GATEWAY_ADMIN_DEMO_FRAMES = 1650;

const colors = {
  bg: "#060806",
  bg2: "#0b1210",
  panel: "rgba(10, 17, 15, 0.86)",
  line: "rgba(220, 232, 214, 0.16)",
  text: "#f5fbf4",
  muted: "#a8b6a3",
  cyan: "#37d6ca",
  lime: "#b8f35a",
  amber: "#ffc857",
  coral: "#ff6f59",
};

const fps = 30;
const seconds = (value: number) => Math.round(value * fps);
const ease = Easing.bezier(0.16, 1, 0.3, 1);
const clamp = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

const scenes = [
  {
    from: 0,
    duration: 8,
    image: null,
    kicker: "Gateway online",
    title: "AirPay pronto para testes Solana",
    body: "Painel administrativo, intents SOL, worker, webhooks e settlement em dry-run por padrão.",
  },
  {
    from: 8,
    duration: 11,
    image: "gateway-admin-demo/01-overview.png",
    kicker: "Operação",
    title: "Status real do backend",
    body: "Cluster devnet, RPC, taxa do gateway e contadores operacionais carregados pela API.",
  },
  {
    from: 19,
    duration: 12,
    image: "gateway-admin-demo/02-created-intent.png",
    kicker: "Merchant flow",
    title: "Intent SOL com wallet temporária",
    body: "A criação da intent já devolve wallet, reference e URI Solana Pay para pagamento online.",
  },
  {
    from: 31,
    duration: 10,
    image: "gateway-admin-demo/03-intent-details.png",
    kicker: "Roteamento",
    title: "Wallet real protegida",
    body: "O cliente vê a wallet temporária do intent, não a infraestrutura financeira final do merchant.",
  },
  {
    from: 41,
    duration: 8,
    image: "gateway-admin-demo/05-worker.png",
    kicker: "Worker",
    title: "Reconciliação sob controle",
    body: "O worker roda sob chave administrativa e mantém settlement real bloqueado até a configuração on-chain.",
  },
  {
    from: 49,
    duration: 6,
    image: null,
    kicker: "Guardrails",
    title: "SOL-only, sem câmbio e sem linguagem bancária",
    body: "O produto segue como infraestrutura online Solana para testes, sem stablecoins, fiat ou custódia prolongada.",
  },
] as const;

function Background() {
  const frame = useCurrentFrame();
  const drift = interpolate(frame, [0, GATEWAY_ADMIN_DEMO_FRAMES], [0, -120], clamp);
  const pulse = interpolate(Math.sin(frame / 30), [-1, 1], [0.14, 0.42], clamp);

  return (
    <AbsoluteFill style={{ background: `linear-gradient(135deg, ${colors.bg} 0%, ${colors.bg2} 58%, #13120a 100%)`, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          opacity: 0.45,
          backgroundImage:
            "linear-gradient(rgba(55,214,202,0.11) 1px, transparent 1px), linear-gradient(90deg, rgba(184,243,90,0.08) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          transform: `translate3d(${drift}px, ${drift / 3}px, 0)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 34,
          border: `1px solid rgba(220,232,214,${pulse})`,
          opacity: 0.35,
        }}
      />
    </AbsoluteFill>
  );
}

function LogoMark() {
  return (
    <div
      style={{
        width: 44,
        height: 44,
        borderRadius: 8,
        display: "grid",
        placeItems: "center",
        background: `linear-gradient(135deg, ${colors.cyan}, ${colors.lime} 58%, ${colors.amber})`,
        color: colors.bg,
        fontSize: 22,
        fontWeight: 900,
      }}
    >
      A
    </div>
  );
}

function TopBar() {
  return (
    <div
      style={{
        position: "absolute",
        top: 30,
        left: 52,
        right: 52,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        fontSize: 16,
        color: colors.muted,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <LogoMark />
        <strong style={{ color: colors.text, fontSize: 21 }}>AirPay</strong>
        <span>Gateway Admin Demo</span>
      </div>
      <span>Solana devnet · SOL-only</span>
    </div>
  );
}

function ProgressBar() {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [0, GATEWAY_ADMIN_DEMO_FRAMES], [0, 1], clamp);
  return (
    <div style={{ position: "absolute", left: 52, right: 52, bottom: 28, height: 4, background: "rgba(245,251,244,0.12)" }}>
      <div style={{ width: `${progress * 100}%`, height: "100%", background: colors.lime }} />
    </div>
  );
}

function TextBlock({ scene, duration }: { scene: (typeof scenes)[number]; duration: number }) {
  const frame = useCurrentFrame();
  const enter = spring({ frame, fps, config: { damping: 18, stiffness: 120 } });
  const opacity = interpolate(frame, [duration - 12, duration], [1, 0], clamp);
  return (
    <div style={{ opacity: Math.min(enter, opacity), transform: `translateY(${(1 - enter) * 18}px)` }}>
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
          border: `1px solid rgba(184,243,90,0.34)`,
          background: "rgba(184,243,90,0.09)",
          color: colors.lime,
          padding: "8px 10px",
          fontSize: 14,
          fontWeight: 800,
          textTransform: "uppercase",
          letterSpacing: 0,
        }}
      >
        <span style={{ width: 7, height: 7, borderRadius: 2, background: colors.lime }} />
        {scene.kicker}
      </div>
      <h1 style={{ margin: "18px 0 0", fontSize: 48, lineHeight: 0.98, letterSpacing: 0, fontWeight: 900 }}>
        {scene.title}
      </h1>
      <p style={{ margin: "18px 0 0", color: colors.muted, fontSize: 21, lineHeight: 1.35 }}>
        {scene.body}
      </p>
    </div>
  );
}

function BrowserFrame({ image, duration }: { image: string; duration: number }) {
  const frame = useCurrentFrame();
  const imageIn = spring({ frame: frame - 5, fps, config: { damping: 20, stiffness: 110 } });
  const zoom = interpolate(frame, [0, duration], [1.015, 1.065], clamp);
  const y = interpolate(frame, [0, duration], [0, -18], clamp);
  return (
    <div
      style={{
        width: 816,
        height: 566,
        border: `1px solid ${colors.line}`,
        background: colors.panel,
        boxShadow: "0 30px 110px rgba(0,0,0,0.42)",
        opacity: imageIn,
        transform: `translateY(${(1 - imageIn) * 24}px)`,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          height: 34,
          borderBottom: `1px solid ${colors.line}`,
          display: "flex",
          alignItems: "center",
          gap: 7,
          padding: "0 12px",
          background: "rgba(255,255,255,0.04)",
        }}
      >
        {[colors.coral, colors.amber, colors.lime].map((color) => (
          <span key={color} style={{ width: 9, height: 9, borderRadius: 99, background: color }} />
        ))}
        <span style={{ marginLeft: 12, color: colors.muted, fontSize: 12 }}>127.0.0.1:3015/gateway/admin</span>
      </div>
      <div style={{ width: "100%", height: 532, overflow: "hidden", background: "#050706" }}>
        <Img
          src={staticFile(image)}
          style={{
            width: "100%",
            height: "auto",
            transform: `scale(${zoom}) translateY(${y}px)`,
            transformOrigin: "top center",
          }}
        />
      </div>
    </div>
  );
}

function Scene({ scene }: { scene: (typeof scenes)[number] }) {
  const frame = useCurrentFrame();
  const duration = seconds(scene.duration);
  const exit = interpolate(frame, [duration - 12, duration], [1, 0], clamp);
  return (
    <AbsoluteFill
      style={{
        opacity: exit,
        padding: "100px 52px 56px",
        color: colors.text,
        fontFamily: 'Inter, ui-sans-serif, system-ui, "Segoe UI", sans-serif',
      }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: scene.image ? "330px 1fr" : "1fr",
          gap: 34,
          alignItems: "center",
          height: "100%",
        }}
      >
        <TextBlock scene={scene} duration={duration} />
        {scene.image ? <BrowserFrame image={scene.image} duration={duration} /> : <SummaryCards />}
      </div>
    </AbsoluteFill>
  );
}

function SummaryCards() {
  const frame = useCurrentFrame();
  const cards = [
    ["Intents", "Pedido de pagamento SOL"],
    ["Routing", "Wallet temporária por intent"],
    ["Worker", "Listener, settlement e webhooks"],
  ];
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 18, marginTop: 36 }}>
      {cards.map(([title, body], index) => {
        const enter = spring({ frame: frame - index * 5, fps, config: { damping: 20, stiffness: 120 } });
        return (
          <div
            key={title}
            style={{
              border: `1px solid ${colors.line}`,
              background: "rgba(245,251,244,0.045)",
              padding: 22,
              minHeight: 132,
              opacity: enter,
              transform: `translateY(${(1 - enter) * 18}px)`,
            }}
          >
            <div style={{ color: index === 0 ? colors.cyan : index === 1 ? colors.lime : colors.amber, fontSize: 22, fontWeight: 900 }}>
              {title}
            </div>
            <div style={{ marginTop: 12, color: colors.muted, fontSize: 16, lineHeight: 1.35 }}>{body}</div>
          </div>
        );
      })}
    </div>
  );
}

export function AirPayGatewayAdminDemo() {
  const { durationInFrames } = useVideoConfig();
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Audio src={staticFile("audio/airpay-gateway-admin-demo-pt-BR.mp3")} />
      <Background />
      <TopBar />
      {scenes.map((scene) => (
        <Sequence key={`${scene.from}-${scene.title}`} from={seconds(scene.from)} durationInFrames={seconds(scene.duration)}>
          <Scene scene={scene} />
        </Sequence>
      ))}
      <div
        style={{
          position: "absolute",
          left: 52,
          bottom: 44,
          color: "rgba(245,251,244,0.64)",
          fontFamily: 'Inter, ui-sans-serif, system-ui, "Segoe UI", sans-serif',
          fontSize: 15,
        }}
      >
        airpay.digital-directive.com · devnet test readiness
      </div>
      <div
        style={{
          position: "absolute",
          right: 52,
          bottom: 44,
          color: "rgba(245,251,244,0.64)",
          fontFamily: 'Inter, ui-sans-serif, system-ui, "Segoe UI", sans-serif',
          fontSize: 15,
        }}
      >
        {Math.round((frame / durationInFrames) * 100)}%
      </div>
      <ProgressBar />
    </AbsoluteFill>
  );
}
