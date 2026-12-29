import { FABRIC, LEATHER, METAL, PAINT, PLASTIC, RUBBER, WOOD } from "./finishes.js";
import type { SkinLook } from "../types/skin.js";

export const SKIN_TOOLS = `
vec2 cellAt(vec2 uv, vec2 cells, float seed, out vec2 id, out float edge, out float near) {
  vec2 p = uv * cells;
  vec2 home = floor(p);
  float first = 9.0;
  float second = 9.0;
  vec2 best = vec2(0.0);
  id = vec2(0.0);
  for (int x = -1; x <= 1; x++) {
    for (int y = -1; y <= 1; y++) {
      vec2 cell = home + vec2(float(x), float(y));
      vec2 own = floor(mod(cell + 0.5, cells));
      vec2 at = cell + 0.5 + 0.72 * (vec2(hash(own + seed), hash(own + seed + 7.3)) - 0.5);
      float far = length(p - at);
      if (far < first) { second = first; first = far; best = p - at; id = own; }
      else if (far < second) second = far;
    }
  }
  edge = second - first;
  near = first;
  return best;
}
float gapAt(vec2 inside, vec2 size, float joint) {
  vec2 away = min(inside, size - inside);
  return min(away.x, away.y) / joint;
}
`;

export const PLASTER = `
Skin skinAt(vec2 uv) {
  float wave = layers(uv, vec2(3.0));
  float trowel = layers(uv + 0.17, vec2(11.0, 7.0));
  float grain = noise(uv, vec2(420.0));
  float stain = layers(uv + 0.43, vec2(4.0, 2.0));
  vec3 color = vec3(0.90 + 0.05 * trowel + 0.03 * grain) * mix(vec3(1.0), vec3(0.965, 0.955, 0.93), stain);
  return Skin(color, 0.55 * wave + 0.35 * trowel + 0.10 * grain, 0.88 + 0.08 * grain, 1.0);
}
`;

export const WALLPAPER = `
float sprig(vec2 q) {
  float far = length(q);
  float angle = atan(q.y, q.x);
  float bloom = 1.0 - smoothstep(0.0, 0.05, far - 0.085 - 0.03 * cos(angle * 6.0));
  float inner = 1.0 - smoothstep(0.0, 0.03, abs(far - 0.055) - 0.004);
  float leafs = 0.0;
  for (int i = 0; i < 4; i++) {
    float side = i < 2 ? 1.0 : -1.0;
    float up = floor(mod(float(i) + 0.5, 2.0)) < 0.5 ? 1.0 : -1.0;
    vec2 p = q - vec2(side * 0.17, up * 0.20);
    float turn = side * up * 0.75;
    p = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * p;
    leafs = max(leafs, 1.0 - smoothstep(0.8, 1.15, length(p / vec2(0.045, 0.13))));
  }
  float curl = 1.0 - smoothstep(0.006, 0.022, abs(q.x - 0.10 * sin(q.y * 6.28)) );
  float curl2 = 1.0 - smoothstep(0.006, 0.022, abs(q.x + 0.10 * sin(q.y * 6.28)) );
  return clamp(max(max(bloom - 0.45 * inner, leafs * 0.8), max(curl, curl2) * 0.55), 0.0, 1.0);
}
Skin skinAt(vec2 uv) {
  float grain = noise(uv, vec2(380.0));
  float faded = layers(uv, vec2(3.0, 2.0));
  vec2 p = uv * vec2(6.0, 4.0);
  p.y += 0.5 * floor(mod(floor(p.x) + 0.5, 2.0));
  float print = sprig(fract(p) - 0.5);
  float stripe = 0.5 + 0.5 * sin(uv.x * 6.28318 * 12.0);
  float seam = 1.0 - smoothstep(0.0, 0.0022, abs(fract(uv.x * 2.0 + 0.5) - 0.5));
  vec3 color = vec3(0.93) - print * vec3(0.075, 0.095, 0.13) * (0.55 + 0.7 * faded) - 0.012 * stripe;
  color *= 0.95 + 0.05 * grain;
  color *= mix(vec3(1.0), vec3(0.97, 0.94, 0.88), faded * 0.7);
  color -= seam * 0.05;
  return Skin(color, 0.5 + 0.3 * print + 0.2 * grain, 0.86 - 0.10 * print, 1.0);
}
`;

export const PANELLING = `
Skin skinAt(vec2 uv) {
  float grain = noise(uv, vec2(30.0, 420.0));
  vec2 p = fract(uv * vec2(3.0, 1.0));
  vec2 away = min(p, 1.0 - p) * vec2(0.4, 0.9);
  float ring = min(away.x, away.y);
  float groove = smoothstep(0.050, 0.064, ring) - smoothstep(0.068, 0.096, ring);
  float raised = smoothstep(0.068, 0.120, ring);
  float dust = layers(uv, vec2(5.0));
  vec3 color = vec3(0.93 + 0.03 * grain) * (1.0 - 0.10 * groove) * (0.96 + 0.05 * dust);
  return Skin(color, 0.8 * raised - 0.9 * groove + 0.05 * grain, 0.52 + 0.1 * dust, 1.0 - 0.35 * groove);
}
`;

