import { flatDirection } from "../../space/rules/path.js";
import { add, flatLength, opposite, raise } from "../../space/rules/vector.js";
import type { Vector } from "../../space/types/vector.js";
import type { Rail, WallLine, WallShape } from "../types/wall.js";
import { outwards } from "./outline.js";

export const spansIn = ({ first, last }: Pick<WallShape, "first" | "last">): number[] =>
  Array.from({ length: last - first }, (_, index) => first + index);

export const shapeOfRail = ({ stops, first, last }: Rail): WallShape => {
  const outAt = (index: number): Vector => stops[index]?.out ?? [0, 0, 0];
  return {
    count: stops.length,
    first,
    last,
    at: (index, inset, height) =>
      raise(add(stops[index]?.foot ?? [0, 0, 0], outAt(index), inset), height),
    inwards: (index) => {
      const [from, to] = [outAt(index), outAt(index + 1)];
      return flatDirection(from[0] + to[0], from[2] + to[2]);
    },
    along: (index) => stops[index]?.along ?? 0,
  };
};

export const shapeOfLine = ({
  line,
  start,
  first,
  last,
}: Pick<WallLine, "line" | "start" | "first" | "last">): WallShape => {
  const inwards = (index: number): Vector => {
    const [from, to] = [line[index], line[index + 1]];
    return from && to ? opposite(outwards(from, to)) : [0, 0, 0];
  };
  const normals = line.map((_, index): Vector => {
    const before = index === 0 ? inwards(0) : inwards(index - 1);
    const after = index === line.length - 1 ? before : inwards(index);
    const [x, z] = [before[0] + after[0], before[2] + after[2]];
    const reach = 2 / (x * x + z * z || 1);
    return [x * reach, 0, z * reach];
  });
  const places = line.reduce<number[]>((sums, point, index) => {
    const previous = line[index - 1];
    return [...sums, previous ? (sums.at(-1) ?? 0) + flatLength(previous, point) : start];
  }, []);
  return {
    count: line.length,
    first,
    last,
    at: (index, inset, height) =>
      raise(add(line[index] ?? [0, 0, 0], normals[index] ?? [0, 0, 0], inset), height),
    inwards,
    along: (index) => places[index] ?? 0,
  };
};
