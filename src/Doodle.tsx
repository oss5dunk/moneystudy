import { Audio } from "@remotion/media";
import { loadFont } from "@remotion/google-fonts/Gaegu";
import React from "react";
import { AbsoluteFill, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

/* Hand-drawn "whiteboard doodle" look: light gray page, handwritten subtitle on top,
   the coin character on the left, a few flat-colour props on the right. */

const { fontFamily } = loadFont("normal", { weights: ["700"], subsets: ["korean", "latin"] });

const INK = "#141414";
const BG = "#f4f4f4";
const RED = "#d92b1f";
const BLUE = "#2d6ae3";
const SW = 4.5;

export type Beat = {
  readonly text: string;
  readonly props: readonly string[];
  readonly pose: "point" | "pocket" | "shrug" | "think";
  readonly a: number;
  readonly b: number;
};
export type DoodleTimeline = {
  readonly fps: number;
  readonly total: number;
  readonly frames: number;
  readonly title: string;
  readonly audio: string;
  readonly amp: readonly number[];
  readonly beats: readonly Beat[];
};

const L = { stroke: INK, strokeWidth: SW, strokeLinejoin: "round", strokeLinecap: "round" } as const;

/* ---------------- props (each drawn in a 200x200 box) ---------------- */

const Bill: React.FC = () => (
  <g>
    <rect x="14" y="58" width="172" height="90" rx="8" fill="#b8df86" {...L} />
    <circle cx="100" cy="103" r="24" fill="#e7f5cf" {...L} />
    <text x="100" y="112" textAnchor="middle" fontSize="26" fontWeight="700" fill={INK}>₩</text>
    <text x="26" y="82" fontSize="14" fontWeight="700" fill={INK}>10000</text>
    <text x="174" y="136" textAnchor="end" fontSize="14" fontWeight="700" fill={INK}>10000</text>
  </g>
);

const Coin: React.FC<{ cx?: number; cy?: number; r?: number }> = ({ cx = 100, cy = 100, r = 66 }) => (
  <g>
    <circle cx={cx} cy={cy} r={r} fill="#d6dae2" {...L} />
    <circle cx={cx} cy={cy} r={r - 11} fill="none" stroke="#9aa1ae" strokeWidth="3" />
    <text x={cx} y={cy + r * 0.2} textAnchor="middle" fontSize={r * 0.62} fontWeight="700" fill="#4a5060">100</text>
  </g>
);

const CoinStack: React.FC = () => (
  <g>
    {[0, 1, 2, 3].map((i) => (
      <g key={i}>
        <rect x="45" y={128 - i * 24} width="110" height="26" fill="#e9c24a" {...L} />
        <ellipse cx="100" cy={128 - i * 24} rx="55" ry="14" fill="#f6d868" {...L} />
      </g>
    ))}
    <ellipse cx="100" cy="154" rx="55" ry="14" fill="#e9c24a" {...L} />
    <rect x="45" y="56" width="110" height="98" fill="#e9c24a" stroke="none" />
    {[0, 1, 2, 3].map((i) => (
      <ellipse key={i} cx="100" cy={128 - i * 24} rx="55" ry="14" fill="#f6d868" {...L} />
    ))}
    <path d="M45 56 L45 154 M155 56 L155 154" {...L} fill="none" />
    <ellipse cx="100" cy="56" rx="55" ry="14" fill="#f6d868" {...L} />
  </g>
);

const MoneyBag: React.FC = () => (
  <g>
    <path d="M70 52 Q100 76 130 52 L118 36 Q100 46 82 36 Z" fill="#c9a064" {...L} />
    <path d="M78 66 Q20 110 36 160 Q50 182 100 182 Q150 182 164 160 Q180 110 122 66 Q100 80 78 66 Z" fill="#d9b574" {...L} />
    <text x="100" y="146" textAnchor="middle" fontSize="54" fontWeight="700" fill={INK}>₩</text>
  </g>
);

const Stock: React.FC = () => (
  <g>
    <rect x="34" y="22" width="132" height="156" rx="6" fill="#fff" {...L} />
    <rect x="46" y="34" width="108" height="26" fill="#cfe0ff" {...L} strokeWidth="3" />
    <text x="100" y="116" textAnchor="middle" fontSize="62" fontWeight="700" fill={INK}>주</text>
    <path d="M52 136 H148 M52 150 H148" {...L} strokeWidth="3" />
    <circle cx="136" cy="156" r="13" fill="#e8564a" {...L} strokeWidth="3" />
  </g>
);

const Shop: React.FC = () => (
  <g>
    <rect x="34" y="84" width="132" height="92" fill="#fff" {...L} />
    <path d="M26 84 L40 36 H160 L174 84 Z" fill="#fff" {...L} />
    {[0, 1, 2, 3].map((i) => (
      <path key={i} d={`M${40 + i * 30} 36 H${70 + i * 30} L${64 + i * 33.3} 84 H${26 + i * 33.3} Z`} fill={i % 2 ? "#fff" : "#ee6a5b"} {...L} strokeWidth="3" />
    ))}
    <rect x="52" y="108" width="40" height="68" fill="#f0d9a8" {...L} />
    <rect x="108" y="108" width="40" height="34" fill="#cfe6ff" {...L} />
  </g>
);

const Building: React.FC = () => (
  <g>
    <rect x="50" y="20" width="100" height="160" fill="#fff" {...L} />
    {[0, 1, 2, 3, 4].map((r) =>
      [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={62 + c * 30} y={34 + r * 26} width="16" height="16" fill="#bcd3ee" stroke={INK} strokeWidth="2.5" />),
    )}
    <rect x="88" y="150" width="24" height="30" fill="#f0d9a8" {...L} strokeWidth="3" />
  </g>
);

const Person: React.FC<{ x: number; color: string }> = ({ x, color }) => (
  <g transform={`translate(${x} 0)`}>
    <circle cx="0" cy="62" r="17" fill="#fff" {...L} />
    <path d="M-24 150 L-18 88 H18 L24 150 Z" fill={color} {...L} />
    <path d="M-12 150 V182 M12 150 V182" {...L} />
  </g>
);
const People: React.FC = () => (
  <g>
    <Person x={56} color="#5a8fd8" />
    <Person x={100} color="#f0a35a" />
    <Person x={144} color="#7cbf4a" />
  </g>
);

const Calendar: React.FC = () => (
  <g>
    <rect x="28" y="36" width="144" height="136" rx="8" fill="#fff" {...L} />
    <path d="M28 44 Q28 36 36 36 H164 Q172 36 172 44 V70 H28 Z" fill="#e0443a" {...L} />
    {[0, 1, 2, 3, 4].map((c) => [0, 1, 2].map((r) => <rect key={`${c}${r}`} x={40 + c * 26} y={82 + r * 28} width="18" height="18" fill="#fff" stroke={INK} strokeWidth="2.5" />))}
    <path d="M92 84 L110 100 M110 84 L92 100" stroke={RED} strokeWidth="4" strokeLinecap="round" />
  </g>
);

const Document: React.FC = () => (
  <g>
    <rect x="38" y="18" width="124" height="164" fill="#fff" {...L} />
    <text x="100" y="44" textAnchor="middle" fontSize="16" fontWeight="700" fill={INK}>신고서</text>
    <path d="M52 58 H148 M52 74 H148 M52 90 H148 M52 106 H120" {...L} strokeWidth="3" />
    <circle cx="124" cy="146" r="22" fill="none" stroke={RED} strokeWidth="4" />
    <text x="124" y="154" textAnchor="middle" fontSize="22" fontWeight="700" fill={RED}>세</text>
  </g>
);

const Chart: React.FC<{ down?: boolean }> = ({ down }) => (
  <g>
    <rect x="22" y="26" width="156" height="118" rx="6" fill="#fff" {...L} />
    <path d="M44 60 V122 H156" {...L} fill="none" strokeWidth="3.5" />
    <path d={down ? "M52 70 L84 90 L104 82 L148 116" : "M52 116 L84 96 L104 104 L148 70"} fill="none" stroke={RED} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
    <path d={down ? "M130 112 L152 120 L146 98 Z" : "M132 66 L154 64 L150 88 Z"} fill={RED} stroke={RED} strokeWidth="4" strokeLinejoin="round" />
    <path d="M78 144 L56 186 M122 144 L144 186" {...L} />
  </g>
);

const Question: React.FC = () => (
  <g>
    <text x="100" y="156" textAnchor="middle" fontSize="170" fontWeight="700" fill={RED} stroke={INK} strokeWidth="5" paintOrder="stroke">?</text>
  </g>
);

const Check: React.FC = () => <path d="M44 106 L84 146 L158 52" fill="none" stroke="#2f9e44" strokeWidth="22" strokeLinecap="round" strokeLinejoin="round" />;

const Plus: React.FC = () => <path d="M100 56 V144 M56 100 H144" stroke={INK} strokeWidth="16" strokeLinecap="round" />;

const ArrowRight: React.FC = () => (
  <g>
    <path d="M30 100 H140" stroke={INK} strokeWidth="14" strokeLinecap="round" />
    <path d="M118 66 L168 100 L118 134" fill="none" stroke={INK} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
  </g>
);

const RedArrow: React.FC<{ down?: boolean }> = ({ down }) => (
  <g transform={down ? "rotate(90 100 100)" : "rotate(-90 100 100)"}>
    <path d="M24 100 H122" stroke={RED} strokeWidth="26" strokeLinecap="round" />
    <path d="M110 52 L176 100 L110 148 Z" fill={RED} stroke="#8c1a12" strokeWidth="4" strokeLinejoin="round" />
    <circle cx="26" cy="100" r="17" fill="#e8483c" stroke="#8c1a12" strokeWidth="3" />
  </g>
);

const Scale: React.FC = () => (
  <g>
    <path d="M100 30 V168 M62 170 H138" {...L} strokeWidth="6" />
    <path d="M36 62 H164" {...L} strokeWidth="6" />
    <path d="M36 62 L20 118 H52 Z" fill="#cfe0ff" {...L} strokeWidth="3.5" />
    <path d="M164 62 L148 118 H180 Z" fill="#ffd9c4" {...L} strokeWidth="3.5" />
    <circle cx="100" cy="30" r="9" fill="#e9c24a" {...L} />
  </g>
);

const Piggy: React.FC = () => (
  <g>
    <ellipse cx="96" cy="108" rx="68" ry="54" fill="#f6b9c6" {...L} />
    <path d="M60 62 L52 38 L80 54 Z" fill="#f6b9c6" {...L} />
    <ellipse cx="168" cy="112" rx="14" ry="20" fill="#f08ea6" {...L} />
    <circle cx="150" cy="96" r="5" fill={INK} />
    <path d="M64 150 V178 M116 154 V178" {...L} strokeWidth="9" />
    <path d="M74 56 H112" {...L} strokeWidth="6" />
    <circle cx="94" cy="26" r="16" fill="#e9c24a" {...L} />
  </g>
);

const Separate: React.FC = () => (
  <g>
    <rect x="8" y="50" width="76" height="100" rx="10" fill="#fff" {...L} />
    <rect x="116" y="50" width="76" height="100" rx="10" fill="#cfe0ff" {...L} />
    <text x="46" y="108" textAnchor="middle" fontSize="26" fontWeight="700" fill={INK}>다른</text>
    <text x="46" y="136" textAnchor="middle" fontSize="26" fontWeight="700" fill={INK}>소득</text>
    <text x="154" y="108" textAnchor="middle" fontSize="26" fontWeight="700" fill={INK}>배당</text>
    <text x="154" y="136" textAnchor="middle" fontSize="26" fontWeight="700" fill={INK}>소득</text>
    <path d="M100 34 V166" stroke={RED} strokeWidth="7" strokeLinecap="round" strokeDasharray="2 14" />
  </g>
);

const Split: React.FC = () => (
  <g>
    <path d="M90 40 A62 62 0 0 0 90 164 Z" fill="#cfe0ff" {...L} />
    <path d="M110 40 A62 62 0 0 1 110 164 Z" fill="#ffe08a" {...L} />
  </g>
);

const Bars: React.FC = () => (
  <g>
    <rect x="30" y="100" width="56" height="76" fill="#dcdfe5" {...L} />
    <rect x="114" y="56" width="56" height="120" fill="#7ea8f0" {...L} />
    <text x="58" y="198" textAnchor="middle" fontSize="22" fontWeight="700" fill={INK}>보통주</text>
    <text x="142" y="198" textAnchor="middle" fontSize="22" fontWeight="700" fill={INK}>우선주</text>
  </g>
);

const T_FS = 92;
const unitW = (name: string): number => (name.startsWith("T:") ? Math.max(200, name.split(":")[1].length * T_FS * 0.82 + 24) : 200);

const TextProp: React.FC<{ spec: string; w: number }> = ({ spec, w }) => {
  const [, text, color] = spec.split(":");
  const fill = color === "red" ? RED : color === "blue" ? BLUE : INK;
  return (
    <text x={w / 2} y={100 + T_FS * 0.32} textAnchor="middle" fontSize={T_FS} fontWeight="700" fill={fill}>
      {text}
    </text>
  );
};

const PROPS: Record<string, React.FC> = {
  bill: Bill,
  coin: () => <Coin />,
  coinstack: CoinStack,
  moneybag: MoneyBag,
  stock: Stock,
  shop: Shop,
  building: Building,
  people: People,
  calendar: Calendar,
  document: Document,
  chartup: () => <Chart />,
  chartdown: () => <Chart down />,
  question: Question,
  check: Check,
  plus: Plus,
  arrowright: ArrowRight,
  arrowup: () => <RedArrow />,
  arrowdown: () => <RedArrow down />,
  scale: Scale,
  piggy: Piggy,
  separate: Separate,
  split: Split,
  bars: Bars,
};

const PropView: React.FC<{ name: string; k: number; delay: number }> = ({ name, k, delay }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - delay, fps, config: { damping: 11, stiffness: 160 } });
  const Comp = PROPS[name];
  const w = unitW(name);
  return (
    <svg
      viewBox={`0 0 ${w} 200`}
      width={w * k}
      height={200 * k}
      style={{ transform: `scale(${0.4 + 0.6 * p}) rotate(${(1 - p) * -8}deg)`, opacity: Math.min(1, p * 2), overflow: "visible" }}
    >
      {name.startsWith("T:") ? <TextProp spec={name} w={w} /> : Comp ? <Comp /> : null}
    </svg>
  );
};