export const BOARDS = `
Skin skinAt(vec2 uv) {
  float rows = 10.0;
  float row = floor(uv.x * rows);
  float slide = hash(vec2(row, 3.0));
  float along = uv.y * 2.0 + slide * 2.0;
  float piece = floor(mod(floor(along) + 0.5, 2.0));
  vec2 id = vec2(row, piece);
  vec2 inside = vec2(fract(uv.x * rows) * 0.12, fract(along) * 1.2);
  float gap = clamp(gapAt(inside, vec2(0.12, 1.2), 0.0016), 0.0, 1.0);
  float bevel = clamp(gapAt(inside, vec2(0.12, 1.2), 0.005), 0.0, 1.0);
  vec2 g = vec2(uv.x + hash(id) * 0.37, uv.y + hash(id + 5.0) * 0.61);
  float flow = 5.0 * layers(g, vec2(4.0, 2.0)) + 0.5 * noise(g, vec2(60.0, 6.0));
  float turn = fract(g.x * 27.0 + flow);
  float ring = smoothstep(0.0, 0.7, turn) * (1.0 - smoothstep(0.86, 1.0, turn));
  float fiber = 0.6 * noise(g, vec2(420.0, 14.0)) + 0.4 * noise(g, vec2(760.0, 40.0));
  float tone = hash(id + 9.0);
  float worn = layers(uv, vec2(3.0));
  vec3 color = mix(vec3(0.94, 0.90, 0.86), vec3(0.66, 0.58, 0.52), ring * (0.10 + 0.24 * hash(id + 2.0)));
  color *= 0.86 + 0.18 * fiber;
  color *= 0.80 + 0.30 * tone;
  color *= 0.90 + 0.16 * worn;
  color *= 0.25 + 0.75 * gap;
  float height = 0.75 * bevel + 0.16 * fiber + 0.02 * ring + 0.10 * tone;
  float rough = 0.40 + 0.16 * fiber + 0.18 * worn + 0.3 * (1.0 - gap);
  return Skin(color, height, rough, 0.4 + 0.6 * gap);
}
`;

export const DECKING = `
Skin skinAt(vec2 uv) {
  float rows = 8.0;
  float row = floor(uv.x * rows);
  vec2 inside = vec2(fract(uv.x * rows) * 0.125, 0.5);
  float gap = clamp(min(inside.x, 0.125 - inside.x) / 0.0035, 0.0, 1.0);
  float bevel = clamp(min(inside.x, 0.125 - inside.x) / 0.009, 0.0, 1.0);
  vec2 g = vec2(uv.x + hash(vec2(row, 1.0)) * 0.7, uv.y + hash(vec2(row, 2.0)));
  float fiber = 0.55 * noise(g, vec2(300.0, 9.0)) + 0.45 * noise(g, vec2(620.0, 26.0));
  float split = smoothstep(0.72, 0.9, noise(g, vec2(90.0, 4.0)));
  float weather = layers(uv, vec2(4.0, 3.0));
  vec2 nail = vec2(inside.x - 0.03, fract(uv.y * 2.0) * 0.5 - 0.25);
  float head = 1.0 - smoothstep(0.0032, 0.0045, length(nail));
  vec3 color = mix(vec3(0.86, 0.83, 0.78), vec3(0.62, 0.58, 0.53), fiber * 0.8);
  color *= 0.78 + 0.34 * hash(vec2(row, 6.0));
  color *= 0.84 + 0.26 * weather;
  color *= 1.0 - 0.45 * split;
  color = mix(color, vec3(0.32, 0.29, 0.27), head);
  color *= 0.16 + 0.84 * gap;
  return Skin(color, 0.8 * bevel + 0.24 * fiber - 0.3 * split + 0.06 * head, 0.84 - 0.2 * head, 0.3 + 0.7 * gap);
}
`;

export const SIDING = `
Skin skinAt(vec2 uv) {
  float rows = 8.0;
  float at = fract(uv.y * rows);
  float row = floor(uv.y * rows);
  float lap = smoothstep(0.0, 0.05, at) * (0.35 + 0.65 * (1.0 - at));
  float under = 1.0 - smoothstep(0.90, 1.0, at);
  float joint = 1.0 - smoothstep(0.0, 0.0012, abs(uv.x - hash(vec2(row, 4.0))));
  float grain = noise(uv, vec2(18.0, 480.0));
  float worn = layers(uv, vec2(4.0, 3.0));
  float peel = smoothstep(0.80, 0.86, layers(uv + 0.3, vec2(9.0, 14.0)));
  vec3 color = vec3(0.93 + 0.04 * grain) * (0.93 + 0.08 * worn);
  color = mix(color, vec3(0.72, 0.66, 0.58), peel * 0.5);
  color *= 0.72 + 0.28 * under;
  color *= 1.0 - 0.4 * joint;
  return Skin(color, lap + 0.05 * grain - 0.12 * peel, 0.62 + 0.14 * worn, 0.55 + 0.45 * under);
}
`;

export const BRICK = `
Skin skinAt(vec2 uv) {
  vec2 grid = vec2(6.0, 16.0);
  float row = floor(uv.y * grid.y);
  float shift = 0.5 * floor(mod(row + 0.5, 2.0));
  float x = uv.x * grid.x + shift;
  vec2 id = vec2(floor(mod(floor(x) + 0.5, grid.x)), row);
  vec2 inside = vec2(fract(x) * 0.23, fract(uv.y * grid.y) * 0.075);
  float rag = 0.0022 * (noise(uv, vec2(150.0)) - 0.5);
  float mortar = clamp((min(min(inside.x, 0.23 - inside.x), min(inside.y, 0.075 - inside.y)) - 0.0045 + rag) / 0.0025, 0.0, 1.0);
  float grain = noise(uv, vec2(330.0));
  float pit = smoothstep(0.72, 0.9, noise(uv, vec2(120.0)));
  float tone = hash(id + 2.0);
  float soot = layers(uv, vec2(3.0));
  vec3 clay = mix(vec3(0.86, 0.72, 0.64), vec3(0.62, 0.46, 0.40), tone);
  clay = mix(clay, vec3(0.94, 0.84, 0.74), step(0.86, hash(id + 8.0)) * 0.6);
  clay *= 0.84 + 0.22 * grain;
  clay *= 1.0 - 0.3 * pit;
  vec3 lime = vec3(0.80, 0.77, 0.71) * (0.88 + 0.18 * grain);
  vec3 color = mix(lime, clay, mortar) * (0.86 + 0.2 * soot);
  return Skin(color, 0.85 * mortar + 0.12 * grain - 0.2 * pit * mortar + 0.08 * tone, 0.9, 0.7 + 0.3 * mortar);
}
`;

