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
import { Animal, ArkSide, CountPill, Elder, NameTitle, Sky, Txt } from "./styles/religion/silueta";
import { BigNum, Cite, Counter, GoldQuote } from "./styles/religion/religion";
import { Captions } from "./styles/religion/captions";
import type { Plan, PlanItem, PlanScene, PlanTransition } from "./plan";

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
const Item: React.FC<{ item: PlanItem }> = ({ item }) => {
  const delay = Math.round((item.at ?? 0) * 30);
  switch (item.t) {
    case "name":
      return (
        <NameTitle text={item.text} sub={item.sub} delay={delay} size={item.size ?? 88} y={640} />
      );
    case "counter":
      return (
        <Counter
          x={540}
          y={1600}
          label={item.label ?? "años"}
          value={item.value}
          delay={delay}
          color={item.color}
        />
      );
    case "countpill":
      return (
        <CountPill
          x={540}
          y={430}
          to={item.to}
          from={item.from ?? 0}
          unit={item.unit ?? "años"}
          color={item.color}
          delay={delay}
        />
      );
    case "cite":
      return <Cite x={540} y={1690} text={item.text} delay={delay} />;
    case "bignum":
      return (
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
      return (
        <GoldQuote
          x={540}
          y={520}
          lines={item.lines}
          k={interpolate(delay, [0, 20], [0, 1], clamp)}
        />
      );
    case "text":
      return (
        <Txt
          x={item.x ?? 540}
          y={item.y ?? 1480}
          t={item.text}
          size={item.size ?? 38}
          color={item.color}
        />
      );
    default:
      return null;
  }
};

const Scene: React.FC<{ scene: PlanScene; d: number }> = ({ scene, d }) => {
  const cam = scene.camera ?? {};
  const from = cam.from ?? DEFAULT_CAM;
  const to = cam.to ?? [from[0], from[1] - 20, from[2] * 0.97];
  const ark = typeof scene.ark === "object" ? scene.ark : null;
  return (
    <Cam d={d} from={{ x: from[0], y: from[1], z: from[2] }} to={{ x: to[0], y: to[1], z: to[2] }}>
      <Screen>
        <Sky
          mood={scene.sky}
          sun={scene.sun ?? (scene.sky === "night" ? 0 : 1)}
          rain={scene.rain ?? (scene.sky === "storm" ? 0.7 : 0)}
          rays={scene.rays ?? 0}
          bolts={scene.bolts}
          moon={scene.moon}
          dim={scene.dim ?? 0}
          hills={scene.hills !== false}
          ground={scene.ground !== false}
        />
        {scene.ark ? (
          <ArkSide x={ark?.x ?? 780} y={ark?.y ?? 1420} s={ark?.s ?? 0.5} lit={ark?.lit ?? 1} />
        ) : null}
        {(scene.animals ?? []).map((a, i) => (
          <Animal key={i} x={a.x} y={a.y} s={a.s ?? 0.8} kind={a.kind ?? "big"} />
        ))}
        {scene.figure !== "none" ? (
          <Elder
            x={scene.figureX ?? 430}
            y={scene.figureY ?? 1440}
            s={scene.figureScale ?? 1}
            look={scene.figureLook ?? 0}
            glow={scene.figureGlow ?? 0}
          />
        ) : null}
        {/* Los elementos del kit son grupos SVG: van dentro del <svg>, como en la referencia. */}
        {(scene.items ?? []).map((it, i) => (
          <Item key={i} item={it} />
        ))}
      </Screen>
    </Cam>
  );
};

export const PlanVideo: React.FC<{ plan: Plan }> = ({ plan }) => {
  const end = S(plan.duration);
  const music = plan.music;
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
                <Scene scene={scene} d={d} />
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
    </AbsoluteFill>
  );
};