/* ---------------- the coin character (doodle style) ---------------- */

const SKIN = "#f3d3b0";
const JACKET = "#2f4a7c";

const Arm: React.FC<{ pts: string; hand: [number, number] }> = ({ pts, hand }) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <polyline points={pts} stroke={INK} strokeWidth="38" />
    <polyline points={pts} stroke={JACKET} strokeWidth="29" />
    <circle cx={hand[0]} cy={hand[1]} r="15" fill={SKIN} stroke={INK} strokeWidth={SW} />
  </g>
);

const Character: React.FC<{ pose: Beat["pose"]; amp: number; top?: number; left?: number; scale?: number }> = ({ pose, amp, top = 872, left = 28, scale = 1 }) => {
  const frame = useCurrentFrame();
  const bob = Math.sin(frame / 10) * 5;
  const sway = Math.sin(frame / 22) * 1.4;
  const mh = 6 + 26 * amp;
  const mw = 24 + 16 * amp;
  return (
    <div style={{ fontFamily, position: "absolute", left, top, width: 300, height: 560, transform: `translateY(${bob}px) rotate(${sway}deg) scale(${scale})`, transformOrigin: "0% 0%" }}>
      <svg viewBox="0 0 300 560" width={300} height={560} style={{ overflow: "visible" }}>
        {/* body */}
        <path d="M66 232 Q150 206 234 232 L252 548 H48 Z" fill={JACKET} {...L} />
        <path d="M118 214 L150 300 L182 214 Z" fill="#fff" {...L} />
        <path d="M150 300 V548" {...L} strokeWidth="3.5" />
        <circle cx="146" cy="352" r="4" fill={INK} />
        <circle cx="146" cy="412" r="4" fill={INK} />
        {pose === "pocket" ? (
          <>
            <Arm pts="78,236 52,330 96,380" hand={[100, 384]} />
            <Arm pts="222,236 248,330 204,380" hand={[200, 384]} />
          </>
        ) : null}
        {pose === "point" ? (
          <>
            <Arm pts="78,236 54,332 74,400" hand={[76, 404]} />
            <Arm pts="222,236 264,236 292,196" hand={[296, 190]} />
          </>
        ) : null}
        {pose === "shrug" ? (
          <>
            <Arm pts="78,236 40,296 20,262" hand={[18, 254]} />
            <Arm pts="222,236 260,296 280,262" hand={[282, 254]} />
          </>
        ) : null}
        {pose === "think" ? (
          <>
            <Arm pts="78,236 54,332 74,400" hand={[76, 404]} />
            <Arm pts="222,236 250,320 196,258" hand={[188, 244]} />
          </>
        ) : null}
        {pose === "pocket" ? (
          <>
            <ellipse cx="96" cy="384" rx="28" ry="20" fill={JACKET} {...L} />
            <ellipse cx="204" cy="384" rx="28" ry="20" fill={JACKET} {...L} />
          </>
        ) : null}
        {/* head: the 100-won coin */}
        <path d="M130 192 V218 H170 V192 Z" fill={SKIN} {...L} />
        <circle cx="150" cy="104" r="94" fill="#d6dae2" {...L} strokeWidth="5.5" />
        <circle cx="150" cy="104" r="80" fill="none" stroke="#9aa1ae" strokeWidth="3" />
        <text x="150" y="82" textAnchor="middle" fontSize="50" fontWeight="700" fill="#4a5060">100</text>
        <g {...L} strokeWidth="5">
          <rect x="66" y="98" width="68" height="46" rx="8" fill="#f1f4f8" />
          <rect x="166" y="98" width="68" height="46" rx="8" fill="#f1f4f8" />
          <path d="M134 116 H166 M66 112 L52 106 M234 112 L248 106" fill="none" />
        </g>
        <circle cx="104" cy="122" r="7" fill={INK} />
        <circle cx="198" cy="122" r="7" fill={INK} />
        {amp > 0.1 ? (
          <ellipse cx="150" cy={162 + mh / 2} rx={mw / 2} ry={mh / 2} fill="#4a1c24" stroke={INK} strokeWidth="4" />
        ) : (
          <path d="M126 164 Q150 180 174 164" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
        )}
      </svg>
    </div>
  );
};