export const GLAZED = `
Skin skinAt(vec2 uv) {
  vec2 grid = vec2(8.0);
  vec2 id = floor(uv * grid);
  vec2 inside = fract(uv * grid) * 0.15;
  float edge = min(min(inside.x, 0.15 - inside.x), min(inside.y, 0.15 - inside.y));
  float grout = smoothstep(0.0012, 0.0022, edge);
  float pillow = smoothstep(0.001, 0.008, edge);
  float wobble = layers(uv, vec2(14.0));
  float craze = layers(uv + 0.2, vec2(40.0));
  vec3 color = vec3(0.92 + 0.05 * hash(id + 1.0)) * (0.97 + 0.04 * wobble);
  color = mix(vec3(0.60, 0.57, 0.52) * (0.9 + 0.2 * craze), color, grout);
  return Skin(color, 0.85 * pillow + 0.05 * wobble + 0.03 * hash(id + 3.0), mix(0.92, 0.17 + 0.08 * craze, grout), 0.8 + 0.2 * grout);
}
`;

export const PAVED = `
Skin skinAt(vec2 uv) {
  vec2 grid = vec2(4.0);
  vec2 id = floor(uv * grid);
  vec2 inside = fract(uv * grid) * 0.3;
  float edge = min(min(inside.x, 0.3 - inside.x), min(inside.y, 0.3 - inside.y));
  float grout = smoothstep(0.0013, 0.0026, edge);
  float speck = smoothstep(0.62, 0.8, noise(uv, vec2(170.0)));
  float dark = smoothstep(0.7, 0.85, noise(uv + 0.31, vec2(140.0)));
  float worn = layers(uv, vec2(4.0));
  vec3 color = vec3(0.86) + 0.07 * (hash(id + 2.0) - 0.5);
  color += 0.10 * speck - 0.22 * dark;
  color *= 0.90 + 0.14 * worn;
  color = mix(vec3(0.42, 0.40, 0.37), color, grout);
  return Skin(color, 0.8 * smoothstep(0.001, 0.005, edge) + 0.04 * worn, mix(0.92, 0.30 + 0.26 * worn, grout), 0.75 + 0.25 * grout);
}
`;

export const VINYL = `
Skin skinAt(vec2 uv) {
  float cloud = layers(uv, vec2(9.0));
  float speck = noise(uv, vec2(240.0));
  float scuff = smoothstep(0.80, 0.95, noise(uv, vec2(11.0, 90.0))) * noise(uv, vec2(300.0, 24.0));
  float seam = 1.0 - smoothstep(0.0, 0.0011, abs(uv.x - 0.5));
  vec3 color = vec3(0.90 + 0.05 * cloud + 0.04 * speck) * (1.0 - 0.035 * scuff) * (1.0 - 0.18 * seam);
  return Skin(color, 0.5 * cloud - 0.3 * seam, 0.22 + 0.12 * cloud + 0.10 * scuff, 1.0);
}
`;

export const CONCRETE = `
Skin skinAt(vec2 uv) {
  float cloud = layers(uv, vec2(4.0));
  float grain = noise(uv, vec2(420.0));
  vec2 inside = vec2(fract(uv.x * 2.0) * 1.2, uv.y * 2.4);
  float joint = clamp(min(min(inside.x, 1.2 - inside.x), min(inside.y, 2.4 - inside.y)) / 0.004, 0.0, 1.0);
  vec2 hole = abs(inside - vec2(0.6, 1.2)) - vec2(0.3, 0.6);
  float tie = 1.0 - smoothstep(0.010, 0.014, length(hole));
  float bubble = smoothstep(0.86, 0.95, noise(uv, vec2(260.0))) * smoothstep(0.55, 0.8, noise(uv + 0.4, vec2(17.0)));
  float streak = noise(uv, vec2(34.0, 2.0)) * layers(uv + 0.6, vec2(6.0, 3.0));
  vec3 color = vec3(0.80 + 0.14 * cloud) * (0.93 + 0.09 * grain);
  color *= 1.0 - 0.18 * streak;
  color *= 1.0 - 0.35 * bubble - 0.45 * tie;
  color *= 0.60 + 0.40 * joint;
  return Skin(color, 0.6 * joint + 0.2 * cloud + 0.06 * grain - 0.5 * bubble - 0.8 * tie, 0.80 + 0.12 * grain, 0.7 + 0.3 * joint);
}
`;

export const MASONRY = `
Skin skinAt(vec2 uv) {
  float rows = 7.0;
  float bend = 0.10 * (layers(uv, vec2(4.0)) - 0.5);
  float y = uv.y * rows + bend;
  float row = floor(y);
  float many = 3.0 + floor(3.0 * hash(vec2(floor(mod(row + 0.5, rows)), 1.0)));
  float x = uv.x * many + hash(vec2(floor(mod(row + 0.5, rows)), 2.0)) + bend;
  vec2 id = vec2(floor(mod(floor(x) + 0.5, many)), floor(mod(row + 0.5, rows)));
  vec2 size = vec2(2.0 / many, 2.0 / rows);
  vec2 inside = vec2(fract(x), fract(y)) * size;
  float rag = 0.022 * (noise(uv, vec2(34.0)) - 0.5) + 0.010 * (noise(uv, vec2(90.0)) - 0.5);
  float edge = min(min(inside.x, size.x - inside.x), min(inside.y, size.y - inside.y)) + rag;
  float stone = smoothstep(0.006, 0.022, edge);
  float dome = smoothstep(0.0, 0.075, edge);
  float chip = layers(uv + hash(id), vec2(16.0));
  float grain = noise(uv, vec2(260.0));
  float tone = hash(id + 4.0);
  float lichen = smoothstep(0.68, 0.80, layers(uv + 0.7, vec2(7.0)));
  vec3 color = mix(vec3(0.92, 0.87, 0.78), vec3(0.68, 0.63, 0.56), tone) * (0.76 + 0.34 * chip);
  color *= 0.90 + 0.16 * grain;
  color = mix(color, vec3(0.62, 0.64, 0.50), lichen * 0.35);
  color = mix(vec3(0.60, 0.55, 0.47) * (0.8 + 0.3 * grain), color, stone);
  return Skin(color, 0.62 * dome + 0.34 * chip * stone + 0.05 * grain, 0.93, 0.6 + 0.4 * stone);
}
`;

