import React from "react";
import {
  AbsoluteFill,
  Html5Audio,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
} from "remotion";
import type { Caption } from "@remotion/captions";
// Este archivo es el patrón de referencia escrito a mano; no se renderiza desde la CLI.
const captionsJson: Caption[] = [];
import { Captions } from "./captions";
import { C, Cam, clamp, FONT, Grain, H, Label, S, View, Vignette, W } from "./kit";
import {
  Ark,
  BigNum,
  BlueRays,
  Book,
  Brick,
  Cite,
  Counter,
  Curtain,
  GOLD,
  GoldQuote,
  Mountain,
  Neon,
  Night,
  Person,
  Question,
  Quill,
  Rainbow,
  ramp,
  RED,
  Scroll,
  Shadows,
  Sunset,
  Tally,
  TallyField,
  Temple,
  Tent,
  Tomb,
  Tower,
  useT,
  Vine,
} from "./religion";

// ====== AJUSTES DEL VIDEO ======
export const END = 82.85;
const KEYWORDS = [
  "Biblia",
  "Noé?",
  "350",
  "noche.",
  "viña,",
  "embriagó",
  "tienda.",
  "silencio,",
  "950",
  "tumba,",
  "Turquía,",
  "Líbano",
  "Azerbaiyán.",
  "fechas,",
  "Babel,",
  "espalda",
  "58",
  "héroes.",
  "Hebreos",
  "fe.",
  "final",
  "pecado",
  "Hijo",
  "palabra.",
];

type Sfx =
  | "whoosh"
  | "pop"
  | "ding"
  | "tick"
  | "sparkle"
  | "impact"
  | "heartbeat"
  | "riser"
  | "click"
  | "chip"
  | "bip"
  | "glitch"
  | "gota"
  | "blop"
  | "toque"
  | "zumbido";
type Trans = "cut" | "fade" | "zoom";
type SfxAt = Sfx | [Sfx, number];
type Shot = { t: number; r: (d: number) => React.ReactNode; sfx?: SfxAt[]; tr?: Trans };
const SFX_GAIN = 0.6;
const VOL: Record<Sfx, number> = {
  whoosh: 0.18,
  pop: 0.22,
  ding: 0.2,
  tick: 0.22,
  sparkle: 0.18,
  impact: 0.28,
  heartbeat: 0.4,
  riser: 0.2,
  click: 0.3,
  chip: 0.2,
  bip: 0.18,
  glitch: 0.2,
  gota: 0.3,
  blop: 0.3,
  toque: 0.3,
  zumbido: 0.2,
};
const sh = (t: number, r: Shot["r"], sfx?: SfxAt[], tr: Trans = "cut"): Shot => ({ t, r, sfx, tr });
const v = (x: number, y: number, z: number): View => ({ x, y, z });
const Screen: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg
    viewBox={`0 0 ${W} ${H}`}
    width="100%"
    height="100%"
    style={{ position: "absolute", inset: 0 }}
  >
    {children}
  </svg>
);
const F = () => useCurrentFrame();