/* ---------------- subtitle + props for one beat ---------------- */

const BeatView: React.FC<{ beat: Beat }> = ({ beat }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = interpolate(frame, [0, 6], [0, 1], { extrapolateRight: "clamp" });
  const n = beat.props.length;
  const k = Math.min(1.5, 670 / beat.props.reduce((acc, p) => acc + unitW(p), 0));
  const size = 200 * k;
  void n;
  return (
    <AbsoluteFill style={{ fontFamily }}>
      <div
        style={{
          position: "absolute",
          top: 330,
          left: 60,
          right: 60,
          textAlign: "center",
          fontFamily,
          fontWeight: 700,
          fontSize: 78,
          lineHeight: 1.36,
          color: INK,
          whiteSpace: "pre-line",
          wordBreak: "keep-all",
          opacity: enter,
          transform: `translateY(${(1 - enter) * 14}px)`,
        }}
      >
        {beat.text}
      </div>
      <div style={{ position: "absolute", left: 380, width: 670, top: 1150 - size / 2, display: "flex", alignItems: "center", justifyContent: "center", gap: 0 }}>
        {beat.props.map((p, i) => (
          <PropView key={`${p}${i}`} name={p} k={k} delay={4 + i * 5} />
        ))}
      </div>
      <div style={{ opacity: 0, fontSize: fps }} />
    </AbsoluteFill>
  );
};