export const COBBLE = `
Skin skinAt(vec2 uv) {
  vec2 id; float edge; float near;
  vec2 warp = uv + 0.006 * vec2(layers(uv, vec2(9.0)) - 0.5, layers(uv + 0.3, vec2(9.0)) - 0.5);
  cellAt(warp, vec2(13.0, 11.0), 3.0, id, edge, near);
  float stone = smoothstep(0.05, 0.20, edge);
  float dome = smoothstep(0.02, 0.55, edge);
  float chip = noise(uv, vec2(60.0));
  float grain = noise(uv, vec2(300.0));
  float tone = hash(id + 1.0);
  float worn = layers(uv, vec2(3.0));
  vec3 color = mix(vec3(0.84, 0.81, 0.75), vec3(0.56, 0.54, 0.51), tone) * (0.80 + 0.26 * chip);
  color *= 0.92 + 0.14 * grain;
  vec3 earth = vec3(0.44, 0.40, 0.33) * (0.7 + 0.5 * grain);
  color = mix(earth, color, stone) * (0.86 + 0.2 * worn);
  return Skin(color, 0.85 * dome + 0.14 * chip * stone, mix(0.97, 0.58 + 0.2 * chip, stone), 0.55 + 0.45 * stone);
}
`;

export const FLAGSTONE = `
Skin skinAt(vec2 uv) {
  vec2 id; float edge; float near;
  vec2 warp = uv + 0.012 * vec2(layers(uv, vec2(7.0)) - 0.5, layers(uv + 0.4, vec2(7.0)) - 0.5);
  cellAt(warp, vec2(5.0), 11.0, id, edge, near);
  float rag = 0.05 * (noise(uv, vec2(50.0)) - 0.5);
  float stone = smoothstep(0.045, 0.085, edge + rag);
  float lip = smoothstep(0.03, 0.16, edge + rag);
  float layer = layers(uv + hash(id), vec2(9.0));
  float grain = noise(uv, vec2(260.0));
  float tone = hash(id + 6.0);
  vec3 color = mix(vec3(0.87, 0.83, 0.75), vec3(0.66, 0.63, 0.57), tone) * (0.80 + 0.26 * layer);
  color *= 0.92 + 0.12 * grain;
  vec3 earth = mix(vec3(0.40, 0.36, 0.28), vec3(0.34, 0.38, 0.22), layers(uv, vec2(5.0))) * (0.75 + 0.5 * grain);
  return Skin(mix(earth, color, stone), 0.7 * lip + 0.22 * layer * stone + 0.05 * grain, mix(0.98, 0.76 + 0.14 * layer, stone), 0.6 + 0.4 * stone);
}
`;

export const ROCK = `
Skin skinAt(vec2 uv) {
  float warp = layers(uv, vec2(3.0));
  float strata = noise(vec2(uv.x + 0.1 * warp, uv.y + 0.08 * warp), vec2(3.0, 24.0));
  float bed = noise(uv + 0.05 * warp, vec2(4.0, 9.0));
  float chip = layers(uv + 0.2, vec2(14.0, 18.0));
  float grain = noise(uv, vec2(240.0));
  float line = abs(noise(uv + 0.07 * warp, vec2(5.0, 6.0)) - 0.5);
  float crack = 1.0 - smoothstep(0.0, 0.028, line);
  vec3 color = mix(vec3(0.88, 0.84, 0.78), vec3(0.58, 0.55, 0.51), 0.55 * strata + 0.45 * bed);
  color *= 0.72 + 0.38 * chip;
  color *= 0.92 + 0.14 * grain;
  color *= 1.0 - 0.45 * crack;
  return Skin(color, 0.42 * chip + 0.30 * strata + 0.2 * bed + 0.05 * grain - 0.5 * crack, 0.92, 1.0 - 0.45 * crack);
}
`;

export const EARTH = `
Skin skinAt(vec2 uv) {
  float lump = layers(uv, vec2(7.0));
  float crumb = layers(uv + 0.3, vec2(34.0));
  float grain = noise(uv, vec2(300.0));
  vec2 id; float edge; float near;
  cellAt(uv, vec2(26.0), 5.0, id, edge, near);
  float pebble = step(0.80, hash(id + 2.0)) * (1.0 - smoothstep(0.16, 0.26, near));
  vec3 color = vec3(0.80, 0.72, 0.62) * (0.66 + 0.30 * lump + 0.20 * crumb);
  color *= 0.90 + 0.18 * grain;
  color = mix(color, vec3(0.80, 0.77, 0.71) * (0.75 + 0.4 * hash(id)), pebble);
  return Skin(color, 0.42 * lump + 0.34 * crumb + 0.08 * grain + 0.35 * pebble, 0.97, 0.75 + 0.25 * crumb);
}
`;

export const SAND = `
Skin skinAt(vec2 uv) {
  float dune = layers(uv, vec2(3.0));
  float turn = uv.y * 16.0 + 2.2 * layers(uv, vec2(4.0, 3.0));
  float ripple = 0.5 + 0.5 * sin(6.28318 * turn);
  float strong = smoothstep(0.35, 0.7, layers(uv + 0.5, vec2(3.0)));
  float grain = noise(uv, vec2(480.0));
  float speck = smoothstep(0.86, 0.95, noise(uv + 0.2, vec2(300.0)));
  vec3 color = vec3(0.95, 0.91, 0.85) * (0.88 + 0.10 * dune + 0.07 * grain);
  color *= 1.0 - 0.3 * speck;
  return Skin(color, 0.45 * dune + 0.22 * ripple * strong + 0.08 * grain, 0.96, 1.0);
}
`;