const shots: Shot[] = [
  // 1. GANCHO: Noé en la pared de ladrillo, primer plano
  sh(
    0,
    (d) => {
      const t = useT(0);
      return (
        <Cam d={d} from={v(540, 1080, 1.9)} to={v(540, 1110, 1.65)}>
          <Brick />
          <Person x={540} y={1500} kind="noah" />
          <Question x={680} y={930} delay={t(1.4)} size={80} />
        </Cam>
      );
    },
    ["whoosh", ["pop", 1.4]],
  ),
  sh(
    2.0,
    (d) => (
      <Cam d={d} from={v(540, 1180, 1.25)} to={v(540, 1150, 1.05)}>
        <Brick />
        <Person x={540} y={1500} kind="noah" eyes="half" />
        <Question x={720} y={930} size={90} />
        <Question x={370} y={980} delay={14} size={70} />
      </Cam>
    ),
    [["pop", 0.45]],
  ),
  // 2. El hombre que salvó a la humanidad
  sh(
    3.36,
    (d) => {
      const f = F();
      const t = useT(3.36);
      return (
        <Cam d={d} from={v(540, 1080, 1.18)} to={v(540, 1000, 1.0)}>
          <Sunset />
          <Rainbow x={760} y={1070} r={470} k={0.42 * ramp(f, 4, 24)} />
          <Mountain x={760} y={1080} s={0.8} />
          <Ark x={765} y={805} s={0.42} />
          <Person x={330} y={1430} s={0.95} kind="noah" pose={f > t(4.0) ? "raise" : "idle"} />
        </Cam>
      );
    },
    ["whoosh", ["sparkle", 0.5]],
    "fade",
  ),
  // 3. vivió 350 años más
  sh(
    5.14,
    (d) => {
      const f = F();
      const t = useT(5.14);
      const p = ramp(f, t(5.5), t(7.85));
      return (
        <Cam d={d} from={v(540, 960, 1.0)} to={v(540, 940, 0.96)}>
          <Sunset />
          <Mountain x={760} y={1080} s={0.8} />
          <Ark x={765} y={805} s={0.42} />
          <TallyField
            x0={60}
            y0={360}
            w={960}
            h={420}
            n={70}
            p={p}
            color={GOLD}
            seed="a"
            s={0.62}
          />
          <Person x={330} y={1430} s={0.95} kind="noah" pose="raise" />
          <Counter x={540} y={1600} label="años" value={Math.round(350 * p)} />
          <Cite x={540} y={1690} text="Génesis 9:28" delay={8} />
        </Cam>
      );
    },
    ["tick", ["tick", 0.6], ["tick", 1.2], ["tick", 1.8]],
  ),
  // 4. ...la Biblia solo cuenta una noche
  sh(
    7.91,
    (d) => {
      const f = F();
      const t = useT(7.91);
      const hk = ramp(f, t(10.7), t(11.0));
      return (
        <Cam d={d} from={v(540, 940, 0.96)} to={v(540, 640, 1.35)} ease="inOut">
          <Sunset dark={0.62 * ramp(f, 0, t(10.2))} rays={1 - ramp(f, 0, t(10))} />
          <Mountain x={760} y={1080} s={0.8} />
          <TallyField
            x0={60}
            y0={360}
            w={960}
            h={420}
            n={70}
            p={1}
            color={GOLD}
            seed="a"
            s={0.62}
            dim={1 - 0.72 * ramp(f, t(9.4), t(10.4))}
            hi={38}
            hiColor={RED}
            hiK={hk}
          />
          <Person x={330} y={1430} s={0.95} kind="noah" />
          <Counter
            x={540}
            y={1600}
            label={hk > 0.5 ? "noches" : "años"}
            value={hk > 0.5 ? 1 : 350}
            color={hk > 0.5 ? RED : "#fff"}
          />
        </Cam>
      );
    },
    [["heartbeat", 2.85]],
  ),
  // 5. Noé plantó una viña
  sh(
    11.68,
    (d) => {
      const f = F();
      const t = useT(11.68);
      return (
        <Cam d={d} from={v(560, 1150, 1.15)} to={v(580, 1120, 1.22)}>
          <Night ground="hill" moon={[820, 560]} />
          <Vine x={730} y={1330} g={ramp(f, t(12.1), t(12.9))} s={1.05} />
          <Person x={420} y={1360} s={0.95} kind="noah" pose="plant" />
          <Cite x={560} y={1560} text="Génesis 9:20" delay={6} />
        </Cam>
      );
    },
    ["whoosh", ["blop", 0.5]],
    "fade",
  ),
  // 6. bebió del vino, se embriagó
  sh(
    13.07,
    (d) => {
      const f = F();
      const t = useT(13.07);
      const drunk = ramp(f, t(14.1), t(14.7));
      return (
        <Cam d={d} from={v(540, 1060, 1.5)} to={v(540, 1080, 1.35)}>
          <Night ground="hill" moon={[820, 560]} />
          <Vine x={860} y={1330} s={0.95} />
          <Person
            x={500}
            y={1400}
            kind="noah"
            pose="cup"
            cup
            eyes={drunk > 0.3 ? "half" : "open"}
            tilt={drunk * 7 * Math.sin(f / 9)}
          />
          <rect
            x={-200}
            y={-200}
            width={1480}
            height={2400}
            fill="#a0142a"
            opacity={0.14 * drunk}
          />
        </Cam>
      );
    },
    [
      ["gota", 0.2],
      ["glitch", 1.1],
    ],
  ),
  // 7. quedó desnudo dentro de su tienda
  sh(
    14.72,
    (d) => (
      <Cam d={d} from={v(540, 1180, 0.98)} to={v(540, 1260, 1.45)}>
        <Night ground="hill" moon={[820, 560]} />
        <Tent x={540} y={1380} s={1.15} />
        <Cite x={540} y={1560} text="Génesis 9:21" delay={8} />
      </Cam>
    ),
    ["whoosh"],
  ),
  // 8. Después, silencio
  sh(
    17.0,
    (d) => {
      const f = F();
      const t = useT(17.0);
      return (
        <Cam d={d} from={v(540, 1200, 1.25)} to={v(540, 1150, 0.92)}>
          <Night ground="hill" moon={[820, 560]} />
          <Tent x={540} y={1380} s={1.15} lit={1 - ramp(f, t(17.4), t(18.2))} />
        </Cam>
      );
    },
    [["zumbido", 0.6]],
  ),
  // 9. «Y fueron todos los días de Noé 950 años; y murió»
  sh(
    18.75,
    (d) => {
      const f = F();
      const t = useT(18.75);
      const W2: [string, number][][] = [
        [
          ["«Y", t(19.43)],
          ["fueron", t(19.6)],
          ["todos", t(20.15)],
        ],
        [
          ["los", t(20.51)],
          ["días", t(20.77)],
          ["de", t(21.2)],
          ["Noé", t(21.37)],
        ],
        [["novecientos", t(21.71)]],
        [
          ["cincuenta", t(22.0)],
          ["años;", t(22.49)],
        ],
        [
          ["y", t(23.19)],
          ["murió».", t(23.24)],
        ],
      ];
      return (
        <Cam d={d} from={v(540, 1020, 1.0)} to={v(540, 1060, 1.08)}>
          <Curtain />
          <Scroll x={540} y={960} w={600} h={640} open={ramp(f, 0, 14)}>
            <GoldQuote x={0} y={-200} lines={W2} size={52} color="#5a3412" stroke="#f3e2bc" />
          </Scroll>
          <BigNum x={540} y={1440} value="950" delay={t(21.71)} size={190} />
          <Cite x={540} y={1640} text="Génesis 9:29" delay={10} />
        </Cam>
      );
    },
    ["whoosh", ["sparkle", 2.96]],
    "fade",
  ),
  // 10. Ni dónde, ni cómo
  sh(
    24.12,
    (d) => {
      const t = useT(24.12);
      return (
        <Cam d={d} from={v(540, 1200, 1.25)} to={v(540, 1220, 1.32)}>
          <Night ground="dunes" moon={[300, 600]} />
          <ellipse cx={540} cy={1385} rx={150} ry={34} fill="#140f22" />
          <Question x={420} y={1150} delay={t(24.28)} />
          <Question x={660} y={1110} delay={t(24.93)} />
        </Cam>
      );
    },
    [
      ["pop", 0.16],
      ["pop", 0.8],
    ],
  ),
  // 11. tres lugares dicen tener su tumba
  sh(
    25.78,
    (d) => {
      const t = useT(25.78);
      const tombs = [220, 540, 860];
      return (
        <Cam d={d} from={v(540, 1200, 0.98)} to={v(540, 1220, 1.04)}>
          <Night ground="dunes" moon={[300, 560]} />
          {tombs.map((x, i) => (
            <PopIn key={i} delay={t(25.94) + i * 6} x={x} y={1440}>
              <Tomb x={0} y={0} s={0.62} variant={i} />
            </PopIn>
          ))}
          <Counter x={540} y={1620} label="tumbas" value={3} delay={t(26.3)} />
        </Cam>
      );
    },
    [
      ["pop", 0.16],
      ["pop", 0.36],
      ["pop", 0.56],
    ],
    "fade",
  ),
  ...[
    { t: 28.79, x: 220, name: "Turquía", at: 29.15 },
    { t: 29.94, x: 540, name: "Líbano", at: 30.44 },
    { t: 31.08, x: 860, name: "Azerbaiyán", at: 31.54 },
  ].map((o, i) =>
    sh(
      o.t,
      (d) => {
        const t = useT(o.t);
        return (
          <Cam d={d} from={v(o.x, 1250, 1.75)} to={v(o.x, 1240, 1.9)}>
            <Night ground="dunes" moon={[300, 560]} />
            {[220, 540, 860].map((x, k) => (
              <Tomb key={k} x={x} y={1440} s={0.62} variant={k} />
            ))}
            <Label x={o.x} y={1520} text={o.name} color={GOLD} size={30} delay={t(o.at)} />
          </Cam>
        );
      },
      [i === 0 ? "whoosh" : "whoosh", ["pop", o.at - o.t]],
    ),
  ),
  // 12. Pero lo más inquietante está en las fechas
  sh(
    32.52,
    (d) => {
      const f = F();
      const t = useT(32.52);
      return (
        <Cam d={d} from={v(540, 1150, 1.0)} to={v(540, 1120, 1.12)}>
          <Brick />
          <TallyField
            x0={80}
            y0={560}
            w={920}
            h={760}
            n={48}
            p={ramp(f, 6, t(34.7))}
            color={GOLD}
            seed="b"
            s={0.7}
            k={0.95}
          />
          <Person x={540} y={1500} kind="noah" />
        </Cam>
      );
    },
    ["whoosh", ["tick", 0.4], ["tick", 0.9], ["tick", 1.4], ["tick", 1.9]],
    "fade",
  ),
  // 13. si sumas las edades del Génesis
  sh(
    34.76,
    (d) => {
      const f = F();
      const rows: [string, string][] = [
        ["Diluvio", "0"],
        ["Arfaxad", "+2"],
        ["Sala", "+35"],
        ["Heber", "+30"],
        ["Peleg", "+34"],
        ["Reu", "+30"],
        ["Serug", "+32"],
        ["Nacor", "+30"],
        ["Taré", "+29"],
        ["Abram", "+70"],
      ];
      return (
        <Cam d={d} from={v(540, 1000, 1.05)} to={v(540, 1000, 1.12)}>
          <Temple />
          <Scroll x={540} y={1010} w={540} h={760} open={ramp(f, 0, 8)}>
            {rows.map(([n, a], i) => (
              <g key={i} opacity={interpolate(f, [4 + i * 3, 8 + i * 3], [0, 1], clamp)}>
                <text
                  x={-210}
                  y={-300 + i * 58}
                  fontFamily={FONT}
                  fontWeight={700}
                  fontSize={36}
                  fill="#5a3412"
                >
                  {n}
                </text>
                <text
                  x={210}
                  y={-300 + i * 58}
                  textAnchor="end"
                  fontFamily={FONT}
                  fontWeight={800}
                  fontSize={36}
                  fill="#8a1c22"
                >
                  {a}
                </text>
              </g>
            ))}
            <g opacity={interpolate(f, [38, 44], [0, 1], clamp)}>
              <line x1={-210} y1={290} x2={210} y2={290} stroke="#5a3412" strokeWidth={4} />
              <text
                x={210}
                y={345}
                textAnchor="end"
                fontFamily={FONT}
                fontWeight={800}
                fontSize={44}
                fill="#5a3412"
              >
                = 292 años
              </text>
            </g>
          </Scroll>
          <Cite x={540} y={1470} text="Génesis 11:10-26" delay={10} />
        </Cam>
      );
    },
    ["whoosh", ["tick", 0.3], ["tick", 0.6], ["tick", 0.9], ["ding", 1.35]],
  ),
  // 14. Noé seguía vivo en los días de la torre de Babel
  sh(
    36.37,
    (d) => {
      const f = F();
      const t = useT(36.37);
      return (
        <Cam d={d} from={v(540, 1000, 1.0)} to={v(600, 960, 1.06)}>
          <Sunset />
          <Tower x={680} y={1225} s={0.95} build={ramp(f, t(36.6), t(38.5))} />
          <Person x={250} y={1450} s={0.82} kind="noah" />
          <Cite x={540} y={1660} text="Génesis 10:25" delay={t(38.32)} />
        </Cam>
      );
    },
    ["whoosh", ["toque", 0.6], ["toque", 1.1], ["toque", 1.6], ["impact", 1.95]],
    "fade",
  ),
  // 15. vio a la humanidad darle la espalda a Dios
  sh(
    39.15,
    (d) => {
      const f = F();
      const crowd = [
        { x: 430, y: 1560, s: 0.62, k: "crowd1" },
        { x: 560, y: 1600, s: 0.66, k: "crowd2" },
        { x: 700, y: 1570, s: 0.62, k: "man" },
        { x: 820, y: 1620, s: 0.68, k: "crowd1" },
        { x: 500, y: 1700, s: 0.72, k: "crowd2" },
        { x: 760, y: 1720, s: 0.74, k: "crowd1" },
      ] as const;
      return (
        <Cam d={d} from={v(560, 1150, 0.95)} to={v(600, 1080, 1.05)}>
          <Sunset dark={0.25} />
          <Tower x={680} y={1225} s={0.95} />
          {crowd.map((c, i) => {
            const p = interpolate(f, [0, d], [0, 1], clamp);
            return (
              <Person
                key={i}
                x={c.x + (680 - c.x) * p * 0.25}
                y={c.y - 170 * p}
                s={c.s * (1 - 0.3 * p)}
                kind={c.k}
                back
                walk={1}
              />
            );
          })}
          <Person x={210} y={1460} s={0.82} kind="noah" pose="chest" eyes="half" />
        </Cam>
      );
    },
    [],
  ),
  // 16. murió cuando Abraham ya tenía 58 años
  sh(
    43.31,
    (d) => {
      const f = F();
      const t = useT(43.31);
      const X = (yr: number) => 110 + yr * 1.8;
      const pn = ramp(f, 0, t(43.8));
      const pa = ramp(f, t(44.27), t(44.8));
      return (
        <Cam d={d} from={v(540, 1000, 1.0)} to={v(600, 1020, 1.08)}>
          <BlueRays ground={false} />
          <text x={110} y={830} fontFamily={FONT} fontWeight={800} fontSize={40} fill={GOLD}>
            Noé
          </text>
          <rect
            x={X(0)}
            y={860}
            width={(X(350) - X(0)) * pn}
            height={46}
            rx={23}
            fill={GOLD}
            opacity={0.9}
          />
          <text
            x={X(292)}
            y={1040}
            fontFamily={FONT}
            fontWeight={800}
            fontSize={40}
            fill={C.ice}
            opacity={pa > 0 ? 1 : 0}
          >
            Abraham
          </text>
          <rect
            x={X(292)}
            y={1070}
            width={(X(467) - X(292)) * pa}
            height={46}
            rx={23}
            fill={C.ice}
            opacity={0.9}
          />
          {pa > 0.9 && (
            <rect
              x={X(292)}
              y={840}
              width={X(350) - X(292)}
              height={300}
              rx={18}
              fill="#fff"
              opacity={0.12 * ramp(f, t(45.2), t(45.5))}
              stroke="#fff"
              strokeWidth={3}
              strokeDasharray="10 10"
            />
          )}
          <text
            x={X(0)}
            y={1220}
            fontFamily={FONT}
            fontWeight={600}
            fontSize={26}
            fill="rgba(255,255,255,0.6)"
          >
            diluvio
          </text>
          <BigNum x={X(321)} y={1330} value="58" delay={t(45.39)} size={150} />
          <Counter x={540} y={1540} label="años después del diluvio" value={Math.round(350 * pn)} />
        </Cam>
      );
    },
    ["whoosh", ["sparkle", 1.0], ["pop", 2.08]],
    "fade",
  ),
  // 17. ¿Por qué la Biblia cierra su historia con su peor noche?
  sh(
    46.52,
    (d) => {
      const f = F();
      const t = useT(46.52);
      return (
        <Cam d={d} from={v(540, 1000, 1.0)} to={v(600, 960, 1.15)}>
          <Curtain />
          <Book x={540} y={1000} s={1.25} open={ramp(f, 2, 22)}>
            {f > t(48.84) && (
              <Neon color={RED} k={ramp(f, t(48.84), t(49.1))}>
                <Tally x={120} y={60} n={1} s={1.2} />
              </Neon>
            )}
          </Book>
          <Question x={860} y={700} delay={t(46.9)} />
        </Cam>
      );
    },
    ["whoosh", ["pop", 0.4], ["heartbeat", 2.3]],
    "fade",
  ),
  // 18. la Biblia no esconde las caídas de sus héroes
  sh(
    49.68,
    (d) => {
      const f = F();
      const t = useT(49.68);
      const heroes = [
        { x: 290, k: "noah", n: "Noé" },
        { x: 540, k: "david", n: "David" },
        { x: 790, k: "pedro", n: "Pedro" },
      ] as const;
      return (
        <Cam d={d} from={v(540, 1150, 1.06)} to={v(540, 1120, 0.98)}>
          <Temple />
          {heroes.map((h, i) => (
            <g key={i}>
              <Person x={h.x} y={1470} s={0.72} kind={h.k} eyes={f > t(51.5) ? "half" : "open"} />
              {f > t(51.5) + i * 5 && (
                <Neon color={RED} k={ramp(f, t(51.5) + i * 5, t(51.5) + i * 5 + 6)}>
                  <Tally x={h.x} y={1040} n={1} s={1} />
                </Neon>
              )}
              <Label x={h.x} y={1540} text={h.n} color={C.cream} size={26} delay={6 + i * 5} />
            </g>
          ))}
        </Cam>
      );
    },
    ["whoosh", ["heartbeat", 1.82]],
    "fade",
  ),
  // 19. Hebreos no recuerda a Noé por esa noche, sino por su fe
  sh(
    52.92,
    (d) => {
      const f = F();
      const t = useT(52.92);
      const red = ramp(f, t(56.6), t(56.9)) * (1 - ramp(f, t(57.4), t(57.9)));
      const fe = ramp(f, t(57.95), t(58.3));
      return (
        <Cam d={d} from={v(540, 1000, 0.95)} to={v(540, 980, 1.25)}>
          <BlueRays glow={1 + fe} />
          <Book x={540} y={1000} s={1.25} open={1}>
            <Neon color={RED} k={red}>
              <Tally x={-120} y={30} n={1} s={1.2} />
            </Neon>
            <g opacity={fe}>
              <circle cx={120} cy={10} r={110} fill={GOLD} opacity={0.25} />
              <text
                x={120}
                y={45}
                textAnchor="middle"
                fontFamily={FONT}
                fontStyle="italic"
                fontWeight={800}
                fontSize={110}
                fill="#d89a1a"
              >
                fe
              </text>
            </g>
          </Book>
          <Cite x={540} y={1330} text="Hebreos 11:7" delay={t(54.92)} />
        </Cam>
      );
    },
    ["whoosh", ["pop", 2.0], ["sparkle", 5.05], ["ding", 5.1]],
    "fade",
  ),
  // 20. Quizás tú también sientes que tu peor momento...
  sh(
    59.04,
    (d) => {
      const f = F();
      const t = useT(59.04);
      return (
        <Cam d={d} from={v(540, 1100, 1.8)} to={v(540, 1110, 1.6)}>
          <Brick redGlow={ramp(f, t(60.7), t(61.2))} />
          <Person x={540} y={1500} kind="man" eyes="half" />
          {f > t(60.72) && (
            <Neon color={RED} k={ramp(f, t(60.72), t(61.0))}>
              <Tally x={700} y={960} n={1} s={1.1} />
            </Neon>
          )}
        </Cam>
      );
    },
    ["whoosh", ["heartbeat", 1.68]],
    "fade",
  ),
  sh(
    62.07,
    (d) => {
      const f = F();
      return (
        <Cam d={d} from={v(540, 1220, 1.1)} to={v(540, 1200, 0.96)}>
          <Brick redGlow={1} />
          <Person x={540} y={1500} kind="man" eyes="half" pose="cross" />
          <Neon color={RED}>
            <Tally x={720} y={930} n={1} s={1.3} />
          </Neon>
          <Shadows k={ramp(f, 0, 12)} />
        </Cam>
      );
    },
    [["glitch", 0.1]],
  ),
  // 21. pero Dios no escribe tu final con tu peor noche
  sh(
    64.2,
    (d) => {
      const f = F();
      const t = useT(64.2);
      const wr = ramp(f, t(64.6), t(66.9));
      return (
        <Cam d={d} from={v(540, 1000, 1.0)} to={v(600, 990, 1.2)}>
          <BlueRays />
          <Book x={540} y={1000} s={1.25} open={1}>
            <Neon color={RED} k={1 - 0.8 * ramp(f, t(66.6), t(67.1))}>
              <Tally x={-120} y={20} n={1} s={1.2} />
            </Neon>
            {[0, 1, 2, 3, 4].map((i) => {
              const k = Math.max(0, Math.min(1, wr * 5 - i));
              return (
                <line
                  key={i}
                  x1={40}
                  y1={-100 + i * 50}
                  x2={40 + 170 * k}
                  y2={-100 + i * 50}
                  stroke="#d89a1a"
                  strokeWidth={8}
                  strokeLinecap="round"
                />
              );
            })}
            <Quill
              x={40 + 170 * Math.max(0, Math.min(1, (wr * 5) % 1 || (wr >= 1 ? 1 : 0)))}
              y={-100 + Math.min(4, Math.floor(wr * 5)) * 50}
              s={0.8}
            />
          </Book>
        </Cam>
      );
    },
    ["whoosh", ["sparkle", 0.6]],
    "fade",
  ),
  // 22. Eso no significa que el pecado no importe
  sh(
    67.68,
    (d) => {
      const f = F();
      return (
        <Cam d={d} from={v(540, 1000, 1.0)} to={v(540, 1000, 1.1)}>
          <Curtain />
          <Scroll x={540} y={1000} w={520} h={620} open={ramp(f, 0, 10)}>
            <Neon color={RED} k={0.85 + 0.15 * Math.sin(f / 4)}>
              <Tally x={0} y={0} n={1} s={2.2} />
            </Neon>
          </Scroll>
        </Cam>
      );
    },
    ["whoosh", ["heartbeat", 1.2]],
    "fade",
  ),
  // 23. Jesús mismo advirtió: como en los días de Noé
  sh(
    70.0,
    (d) => {
      const f = F();
      const t = useT(70.0);
      return (
        <Cam d={d} from={v(540, 1120, 1.2)} to={v(540, 1060, 1.05)}>
          <Sunset />
          <PopIn delay={t(72.46)} x={860} y={1095}>
            <Ark x={0} y={0} s={0.22} />
          </PopIn>
          <Person x={540} y={1430} kind="jesus" pose={f > t(70.72) ? "point" : "idle"} />
          <Cite x={540} y={1610} text="Mateo 24:37" delay={t(71.57)} />
        </Cam>
      );
    },
    ["whoosh", ["pop", 2.46]],
    "fade",
  ),
  sh(
    72.96,
    (d) => {
      const f = F();
      const t = useT(72.96);
      const g = ramp(f, t(73.5), t(74.8));
      return (
        <Cam d={d} from={v(540, 1060, 1.05)} to={v(540, 900, 0.95)} ease="inOut">
          <Sunset rays={1 + 2.2 * g} sun={1 + 0.5 * g} />
          <Ark x={860} y={1095} s={0.22} />
          <Person x={540} y={1430} kind="jesus" pose="raise" glow={g} />
        </Cam>
      );
    },
    [
      ["riser", 1.2],
      ["sparkle", 1.4],
    ],
  ),
  // 24. Así que esta noche, dile: «Señor...»
  sh(
    75.72,
    (d) => {
      const f = F();
      const t = useT(75.72);
      const warm = ramp(f, t(80.9), t(82.3));
      return (
        <>
          <Cam d={d} from={v(540, 1200, 1.2)} to={v(540, 1180, 1.32)}>
            <Brick warm={warm} spot={1 + warm * 0.6} />
            <Person x={540} y={1500} kind="man" pose="chest" eyes="closed" glow={warm * 0.8} />
            <Neon color={RED} k={1 - ramp(f, t(80.94), t(81.6))}>
              <Tally x={720} y={950} n={1} s={1.0} />
            </Neon>
          </Cam>
          <Screen>
            <GoldQuote
              x={540}
              y={500}
              size={44}
              lines={[
                [
                  ["«Señor,", t(77.2)],
                  ["no", t(77.82)],
                  ["quiero", t(77.91)],
                  ["que", t(78.36)],
                ],
                [
                  ["mi", t(78.51)],
                  ["peor", t(78.64)],
                  ["noche", t(78.9)],
                  ["sea", t(79.24)],
                ],
                [
                  ["mi", t(79.44)],
                  ["última", t(79.57)],
                  ["palabra.", t(80.04)],
                ],
                [
                  ["Escribe", t(80.94)],
                  ["tú", t(81.65)],
                  ["mi", t(82.18)],
                  ["final».", t(82.23)],
                ],
              ]}
            />
          </Screen>
        </>
      );
    },
    ["whoosh", ["sparkle", 5.3], ["ding", 6.5]],
    "fade",
  ),
];