export const Doodle: React.FC<{ readonly file: string; readonly timeline: DoodleTimeline | null }> = ({ timeline }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (!timeline) {
    return null;
  }
  const t = frame / fps;
  const starts = timeline.beats.map((b, i) => (i === 0 ? 0 : Math.round(b.a * fps)));
  let cur = 0;
  timeline.beats.forEach((b, i) => {
    if (starts[i] <= frame) {
      cur = i;
    }
  });
  const amp = timeline.amp[Math.min(frame, timeline.amp.length - 1)] ?? 0;
  void t;
  return (
    <AbsoluteFill style={{ backgroundColor: BG, backgroundImage: "radial-gradient(circle at 50% 28%, #fafafa 0, #f4f4f4 38%, #efefef 100%)" }}>
      <Audio src={staticFile(timeline.audio)} />
      {timeline.beats.map((b, i) => {
        const end = i + 1 < timeline.beats.length ? starts[i + 1] : timeline.frames;
        return (
          <Sequence key={i} name={`Beat ${i + 1}`} from={starts[i]} durationInFrames={Math.max(1, end - starts[i])} premountFor={fps}>
            <BeatView beat={b} />
          </Sequence>
        );
      })}
      <Character pose={timeline.beats[cur].pose} amp={amp} />
    </AbsoluteFill>
  );
};