export const TURF = `
Skin skinAt(vec2 uv) {
  float height = 0.0;
  float tone = 0.0;
  for (int i = 0; i < 4; i++) {
    float f = float(i);
    vec2 cells = vec2(46.0 + 7.0 * f, 34.0 + 5.0 * f);
    vec2 p = uv * cells + f * 0.37;
    vec2 base = floor(p - 0.5);
    for (int k = 0; k < 4; k++) {
      vec2 cell = base + vec2(mod(float(k), 2.0), floor(float(k) * 0.5));
      vec2 id = floor(mod(cell + 0.5, cells));
      vec2 stray = vec2(hash(id + f + 11.0), hash(id.yx + f + 23.0)) - 0.5;
      vec2 q = p - cell - 0.5 - stray * 0.8;
      float a = (hash(id + f) - 0.5) * 2.8;
      vec2 r = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
      float blade = (1.0 - smoothstep(0.03, 0.15, abs(r.x + 0.25 * r.y * r.y))) * (1.0 - smoothstep(0.34, 0.60, abs(r.y)));
      float own = blade * (0.35 + 0.65 * hash(id + f + 3.0));
      if (own > height) { height = own; tone = hash(id + f + 5.0); }
    }
  }
  float patchy = layers(uv, vec2(4.0));
  float dry = smoothstep(0.60, 0.82, layers(uv + 0.4, vec2(6.0)));
  vec3 soil = vec3(0.40, 0.36, 0.26);
  vec3 leaf = mix(vec3(0.66, 0.78, 0.44), vec3(0.88, 0.94, 0.62), tone);
  leaf = mix(leaf, vec3(0.92, 0.86, 0.60), dry * 0.45);
  vec3 color = mix(soil, leaf, smoothstep(0.05, 0.4, height)) * (0.62 + 0.45 * height) * (0.80 + 0.3 * patchy);
  return Skin(color, height, 0.90, 0.45 + 0.55 * height);
}
`;

export const LITTER = `
Skin skinAt(vec2 uv) {
  float moss = smoothstep(0.42, 0.62, layers(uv, vec2(5.0)));
  float fuzz = layers(uv + 0.3, vec2(60.0));
  float height = 0.15 * layers(uv, vec2(9.0));
  vec3 color = vec3(0.42, 0.35, 0.26) * (0.7 + 0.5 * fuzz);
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    vec2 cells = vec2(15.0 + 4.0 * f);
    vec2 p = uv * cells + f * 0.41;
    vec2 id = floor(mod(floor(p) + 0.5, cells));
    vec2 q = fract(p) - 0.5 - 0.3 * (vec2(hash(id + 1.0), hash(id + 2.0)) - 0.5);
    float a = hash(id + f) * 6.28318;
    vec2 r = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
    float leaf = 1.0 - smoothstep(0.92, 1.0, length(r / vec2(0.13, 0.26 - 0.1 * abs(r.y))));
    float vein = 1.0 - smoothstep(0.0, 0.016, abs(r.x));
    if (leaf > 0.5 && hash(id + 6.0) > 0.45) {
      color = mix(vec3(0.62, 0.47, 0.30), vec3(0.50, 0.46, 0.26), hash(id + 7.0)) * (0.7 + 0.4 * hash(id + 8.0)) * (1.0 - 0.2 * vein);
      height = 0.45 + 0.12 * f;
    }
  }
  color = mix(color, vec3(0.52, 0.62, 0.30) * (0.55 + 0.7 * fuzz), moss * 0.85);
  height = mix(height, 0.55 + 0.35 * fuzz, moss * 0.8);
  return Skin(color, height, 0.95, 0.6 + 0.4 * fuzz);
}
`;

export const ASPHALT = `
Skin skinAt(vec2 uv) {
  float stone = noise(uv, vec2(170.0));
  float fine = noise(uv, vec2(420.0));
  float cloud = layers(uv, vec2(3.0));
  float line = abs(noise(uv + 0.05 * layers(uv, vec2(8.0)), vec2(3.0)) - 0.5);
  float crack = (1.0 - smoothstep(0.0, 0.008, line)) * step(0.5, noise(uv + 0.6, vec2(4.0)));
  vec3 color = vec3(0.78, 0.77, 0.75) * (0.62 + 0.34 * stone + 0.10 * fine) * (0.86 + 0.2 * cloud);
  color *= 1.0 - 0.6 * crack;
  return Skin(color, 0.45 * stone + 0.25 * fine - 0.8 * crack, 0.88, 1.0 - 0.5 * crack);
}
`;

export const CARPET = `
Skin skinAt(vec2 uv) {
  float tuft = noise(uv, vec2(210.0));
  float fuzz = noise(uv, vec2(460.0));
  float trodden = layers(uv, vec2(4.0));
  vec3 color = vec3(0.62 + 0.26 * tuft + 0.12 * fuzz) * (0.82 + 0.28 * trodden);
  return Skin(color, 0.6 * tuft + 0.3 * fuzz + 0.2 * trodden, 0.98, 0.7 + 0.3 * tuft);
}
`;

