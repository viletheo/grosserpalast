import { add } from "@rabbithxle/shared/scene/space/rules/vector";
import type { Vector } from "@rabbithxle/shared/scene/space/types/vector";
import { PLAYER } from "../constants/player.js";
import type { Body, Contact, Intent, Shape, Triangle } from "../types/player.js";
import { cross, crossingAt, dot, minus, nearestOnEdges, nearestOnTriangle } from "./distance.js";

export const isBeyondPlane = (
  low: Vector,
  high: Vector,
  radius: number,
  [a, b, c]: Triangle,
): boolean => {
  const normal = cross(minus(b, a), minus(c, a));
  const reach = radius * Math.sqrt(dot(normal, normal));
  const [first, second] = [dot(normal, minus(low, a)), dot(normal, minus(high, a))];
  return (first > reach && second > reach) || (first < -reach && second < -reach);
};

export const pushFrom = (
  position: Vector,
  triangle: Triangle,
  { radius, height }: Shape,
): { way: Vector; depth: number } | undefined => {
  const [x, y, z] = position;
  const [a, b, c] = triangle;
  if (
    Math.min(a[0], b[0], c[0]) > x + radius ||
    Math.max(a[0], b[0], c[0]) < x - radius ||
    Math.min(a[2], b[2], c[2]) > z + radius ||
    Math.max(a[2], b[2], c[2]) < z - radius ||
    Math.min(a[1], b[1], c[1]) > y + height ||
    Math.max(a[1], b[1], c[1]) < y
  ) {
    return undefined;
  }
  const low: Vector = [x, y + radius, z];
  const tall = height - radius * 2;
  const high: Vector = [x, y + height - radius, z];
  if (isBeyondPlane(low, high, radius, triangle)) return undefined;
  const pierced = crossingAt(low, tall, triangle);
  if (pierced) {
    const isBelow = pierced[1] < y + height / 2;
    return isBelow
      ? { way: [0, 1, 0], depth: pierced[1] - y }
      : { way: [0, -1, 0], depth: y + height - pierced[1] };
  }
  let nearest: number = radius;
  let way: Vector | undefined;
  const compare = (own: Vector, other: Vector) => {
    const gap = minus(own, other);
    const distance = Math.sqrt(dot(gap, gap));
    if (distance >= nearest || distance < 1e-6) return;
    nearest = distance;
    way = [gap[0] / distance, gap[1] / distance, gap[2] / distance];
  };
  compare(low, nearestOnTriangle(low, triangle));
  compare(high, nearestOnTriangle(high, triangle));
  compare(...nearestOnEdges(low, tall, a, b));
  compare(...nearestOnEdges(low, tall, b, c));
  compare(...nearestOnEdges(low, tall, c, a));
  return way ? { way, depth: radius - nearest } : undefined;
};

export const settle = (
  start: Vector,
  triangles: readonly Triangle[],
  shape: Shape = PLAYER,
): Contact => {
  let [position, floor, roof] = [start, false, false];
  for (let round = 0; round < 8; round += 1) {
    let deepest: { way: Vector; depth: number } | undefined;
    for (const triangle of triangles) {
      const push = pushFrom(position, triangle, shape);
      if (push && push.depth > (deepest?.depth ?? 1e-4)) deepest = push;
    }
    if (!deepest) break;
    const { way, depth } = deepest;
    const isFloor = way[1] > PLAYER.slope;
    position = isFloor ? add(position, [0, depth / way[1], 0]) : add(position, way, depth);
    floor ||= isFloor;
    roof ||= way[1] < -PLAYER.slope;
  }
  return { position, floor, roof };
};

export const drop = (
  start: Vector,
  distance: number,
  triangles: readonly Triangle[],
  shape: Shape = PLAYER,
): Contact | undefined => {
  const pace = PLAYER.radius / 3;
  const count = Math.ceil(distance / pace);
  for (let index = 1; index <= count; index += 1) {
    const fall = Math.min(distance, index * pace);
    const contact = settle(add(start, [0, -fall, 0]), triangles, shape);
    if (contact.floor) return contact;
  }
  return undefined;
};

export const walk = (
  position: Vector,
  move: Vector,
  triangles: readonly Triangle[],
  shape: Shape = PLAYER,
): Contact => {
  const wanted = Math.hypot(move[0], move[2]);
  const gained = ({ position: [x, , z] }: Contact) =>
    wanted < 1e-6
      ? 0
      : ((x - position[0]) * move[0] + (z - position[2]) * move[2]) / wanted;
  const flat = settle(add(position, move), triangles, shape);
  const land = (contact: Contact, distance: number): Contact =>
    drop(contact.position, distance, triangles, shape) ?? { ...contact, floor: false };
  const plain = land(flat, PLAYER.step);
  if (plain.floor && gained(plain) > wanted * 0.8) return plain;
  const raised = settle(add(position, [0, PLAYER.step, 0]), triangles, shape);
  if (raised.position[1] < position[1] + PLAYER.step * 0.5) return plain;
  const stride = add([0, 0, 0], move, Math.max(1, PLAYER.stride / (wanted || 1)));
  const over = land(settle(add(raised.position, stride), triangles, shape), PLAYER.step * 1.5);
  return over.floor && gained(over) > gained(plain) + wanted * 0.1 ? over : plain;
};

export const steer = (
  [x, y, z]: Vector,
  { side, ahead, turn, runs }: Intent,
  grounded: boolean,
  seconds: number,
): Vector => {
  const length = Math.max(1, Math.hypot(side, ahead));
  const speed = (runs ? PLAYER.run : PLAYER.walk) / length;
  const [cosine, sine] = [Math.cos(turn), Math.sin(turn)];
  const goal = [
    (side * cosine + ahead * sine) * speed,
    (ahead * cosine - side * sine) * speed,
  ] as const;
  const share = 1 - Math.exp(-(grounded ? PLAYER.grip : PLAYER.drift) * seconds);
  return [x + (goal[0] - x) * share, y, z + (goal[1] - z) * share];
};

export const advance = (
  { position, velocity, grounded }: Body,
  intent: Intent,
  triangles: readonly Triangle[],
  seconds: number,
): Body => {
  const [vx, vy, vz] = steer(velocity, intent, grounded, seconds);
  const actual = (contact: Contact): readonly [number, number] => {
    const [x, , z] = minus(contact.position, position);
    const speed = Math.hypot(vx, vz);
    const real = Math.min(speed, Math.hypot(x, z) / seconds);
    const share = Math.hypot(x, z) > 1e-6 ? real / Math.hypot(x, z) : 0;
    return [x * share, z * share];
  };
  if (grounded && !intent.jumps) {
    if (Math.hypot(vx, vz) < 0.05 && drop(position, PLAYER.radius / 3, triangles)) {
      return { position, velocity: [0, 0, 0], grounded };
    }
    const contact = walk(position, [vx * seconds, 0, vz * seconds], triangles);
    const [x, z] = actual(contact);
    return { position: contact.position, velocity: [x, 0, z], grounded: contact.floor };
  }
  const rise = grounded ? PLAYER.jump : Math.max(-PLAYER.fastest, vy - PLAYER.gravity * seconds);
  const contact = settle(
    add(position, [vx * seconds, rise * seconds, vz * seconds]),
    triangles,
  );
  const [x, z] = actual(contact);
  const lands = contact.floor && rise <= 0;
  return {
    position: contact.position,
    velocity: [x, lands || (contact.roof && rise > 0) ? 0 : rise, z],
    grounded: lands,
  };
};
