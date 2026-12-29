import type { Vector } from "../../space/types/vector.js";
import type { Look } from "./surface.js";

export type PlantName = "tree" | "fir" | "cypress" | "palm" | "bush" | "tuft" | "fern" | "flower";

export type Plant = {
  readonly name: PlantName;
  readonly variant: number;
  readonly fine: boolean;
  readonly leaf: Look;
  readonly bark: Look;
};

export type PlantCrowd = {
  readonly plant: Plant;
  readonly matrices: Float32Array;
  readonly tints: Float32Array;
  readonly lights: Float32Array;
};

export type Clump = {
  readonly crowd: PlantCrowd;
  readonly from: number;
  readonly count: number;
  readonly center: Vector;
  readonly radius: number;
};