export const BROCADE = `
Skin skinAt(vec2 uv) {
  float tuft = noise(uv, vec2(230.0));
  vec2 p = uv * 2.0;
  p.x += 0.5 * floor(mod(floor(p.y) + 0.5, 2.0));
  vec2 q = abs(fract(p) - 0.5);
  float far = length(q);
  float angle = atan(q.y, q.x);
  float star = 0.30 + 0.06 * cos(angle * 8.0);
  float ring = 1.0 - smoothstep(0.010, 0.020, abs(far - star));
  float heart = 1.0 - smoothstep(0.10, 0.12, far + 0.03 * cos(angle * 8.0));
  float net = 1.0 - smoothstep(0.012, 0.024, abs(q.x + q.y - 0.5));
  float leaf = 1.0 - smoothstep(0.03, 0.045, abs(length(q - vec2(0.36, 0.14)) - 0.07));
  vec3 color = vec3(0.60, 0.42, 0.36);
  color = mix(color, vec3(0.90, 0.72, 0.46), max(ring, net * 0.8));
  color = mix(color, vec3(0.42, 0.44, 0.40), heart * 0.8);
  color = mix(color, vec3(0.86, 0.60, 0.40), leaf * 0.7);
  color *= 0.76 + 0.30 * tuft;
  color *= 0.86 + 0.22 * layers(uv, vec2(3.0));
  return Skin(color, 0.8 * tuft, 0.98, 0.8 + 0.2 * tuft);
}
`;

export const PANELS = `
Skin skinAt(vec2 uv) {
  vec2 inside = fract(uv * 2.0) * 0.6;
  float edge = min(min(inside.x, 0.6 - inside.x), min(inside.y, 0.6 - inside.y));
  float rail = 1.0 - smoothstep(0.0115, 0.0125, edge);
  float gap = smoothstep(0.0125, 0.016, edge);
  float pore = smoothstep(0.70, 0.84, noise(uv, vec2(120.0))) * gap;
  float worm = smoothstep(0.74, 0.82, noise(uv + 0.2, vec2(60.0, 90.0))) * gap;
  float tone = hash(floor(uv * 2.0) + 3.0);
  vec3 color = vec3(0.90 + 0.05 * tone) * (1.0 - 0.28 * pore - 0.2 * worm);
  color = mix(color, vec3(0.95), rail);
  color *= 0.72 + 0.28 * max(gap, rail);
  return Skin(color, 0.6 * gap - 0.45 * pore - 0.3 * worm + 0.9 * rail, 0.92, 1.0 - 0.3 * pore);
}
`;

export const TILED_ROOF = `
Skin skinAt(vec2 uv) {
  vec2 grid = vec2(8.0, 6.0);
  vec2 p = uv * grid;
  vec2 id = floor(p);
  float across = abs(fract(p.x) - 0.5) * 2.0;
  float hump = sqrt(max(0.0, 1.0 - across * across));
  float down = fract(p.y);
  float lap = smoothstep(0.0, 0.05, down);
  float tone = hash(id + 1.0);
  float grain = noise(uv, vec2(260.0));
  float moss = smoothstep(0.62, 0.78, layers(uv, vec2(7.0)));
  vec3 color = mix(vec3(0.92, 0.72, 0.58), vec3(0.62, 0.42, 0.34), tone) * (0.80 + 0.24 * grain);
  color = mix(color, vec3(0.50, 0.50, 0.36), moss * 0.4 * (1.0 - hump));
  color *= 0.45 + 0.55 * lap;
  color *= 0.55 + 0.45 * hump;
  return Skin(color, 0.75 * hump + 0.25 * (1.0 - down), 0.88, 0.5 + 0.5 * hump * lap);
}
`;

export const BARK = `
Skin skinAt(vec2 uv) {
  float warp = 0.10 * layers(uv, vec2(3.0, 5.0));
  float ridge = abs(noise(uv + vec2(warp, 0.0), vec2(9.0, 3.0)) - 0.5) * 2.0;
  float plate = smoothstep(0.08, 0.55, ridge);
  float cross = layers(uv + 0.2, vec2(10.0, 22.0));
  float grain = noise(uv, vec2(160.0, 90.0));
  float moss = smoothstep(0.62, 0.80, layers(uv + 0.6, vec2(4.0)));
  vec3 color = mix(vec3(0.36, 0.30, 0.25), vec3(0.80, 0.72, 0.63), plate) * (0.66 + 0.44 * cross) * (0.88 + 0.2 * grain);
  color = mix(color, vec3(0.56, 0.62, 0.36), moss * 0.35);
  return Skin(color, 0.75 * plate + 0.22 * cross + 0.05 * grain, 0.95, 0.45 + 0.55 * plate);
}
`;

export const LEAVES = `
Skin skinAt(vec2 uv) {
  vec3 color = vec3(0.0);
  float mask = 0.0;
  float height = 0.0;
  for (int i = 0; i < 46; i++) {
    float f = float(i);
    float a = f * 2.39996 + hash(vec2(f, 1.0));
    float r = 0.43 * sqrt((f + 0.5) / 46.0);
    vec2 at = vec2(0.5) + r * vec2(cos(a), sin(a));
    float turn = a + 1.6 * (hash(vec2(f, 2.0)) - 0.5);
    vec2 q = uv - at;
    vec2 p = vec2(q.x * cos(turn) + q.y * sin(turn), -q.x * sin(turn) + q.y * cos(turn));
    float size = 0.052 + 0.026 * hash(vec2(f, 3.0));
    p /= size;
    float wide = 0.46 * (1.0 - p.x * p.x) * (1.0 - 0.35 * p.x);
    float leaf = step(abs(p.x), 1.0) * step(abs(p.y), wide);
    if (leaf > 0.5) {
      float vein = 1.0 - smoothstep(0.0, 0.07, abs(p.y));
      float tone = hash(vec2(f, 4.0));
      color = mix(vec3(0.70, 0.80, 0.50), vec3(0.95, 0.98, 0.70), tone) * (0.74 + 0.3 * abs(p.y) / max(0.05, wide)) * (1.0 + 0.12 * vein);
      height = 0.3 + 0.7 * f / 46.0;
      mask = 1.0;
    }
  }
  return Skin(color, height, 0.55, mask);
}
`;

