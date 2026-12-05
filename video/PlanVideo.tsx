import React from "react";
import {
  AbsoluteFill,
  Html5Audio,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { Cam, clamp, Grain, H, S, Vignette, W } from "./styles/religion/kit";
import {
  Animal,
  ArkFrame,
  ArkSide,
  ArkTop,
  Building,
  CountPill,
  Elder,
  Field,
  NameTitle,
  ShipSide,
  Sky,
  Txt,
  Waves,
} from "./styles/religion/silueta";
import {
  BigNum,
  Book,
  Brick,
  Cite,
  Counter,
  Curtain,
  GoldQuote,
  Mountain,
  Person,
  Question,
  Quill,
  Rainbow,
  Scroll,
  Shadows,
  Tally,
  Temple,
  Tent,
  Tomb,
  Tower,
  Vine,
} from "./styles/religion/religion";
import {
  Backdrop,
  Bubble,
  CartoonQuote,
  CartoonStat,
  CartoonTag,
  CartoonTitle,
  Chibi,
  Prop,
} from "./styles/cartoon/cartoon";
import { Captions } from "./styles/religion/captions";
import type { Figure, Plan, PlanCard, PlanItem, PlanScene, PlanTransition, SetPiece } from "./plan";

/** Volumen por efecto, igual que en la referencia. */
const VOL: Record<string, number> = {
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
const SFX_GAIN = 0.6;
const DEFAULT_CAM: [number, number, number] = [W / 2, 1110, 1.06];

/** Pack activo del plan. */
type PackName = "religion" | "cartoon";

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

const Wrap: React.FC<{ tr?: PlanTransition; children: React.ReactNode }> = ({ tr, children }) => {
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

/** Un ítem del kit, posicionado como en la referencia. */
const Item: React.FC<{ item: PlanItem; pack: PackName }> = ({ item, pack }) => {
  const delay = Math.round((item.at ?? 0) * 30);
  const cartoon = pack === "cartoon";
  switch (item.t) {
    case "name":
      return cartoon ? (
        <CartoonTitle text={item.text} y={620} delay={delay} size={item.size ?? 96} />
      ) : (
        <NameTitle text={item.text} sub={item.sub} delay={delay} size={item.size ?? 88} y={640} />
      );
    case "counter":
      return cartoon ? (
        <CartoonStat value={item.value ?? ""} label={item.label} at={delay} y={1560} />
      ) : (
        <Counter
          x={540}
          y={1600}
          label={item.label ?? ""}
          value={item.value ?? ""}
          delay={delay}
          color={item.color}
        />
      );
    case "countpill":
      return (
        <CountPill
          x={540}
          y={600}
          to={item.to}
          from={item.from ?? 0}
          unit={item.unit ?? "años"}
          color={item.color}
          delay={delay}
        />
      );
    case "cite":
      return cartoon ? (
        <CartoonTag text={item.text} at={delay} />
      ) : (
        <Cite x={540} y={1690} text={item.text} delay={delay} />
      );
    case "bignum":
      return cartoon ? (
        <CartoonTitle text={item.value} y={780} delay={delay} size={150} color="#ffd166" />
      ) : (
        <BigNum
          x={540}
          y={560}
          value={item.value}
          delay={delay}
          color={item.color}
          strike={item.strike}
        />
      );
    case "quote":
      return cartoon && item.lines?.length ? (
        <CartoonQuote lines={item.lines} y={560} at={delay} />
      ) : item.lines?.length ? (
        <GoldQuote
          x={540}
          y={520}
          lines={item.lines}
          k={interpolate(delay, [0, 20], [0, 1], clamp)}
        />
      ) : null;
    case "text":
      return (
        <Txt
          x={item.x ?? 540}
          y={item.y ?? (cartoon ? 1700 : 1480)}
          t={item.text}
          size={item.size ?? 38}
          color={item.color}
        />
      );
    case "bubble":
      return (
        <Bubble
          x={item.x ?? 540}
          y={item.y ?? 700}
          text={item.text}
          at={delay}
          color={item.color}
        />
      );
    default:
      return null;
  }
};

/** Decorados del pack bíblico. */
const ReligionSet: React.FC<{ piece: SetPiece }> = ({ piece }) => {
  switch (piece.t) {
    case "ark":
      return (
        <ArkSide x={piece.x ?? 780} y={piece.y ?? 1420} s={piece.s ?? 0.5} lit={piece.lit ?? 1} />
      );
    case "arkFrame":
      return (
        <ArkFrame
          x={piece.x ?? 760}
          y={piece.y ?? 1440}
          s={piece.s ?? 0.9}
          build={piece.build ?? 0.5}
        />
      );
    case "arkTop":
      return <ArkTop x={piece.x ?? 540} y={piece.y ?? 900} L={piece.L ?? 800} />;
    case "ship":
      return <ShipSide x={piece.x ?? 780} y={piece.y ?? 1420} s={piece.s ?? 0.5} />;
    case "animal":
      return (
        <Animal
          x={piece.x ?? 800}
          y={piece.y ?? 1430}
          s={piece.s ?? 0.8}
          kind={piece.kind ?? "big"}
        />
      );
    case "building":
      return (
        <Building
          x={piece.x ?? 820}
          y={piece.y ?? 1430}
          w={piece.w}
          h={piece.h}
          floors={piece.floors}
        />
      );
    case "field":
      return <Field x={piece.x ?? 540} y={piece.y ?? 1450} L={piece.L ?? 600} />;
    case "waves":
      return <Waves y={piece.y ?? 1450} h={piece.h ?? 470} color={piece.color} />;
    case "mountain":
      return <Mountain x={piece.x ?? 780} y={piece.y ?? 1430} s={piece.s ?? 0.8} />;
    case "rainbow":
      return <Rainbow x={piece.x ?? 540} y={piece.y ?? 1300} r={piece.r} k={piece.k} />;
    case "vine":
      return <Vine x={piece.x ?? 540} y={piece.y ?? 1440} s={piece.s} />;
    case "tent":
      return <Tent x={piece.x ?? 820} y={piece.y ?? 1440} s={piece.s} lit={piece.lit} />;
    case "scroll":
      return <Scroll x={piece.x ?? 540} y={piece.y ?? 1000} w={piece.w} h={piece.h} />;
    case "book":
      return <Book x={piece.x ?? 540} y={piece.y ?? 1000} s={piece.s} open={piece.open} />;
    case "quill":
      return <Quill x={piece.x ?? 600} y={piece.y ?? 900} s={piece.s} rot={piece.rot} />;
    case "tomb":
      return <Tomb x={piece.x ?? 820} y={piece.y ?? 1440} s={piece.s} variant={piece.variant} />;
    case "tower":
      return <Tower x={piece.x ?? 820} y={piece.y ?? 1440} s={piece.s} build={piece.build} />;
    case "temple":
      return <Temple />;
    case "brick":
      return <Brick spot={piece.spot} warm={piece.warm} />;
    case "curtain":
      return <Curtain />;
    case "tally":
      return <Tally x={piece.x ?? 540} y={piece.y ?? 900} n={piece.n} s={piece.s} />;
    case "question":
      return (
        <Question
          x={piece.x ?? 700}
          y={piece.y ?? 930}
          size={piece.size}
          delay={Math.round((piece.at ?? 0) * 30)}
        />
      );
    case "shadows":
      return <Shadows k={piece.k} />;
    default:
      return null;
  }
};

/**
 * Cada personaje del pack bíblico tiene un tamaño nativo distinto: sin esto, el anciano sale
 * diminuto al lado de un cuerpo de Person a la misma escala.
 */
const KIND_SCALE: Record<string, number> = {
  elder: 1,
  jesus: 0.8,
  noah: 0.62,
  man: 0.62,
  david: 0.62,
  pedro: 0.62,
  shadow: 0.62,
  crowd: 0.55,
};

const ReligionFigure: React.FC<{ fig: Figure }> = ({ fig }) => {
  const x = fig.x ?? 430;
  const y = fig.y ?? 1440;
  const s = (fig.scale ?? 1) * (KIND_SCALE[fig.kind ?? "elder"] ?? 1);
  if (fig.kind === "elder")
    return <Elder x={x} y={y} s={s} look={fig.look ?? 0} glow={fig.glow ?? 0} flip={fig.flip} />;
  const kind = fig.kind === "crowd" ? "crowd1" : (fig.kind ?? "man");
  return (
    <Person
      x={x}
      y={y}
      s={s}
      kind={kind as never}
      pose={(fig.pose ?? "idle") as never}
      flip={fig.flip}
      glow={fig.glow ?? 0}
    />
  );
};

const Scene: React.FC<{ scene: PlanScene; d: number; pack: PackName }> = ({ scene, d, pack }) => {
  const cam = scene.camera ?? {};
  const from = cam.from ?? DEFAULT_CAM;
  const to = cam.to ?? [from[0], from[1] - 20, from[2] * 0.97];
  const figures = scene.figures ?? (scene.figure && scene.figure !== "none" ? [scene.figure] : []);
  return (
    <Cam d={d} from={{ x: from[0], y: from[1], z: from[2] }} to={{ x: to[0], y: to[1], z: to[2] }}>
      <Screen>
        {pack === "cartoon" ? (
          <Backdrop
            mood={(scene.sky as never) ?? "day"}
            sun={scene.sun ?? 1}
            clouds={scene.rain ? 1.6 : 1}
            hills={scene.hills !== false}
          />
        ) : (
          <Sky
            mood={scene.sky as never}
            sun={scene.sun ?? (scene.sky === "night" ? 0 : 1)}
            rain={scene.rain ?? (scene.sky === "storm" ? 0.7 : 0)}
            rays={scene.rays ?? 0}
            bolts={scene.bolts}
            moon={scene.moon}
            dim={scene.dim ?? 0}
            hills={scene.hills !== false}
            ground={scene.ground !== false}
          />
        )}
        {(scene.sets ?? []).map((p, i) =>
          pack === "cartoon" ? (
            <Prop
              key={i}
              t={p.t}
              x={(p.x as number) ?? 540}
              y={(p.y as number) ?? 1450}
              s={(p.s as number) ?? 1}
            />
          ) : (
            <ReligionSet key={i} piece={p} />
          ),
        )}
        {figures.map((f, i) =>
          pack === "cartoon" ? (
            <Chibi
              key={i}
              x={f.x ?? 430}
              y={f.y ?? 1440}
              s={(f.scale ?? 1) * 1.7}
              kind={(f.kind ?? "hero") as never}
              pose={(f.pose ?? "idle") as never}
              flip={f.flip}
            />
          ) : (
            <ReligionFigure key={i} fig={f} />
          ),
        )}
        {(scene.items ?? []).map((it, i) => (
          <Item key={i} item={it} pack={pack} />
        ))}
      </Screen>
    </Cam>
  );
};

/** Tarjeta de capítulo a pantalla completa, con entrada y salida suaves. */
const CardBody: React.FC<{ card: PlanCard; d: number }> = ({ card, d }) => {
  const f = useCurrentFrame();
  const k = Math.min(
    interpolate(f, [0, 10], [0, 1], clamp),
    interpolate(f, [d - 12, d], [1, 0], clamp),
  );
  const accent = card.accent ?? "#f0b85a";
  return (
    <AbsoluteFill
      style={{ background: "#0b0910", alignItems: "center", justifyContent: "center", opacity: k }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(circle at 50% 45%, ${accent}22 0%, transparent 60%)`,
        }}
      />
      {card.kicker ? (
        <div
          style={{
            color: accent,
            fontSize: 30,
            letterSpacing: 10,
            textTransform: "uppercase",
            marginBottom: 28,
            opacity: 0.9,
          }}
        >
          {card.kicker}
        </div>
      ) : null}
      <div
        style={{
          color: "#f6efe2",
          fontSize: 96,
          fontWeight: 700,
          textAlign: "center",
          padding: "0 90px",
          lineHeight: 1.1,
          textTransform: "uppercase",
          letterSpacing: 4,
        }}
      >
        {card.title}
      </div>
      <div
        style={{
          width: 220 * interpolate(f, [8, 26], [0, 1], clamp),
          height: 6,
          background: accent,
          marginTop: 40,
          borderRadius: 3,
        }}
      />
    </AbsoluteFill>
  );
};

export const PlanVideo: React.FC<{ plan: Plan }> = ({ plan }) => {
  const end = S(plan.duration);
  const music = plan.music;
  const pack: PackName = (plan.pack as PackName) ?? "religion";
  return (
    <AbsoluteFill style={{ background: "#05040a" }}>
      <Html5Audio src={staticFile(plan.audio)} />
      {music ? (
        <Html5Audio
          src={staticFile(`sfx/${music.src}.wav`)}
          loop
          volume={(f) =>
            (music.vol ?? 0.06) * interpolate(f, [0, 20, end - 30, end], [0, 1, 1, 0], clamp)
          }
        />
      ) : null}
      {plan.scenes.map((scene, i) => {
        const from = S(scene.from);
        const d = Math.max(1, S(scene.to) - from);
        return (
          <React.Fragment key={i}>
            <Sequence from={from} durationInFrames={d}>
              <Wrap tr={scene.tr}>
                <Scene scene={scene} d={d} pack={pack} />
              </Wrap>
            </Sequence>
            {(scene.sfx ?? []).map((name, k) => (
              <Sequence key={`${name}${k}`} from={from} durationInFrames={60} layout="none">
                <Html5Audio
                  src={staticFile(`sfx/${name}.wav`)}
                  volume={(VOL[name] ?? 0.2) * SFX_GAIN}
                />
              </Sequence>
            ))}
          </React.Fragment>
        );
      })}
      <Vignette k={0.35} />
      <Grain k={0.06} />
      <Captions captions={plan.captions} keywords={plan.keywords} top={190} max={3} />
      {/* Las tarjetas de capítulo tapan todo, subtítulos incluidos. */}
      {(plan.cards ?? []).map((card, i) => {
        const from = S(card.from);
        const d = Math.max(1, S(card.to) - from);
        return (
          <Sequence key={`card${i}`} from={from} durationInFrames={d}>
            <CardBody card={card} d={d} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