/* ---------------- cover image (1080x1920) ---------------- */

// Hangul in Gaegu is ~0.95em wide, space ~0.3em, digits/latin ~0.55em.
const emWidth = (t: string): number => [...t].reduce((w, c) => w + (c === " " ? 0.3 : /[ㄱ-힣]/.test(c) ? 0.95 : 0.55), 0);
const TITLE_W = 940;

// Title is always exactly 2 lines (never wrapped, never behind the art). Font shrinks 190 -> 110;
// if a line still does not fit, rendering fails loudly: shorten it to ~9 Hangul chars.
const titleSize = (a: string, b: string): number => {
  const w = Math.max(emWidth(a), emWidth(b));
  if (w * 110 > TITLE_W) {
    throw new Error(`Thumbnail title line too long (${w.toFixed(1)}em): "${a}" / "${b}" - shorten to ~9 Hangul chars per line`);
  }
  return Math.min(190, Math.floor(TITLE_W / w));
};

export const DoodleThumb: React.FC<{
  readonly kicker: string;
  readonly line1: string;
  readonly line2: string;
  readonly props: readonly string[];
  readonly pose: Beat["pose"];
  readonly tagline: string;
}> = ({ kicker, line1, line2, props, pose, tagline }) => {
  const size = titleSize(line1, line2);
  const k = Math.min(2, 560 / props.reduce((acc, p) => acc + unitW(p), 0));
  return (
    <AbsoluteFill style={{ fontFamily, backgroundColor: BG, backgroundImage: "radial-gradient(circle at 50% 40%, #fafafa 0, #f4f4f4 40%, #ececec 100%)" }}>
      <div style={{ position: "absolute", top: 290, left: 70, fontSize: 60, fontWeight: 700, color: "#777" }}>{kicker}</div>
      <div style={{ position: "absolute", top: 370, left: 70, right: 70, lineHeight: 1.18, whiteSpace: "nowrap", fontWeight: 700 }}>
        <div style={{ fontSize: size, color: INK }}>{line1}</div>
        <div style={{ fontSize: size, color: RED }}>{line2}</div>
      </div>
      <div style={{ position: "absolute", left: 470, width: 560, top: 1180 - 100 * k, display: "flex", alignItems: "center", justifyContent: "center" }}>
        {props.map((p, i) => (
          <PropView key={`${p}${i}`} name={p} k={k} delay={0} />
        ))}
      </div>
      <Character pose={pose} amp={0} top={950} left={40} scale={1.3} />
      <div style={{ position: "absolute", left: 70, top: 790, fontSize: 70, fontWeight: 700, color: INK, background: "linear-gradient(transparent 55%, #ffe36b 55%)", padding: "0 14px" }}>{tagline}</div>
    </AbsoluteFill>
  );
};