function PopIn({
  delay,
  x,
  y,
  children,
}: {
  delay: number;
  x: number;
  y: number;
  children: React.ReactNode;
}) {
  const f = useCurrentFrame();
  const k = interpolate(f, [delay, delay + 8], [0, 1], clamp);
  const s = k < 1 ? 0.6 + 0.5 * k : 1;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={k}>
      {children}
    </g>
  );
}

const MUSIC = { src: "m_night", vol: 0.06 };

const ShotR: React.FC<{ r: Shot["r"]; d: number }> = ({ r, d }) => <>{r(d)}</>;
const Wrap: React.FC<{ tr?: Trans; children: React.ReactNode }> = ({ tr, children }) => {
  const f = useCurrentFrame();
  if (tr === "fade")
    return (
      <AbsoluteFill style={{ opacity: interpolate(f, [0, 8], [0, 1], clamp) }}>
        {children}
      </AbsoluteFill>
    );
  if (tr === "zoom")
    return (
      <AbsoluteFill
        style={{
          transform: `scale(${interpolate(f, [0, 8], [1.12, 1], clamp)})`,
          opacity: interpolate(f, [0, 5], [0, 1], clamp),
        }}
      >
        {children}
      </AbsoluteFill>
    );
  return <>{children}</>;
};

export const Full: React.FC = () => {
  const end = S(END);
  return (
    <AbsoluteFill style={{ background: "#05040a" }}>
      <Html5Audio src={staticFile("voz.wav")} />
      <Html5Audio
        src={staticFile(`sfx/${MUSIC.src}.wav`)}
        loop
        volume={(f) => MUSIC.vol * interpolate(f, [0, 20, end - 30, end], [0, 1, 1, 0], clamp)}
      />
      {shots.map((x, i) => {
        const from = S(x.t);
        const d = (i + 1 < shots.length ? S(shots[i + 1].t) : end) - from;
        return (
          <React.Fragment key={i}>
            <Sequence from={from} durationInFrames={d}>
              <Wrap tr={x.tr}>
                <ShotR r={x.r} d={d} />
              </Wrap>
            </Sequence>
            {(x.sfx ?? []).map((e, k) => {
              const [s, delay] = Array.isArray(e) ? e : [e, 0];
              return (
                <Sequence
                  key={`${s}${k}`}
                  from={Math.max(0, from + Math.round(delay * 30) - (s === "riser" ? 40 : 0))}
                  durationInFrames={60}
                  layout="none"
                >
                  <Html5Audio src={staticFile(`sfx/${s}.wav`)} volume={VOL[s] * SFX_GAIN} />
                </Sequence>
              );
            })}
          </React.Fragment>
        );
      })}
      <Vignette k={0.35} />
      <Grain k={0.06} />
      <Captions captions={captionsJson as Caption[]} keywords={KEYWORDS} top={300} max={3} />
    </AbsoluteFill>
  );
};
