import React from "react";
import { Composition } from "remotion";
import { PlanVideo } from "./PlanVideo";
import type { Plan } from "./plan";

/** Plan mínimo para que el Studio abra sin props. */
const EMPTY: Plan = {
  title: "Sin plan",
  duration: 3,
  audio: "sfx/pop.wav",
  captions: [],
  keywords: [],
  scenes: [{ from: 0, to: 3, sky: "sunset", figure: "elder" }],
};

const Root: React.FC = () => (
  <Composition
    id="VideoFromPlan"
    component={PlanVideo}
    durationInFrames={90}
    fps={30}
    width={1080}
    height={1920}
    defaultProps={{ plan: EMPTY }}
    calculateMetadata={({ props }) => {
      const plan = (props as { plan?: Plan }).plan ?? EMPTY;
      const fps = 30;
      return {
        durationInFrames: Math.max(1, Math.round(plan.duration * fps)),
        fps,
        width: 1080,
        height: 1920,
      };
    }}
  />
);

export default Root;