export const NEEDLES = `
Skin skinAt(vec2 uv) {
  float mask = 0.0;
  float tone = 0.0;
  vec2 p = uv - vec2(0.5, 0.0);
  float stem = step(abs(p.x), 0.010) * step(uv.y, 0.96);
  for (int i = 0; i < 26; i++) {
    float f = float(i);
    float y = 0.03 + f * 0.036;
    float reach = 0.42 * (1.0 - 0.75 * y) * (0.8 + 0.3 * hash(vec2(f, 1.0)));
    for (int s = 0; s < 2; s++) {
      float side = s == 0 ? -1.0 : 1.0;
      vec2 q = vec2(p.x * side, uv.y - y);
      float slope = 0.42;
      float along = q.x;
      float away = abs(q.y - along * slope);
      if (along > 0.0 && along < reach && away < 0.013 * (1.0 - 0.6 * along / reach)) { mask = 1.0; tone = hash(vec2(f, 2.0 + float(s))); }
    }
  }
  vec3 color = mix(vec3(0.62, 0.74, 0.54), vec3(0.86, 0.94, 0.70), tone);
  if (stem > 0.5) { mask = 1.0; color = vec3(0.50, 0.40, 0.30); }
  return Skin(color, tone, 0.7, mask);
}
`;

export const BLADES = `
Skin skinAt(vec2 uv) {
  float mask = 0.0;
  float tone = 0.0;
  for (int i = 0; i < 22; i++) {
    float f = float(i);
    float x = 0.06 + 0.88 * hash(vec2(f, 1.0));
    float tall = 0.55 + 0.43 * hash(vec2(f, 2.0));
    float lean = 0.34 * (hash(vec2(f, 3.0)) - 0.5);
    float t = uv.y / tall;
    float at = x + lean * t * t;
    float wide = 0.017 * (1.0 - t * t);
    if (t < 1.0 && abs(uv.x - at) < wide) { mask = 1.0; tone = hash(vec2(f, 4.0)); }
  }
  vec3 color = mix(vec3(0.62, 0.74, 0.40), vec3(0.95, 0.97, 0.62), tone) * (0.42 + 0.66 * uv.y);
  return Skin(color, tone, 0.62, mask);
}
`;

export const WATER = `
Skin skinAt(vec2 uv) {
  float wave = 0.55 * layers(uv, vec2(5.0)) + 0.30 * layers(uv + 0.3, vec2(11.0)) + 0.15 * layers(uv + 0.7, vec2(23.0));
  return Skin(vec3(0.85), wave, 0.06, 1.0);
}
`;

export const PLAIN = `
Skin skinAt(vec2 uv) {
  return Skin(vec3(1.0), 0.0, 0.5, 1.0);
}
`;

export const VISTA = `
Skin skinAt(vec2 uv) {
  float mass = layers(uv, vec2(3.0, 3.0));
  float limbs = layers(uv + 0.31, vec2(7.0, 5.0));
  vec3 color = mix(vec3(0.44, 0.50, 0.22), vec3(0.96, 0.86, 0.58), smoothstep(0.36, 0.66, mass * 0.65 + limbs * 0.35));
  for (int i = 0; i < 14; i++) {
    vec2 at = vec2(hash(vec2(float(i), 1.0)), hash(vec2(float(i), 2.0)));
    vec2 away = abs(fract(uv - at + 0.5) - 0.5);
    float size = 0.035 + 0.05 * hash(vec2(float(i), 3.0));
    float disc = 1.0 - smoothstep(size * 0.82, size, length(away));
    color = mix(color, mix(vec3(1.0, 0.96, 0.80), vec3(0.78, 0.84, 0.46), hash(vec2(float(i), 4.0))), disc * 0.42);
  }
  return Skin(color, 0.0, 1.0, 1.0);
}
`;

export const FOLIAGE = `
Skin skinAt(vec2 uv) {
  float height = 0.0;
  float tone = 0.5;
  for (int layer = 0; layer < 2; layer++) {
    float cells = layer == 0 ? 8.0 : 13.0;
    vec2 p = uv * cells;
    vec2 home = floor(p);
    for (int x = -1; x <= 1; x++) {
      for (int y = -1; y <= 1; y++) {
        vec2 cell = home + vec2(float(x), float(y));
        vec2 id = floor(mod(cell + 0.5, vec2(cells)));
        float turn = 6.28 * hash(id + 3.0 + float(layer) * 9.0);
        vec2 q = p - cell - 0.5 - 0.4 * (vec2(hash(id + 1.0), hash(id + 2.0)) - 0.5);
        q = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * q;
        float leaf = 1.0 - (abs(q.x) * (1.7 + q.y * 0.9) + q.y * q.y * 1.5) * 1.5;
        float up = clamp(leaf, 0.0, 1.0) * 0.65 + 0.35 * hash(id + 5.0) - 0.10 * smoothstep(0.05, 0.0, abs(q.x));
        if (leaf > 0.0 && up > height) { height = up; tone = hash(id + 7.0); }
      }
    }
  }
  vec3 color = vec3(0.50 + 0.42 * smoothstep(0.1, 0.8, height)) * (0.86 + 0.24 * tone);
  return Skin(color, height, 0.62, 0.35 + 0.65 * smoothstep(0.05, 0.6, height));
}
`;

export const BLADE = `
Skin skinAt(vec2 uv) {
  float vein = noise(uv, vec2(60.0, 3.0));
  float grain = noise(uv, vec2(180.0, 40.0));
  return Skin(vec3(0.84 + 0.12 * vein + 0.04 * grain), 0.6 * vein, 0.52 + 0.14 * vein, 1.0);
}
`;

