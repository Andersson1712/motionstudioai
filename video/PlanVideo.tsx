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
import {
  Bokeh as ExplainerBackground,
  Captions as ExplainerCaptions,
  Kicker,
} from "./styles/explainer/kit";
import { Subject as ExplainerSubject } from "./styles/explainer/subjects";
import { Prop as ExplainerProp } from "./styles/explainer/props";
import { Item as ExplainerItem } from "./styles/explainer/items";
import { transitionStyle } from "./lib/transition.mjs";
import { visibleItems } from "./lib/caption-dedupe.mjs";
import { explainerSceneLayout } from "./styles/explainer/layout.mjs";
import type {
  Caption,
  Figure,
  Plan,
  PlanItem,
  PlanScene,
  PlanTransition,
  SetPiece,
} from "./plan";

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
type PackName = "religion" | "cartoon" | "explainer";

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

/**
 * Entrada de una escena. La matemática vive en lib/transition.mjs: nunca arranca en opacidad
 * 0 porque no hay escena debajo (las secuencias no se solapan) y eso daba un fotograma negro.
 */
const Wrap: React.FC<{ tr?: PlanTransition; children: React.ReactNode }> = ({ tr, children }) => {
  const f = useCurrentFrame();
  const { opacity, scale } = transitionStyle(tr, f);
  if (opacity === 1 && scale === 1) return <>{children}</>;
  return (
    <AbsoluteFill style={{ opacity, transform: scale === 1 ? undefined : `scale(${scale})` }}>
      {children}
    </AbsoluteFill>
  );
};

/** Un ítem del kit, posicionado como en la referencia. `zoom` es el zoom máximo de la escena: el
 * título lo necesita para no salirse del cuadro (T27). */
const Item: React.FC<{
  item: PlanItem;
  pack: PackName;
  zoom?: number;
  band?: { top: number; bottom: number };
}> = ({ item, pack, zoom = 1, band }) => {
  const delay = Math.round((item.at ?? 0) * 30);
  // El pack explicativo tiene sus propios gráficos: interfaz oscura, naranja de acento.
  if (pack === "explainer") return <ExplainerItem item={item} band={band} />;
  const cartoon = pack === "cartoon";
  switch (item.t) {
    case "name":
      return cartoon ? (
        <CartoonTitle text={item.text} y={620} delay={delay} size={item.size ?? 96} />
      ) : (
        <NameTitle
          text={item.text}
          sub={item.sub}
          delay={delay}
          size={item.size ?? 88}
          y={640}
          zoom={zoom}
        />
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
};

const ReligionFigure: React.FC<{ fig: Figure }> = ({ fig }) => {
  const x = fig.x ?? 430;
  const y = fig.y ?? 1440;
  const s = (fig.scale ?? 1) * (KIND_SCALE[fig.kind ?? "elder"] ?? 1);
  if (fig.kind === "elder")
    return <Elder x={x} y={y} s={s} look={fig.look ?? 0} glow={fig.glow ?? 0} flip={fig.flip} />;
  const kind = fig.kind ?? "man";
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

const Scene: React.FC<{
  scene: PlanScene;
  d: number;
  pack: PackName;
  index?: number;
  captions?: Caption[];
}> = ({ scene, d, pack, index = 0, captions }) => {
  const cam = scene.camera ?? {};
  const from = cam.from ?? DEFAULT_CAM;
  const to = cam.to ?? [from[0], from[1] - 20, from[2] * 0.97];
  const figures = scene.figures ?? (scene.figure && scene.figure !== "none" ? [scene.figure] : []);
  // Un ítem de texto que repite lo que el subtítulo ya dice se lee como un subtítulo duplicado
  // desde que el subtítulo vive en el centro (S15). El pack `explainer` tiene sus propios gráficos
  // y sus propios subtítulos: la regla no lo toca.
  const items = pack === "explainer" ? (scene.items ?? []) : visibleItems(scene, captions);
  // T22: en el pack explicativo el texto del plan y el mockup no comparten franja.
  const exLayout =
    pack === "explainer"
      ? explainerSceneLayout({ items, hasSubject: figures.length > 0 })
      : null;
  return (
    <>
      {pack === "explainer" && scene.kicker ? (
        <Kicker index={index} text={scene.kicker} />
      ) : null}
      <Cam
        d={d}
        from={{ x: from[0], y: from[1], z: from[2] }}
        to={{ x: to[0], y: to[1], z: to[2] }}
      >
        <Screen>
          {pack === "explainer" ? (
            <ExplainerBackground mood={(scene.sky as never) ?? "night"} />
          ) : pack === "cartoon" ? (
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
            pack === "explainer" ? (
              <ExplainerProp
                key={i}
                t={p.t}
                x={(p.x as number) ?? 540}
                y={(p.y as number) ?? 1100}
                s={(p.s as number) ?? 1}
                n={(p.n as number) ?? 0}
                k={(p.k as number) ?? 0}
                rot={(p.rot as number) ?? 0}
              />
            ) : pack === "cartoon" ? (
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
            pack === "explainer" ? (
              <ExplainerSubject
                key={i}
                x={f.x ?? 540}
                y={exLayout ? exLayout.subjectY : (f.y ?? 1400)}
                s={f.scale ?? 1}
                kind={(f.kind ?? "phone") as never}
                pose={(f.pose ?? "idle") as never}
                flip={f.flip}
                glow={f.glow ?? 0}
                title={f.title}
                rows={f.rows}
              />
            ) : pack === "cartoon" ? (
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
          {items.map((it, i) => (
            <Item
              key={i}
              item={it}
              pack={pack}
              zoom={Math.max(from[2] ?? 1, to[2] ?? 1)}
              band={exLayout?.band}
            />
          ))}
        </Screen>
      </Cam>
    </>
  );
};

export const PlanVideo: React.FC<{ plan: Plan }> = ({ plan }) => {
  const end = S(plan.duration);
  const music = plan.music;
  // La pista propia vive en public/music/ y se nombra "music/<archivo>"; los SFX y las pistas
  // viejas quedan en public/sfx/. Un nombre sin carpeta se resuelve como siempre.
  const musicSrc = music
    ? staticFile(music.src.includes("/") ? `${music.src}.wav` : `sfx/${music.src}.wav`)
    : null;
  const pack: PackName = (plan.pack as PackName) ?? "religion";
  return (
    <AbsoluteFill style={{ background: "#05040a" }}>
      <Html5Audio src={staticFile(plan.audio)} />
      {music && musicSrc ? (
        <Html5Audio
          src={musicSrc}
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
                <Scene scene={scene} d={d} pack={pack} index={i} captions={plan.captions} />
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
      {pack === "explainer" ? (
        <ExplainerCaptions captions={plan.captions} keywords={plan.keywords} />
      ) : (
        // La posición, el ancho y el máximo de líneas salen de lib/caption-layout.mjs: la misma
        // geometría que usa la regla `caption-collision` de la compuerta (S15).
        <Captions captions={plan.captions} keywords={plan.keywords} />
      )}
    </AbsoluteFill>
  );
};