export const SKINS = {
  plaster: { pixels: 1024, metres: [2.4, 2.4], relief: 0.0035, metallic: 0, mode: "solid", pattern: PLASTER },
  wallpaper: { pixels: 1024, metres: [1.06, 1.06], relief: 0.0004, metallic: 0, mode: "solid", pattern: WALLPAPER },
  panelling: { pixels: 1024, metres: [1.2, 0.9], relief: 0.012, metallic: 0, mode: "solid", pattern: PANELLING },
  boards: { pixels: 1024, metres: [1.2, 2.4], relief: 0.0022, metallic: 0, mode: "solid", pattern: BOARDS },
  decking: { pixels: 1024, metres: [1, 1], relief: 0.006, metallic: 0, mode: "solid", pattern: DECKING },
  siding: { pixels: 1024, metres: [1.2, 1.2], relief: 0.013, metallic: 0, mode: "solid", pattern: SIDING },
  brick: { pixels: 1024, metres: [1.38, 1.2], relief: 0.006, metallic: 0, mode: "solid", pattern: BRICK },
  glazed: { pixels: 1024, metres: [1.2, 1.2], relief: 0.0022, metallic: 0, mode: "solid", pattern: GLAZED },
  paved: { pixels: 1024, metres: [1.2, 1.2], relief: 0.0018, metallic: 0, mode: "solid", pattern: PAVED },
  vinyl: { pixels: 512, metres: [2, 2], relief: 0.0006, metallic: 0, mode: "solid", pattern: VINYL },
  concrete: { pixels: 1024, metres: [2.4, 2.4], relief: 0.005, metallic: 0, mode: "solid", pattern: CONCRETE },
  masonry: { pixels: 1024, metres: [2, 2], relief: 0.05, metallic: 0, mode: "solid", pattern: MASONRY },
  cobble: { pixels: 1024, metres: [1.8, 1.8], relief: 0.028, metallic: 0, mode: "solid", pattern: COBBLE },
  flagstone: { pixels: 1024, metres: [2.4, 2.4], relief: 0.022, metallic: 0, mode: "solid", pattern: FLAGSTONE },
  rock: { pixels: 1024, metres: [3, 3], relief: 0.14, metallic: 0, mode: "solid", pattern: ROCK },
  earth: { pixels: 1024, metres: [2, 2], relief: 0.03, metallic: 0, mode: "solid", pattern: EARTH },
  sand: { pixels: 1024, metres: [2.4, 2.4], relief: 0.03, metallic: 0, mode: "solid", pattern: SAND },
  turf: { pixels: 1024, metres: [1.6, 1.6], relief: 0.02, metallic: 0, mode: "solid", pattern: TURF },
  litter: { pixels: 1024, metres: [1.8, 1.8], relief: 0.03, metallic: 0, mode: "solid", pattern: LITTER },
  asphalt: { pixels: 512, metres: [1.5, 1.5], relief: 0.006, metallic: 0, mode: "solid", pattern: ASPHALT },
  carpet: { pixels: 512, metres: [1, 1], relief: 0.004, metallic: 0, mode: "solid", pattern: CARPET },
  brocade: { pixels: 1024, metres: [1.6, 1.6], relief: 0.003, metallic: 0, mode: "solid", pattern: BROCADE },
  panels: { pixels: 512, metres: [1.2, 1.2], relief: 0.006, metallic: 0, mode: "solid", pattern: PANELS },
  roofing: { pixels: 512, metres: [1.6, 1.5], relief: 0.05, metallic: 0, mode: "solid", pattern: TILED_ROOF },
  bark: { pixels: 512, metres: [1, 1.4], relief: 0.05, metallic: 0, mode: "solid", pattern: BARK },
  timber: { pixels: 1024, metres: [1.2, 0.6], relief: 0.0011, metallic: 0, mode: "solid", pattern: WOOD },
  steel: { pixels: 512, metres: [0.25, 0.25], relief: 0.00012, metallic: 1, mode: "solid", pattern: METAL },
  lacquer: { pixels: 512, metres: [0.6, 0.6], relief: 0.0002, metallic: 0, mode: "solid", pattern: PAINT },
  cloth: { pixels: 512, metres: [0.5, 0.5], relief: 0.0009, metallic: 0, mode: "solid", pattern: FABRIC },
  veil: { pixels: 512, metres: [0.5, 0.5], relief: 0.0009, metallic: 0, mode: "veil", pattern: FABRIC },
  hide: { pixels: 512, metres: [0.5, 0.5], relief: 0.0005, metallic: 0, mode: "solid", pattern: LEATHER },
  resin: { pixels: 256, metres: [0.15, 0.15], relief: 0.00004, metallic: 0, mode: "solid", pattern: PLASTIC },
  tyre: { pixels: 256, metres: [0.12, 0.12], relief: 0.00022, metallic: 0, mode: "solid", pattern: RUBBER },
  leaves: { pixels: 512, metres: [1, 1], relief: 0.01, metallic: 0, mode: "cut", pattern: LEAVES },
  needles: { pixels: 512, metres: [1, 1], relief: 0.01, metallic: 0, mode: "cut", pattern: NEEDLES },
  blades: { pixels: 512, metres: [1, 1], relief: 0.004, metallic: 0, mode: "cut", pattern: BLADES },
  water: { pixels: 512, metres: [4, 4], relief: 0.16, metallic: 0, mode: "water", pattern: WATER },
  glass: { pixels: 64, metres: [1, 1], relief: 0, metallic: 0, mode: "glass", pattern: PLAIN },
  glow: { pixels: 64, metres: [1, 1], relief: 0, metallic: 0, mode: "glow", pattern: PLAIN },
  vista: { pixels: 512, metres: [2.2, 2.2], relief: 0, metallic: 0, mode: "glow", pattern: VISTA },
  foliage: { pixels: 512, metres: [1.3, 1.3], relief: 0.05, metallic: 0, mode: "leaf", pattern: FOLIAGE },
  blade: { pixels: 256, metres: [0.3, 0.6], relief: 0.001, metallic: 0, mode: "leaf", pattern: BLADE },
  glare: { pixels: 16, metres: [1, 1], relief: 0, metallic: 0, mode: "glare", pattern: PLAIN },
  beam: { pixels: 16, metres: [1, 1], relief: 0, metallic: 0, mode: "beam", pattern: PLAIN },
  gloom: { pixels: 16, metres: [1, 1], relief: 0, metallic: 0, mode: "gloom", pattern: PLAIN },
} as const satisfies Readonly<Record<string, SkinLook>>;
