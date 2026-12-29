import type { FinishLook } from "../types/finish.js";

export const NOISE = `
precision highp float;
varying vec2 vUV;

struct Skin { vec3 color; float height; float rough; float open; };

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise(vec2 uv, vec2 cells) {
  vec2 p = uv * cells;
  vec2 i = floor(p);
  vec2 f = p - i;
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec2 a = floor(mod(i + 0.5, cells));
  vec2 b = floor(mod(i + 1.5, cells));
  return mix(
    mix(hash(a), hash(vec2(b.x, a.y)), f.x),
    mix(hash(vec2(a.x, b.y)), hash(b), f.x),
    f.y
  );
}

float layers(vec2 uv, vec2 cells) {
  float sum = 0.0;
  float weight = 0.5;
  for (int count = 0; count < 5; count++) {
    sum += weight * noise(uv, cells);
    cells *= 2.0;
    weight *= 0.5;
  }
  return sum / 0.96875;
}
`;

export const WOOD = `
Skin skinAt(vec2 uv) {
  vec2 size = vec2(1.2, 0.6);
  vec2 grid = vec2(4.0, 5.0);
  float pull = 0.0;
  float knot = 0.0;
  vec2 home = floor(uv * grid);
  for (int x = -1; x <= 1; x++) {
    for (int y = -1; y <= 1; y++) {
      vec2 cell = home + vec2(float(x), float(y));
      vec2 id = floor(mod(cell + 0.5, grid));
      if (hash(id + 11.0) > 0.4) continue;
      vec2 at = cell + 0.5 + 0.5 * (vec2(hash(id + 3.0), hash(id + 5.0)) - 0.5);
      vec2 away = (uv * grid - at) / grid * size * vec2(0.5, 1.0);
      float wide = 0.006 + 0.007 * hash(id + 7.0);
      float far = length(away) / wide;
      pull += 1.7 * exp(-far * 0.62) * sign(away.y + 0.0001);
      knot = max(knot, 1.0 - smoothstep(0.55, 1.05, far + 0.25 * noise(uv, vec2(120.0, 60.0))));
    }
  }
  float flow = 6.5 * layers(uv, vec2(2.0, 3.0)) + 1.6 * noise(uv, vec2(2.0, 17.0)) + 0.25 * noise(uv, vec2(24.0, 60.0));
  float turn = fract(uv.y * 40.0 + flow + pull);
  float strong = 0.25 + 0.75 * noise(uv, vec2(4.0, 21.0));
  float ring = strong * smoothstep(0.0, 0.72, turn) * (1.0 - smoothstep(0.86, 1.0, turn));
  float fiber = 0.6 * noise(uv, vec2(26.0, 460.0)) + 0.4 * noise(uv, vec2(80.0, 900.0));
  float path = abs(fract(uv.y * 13.0 + 0.5 * noise(uv, vec2(4.0, 13.0))) - 0.5);
  float split = smoothstep(0.62, 0.8, noise(uv, vec2(5.0, 13.0)));
  float crack = split * (1.0 - smoothstep(0.004, 0.028, path + 0.012 * noise(uv, vec2(90.0, 60.0))));
  float pores = smoothstep(0.7, 0.95, noise(uv, vec2(70.0, 760.0)));
  float dirt = layers(uv, vec2(5.0, 4.0));
  float saw = 0.5 + 0.5 * sin(6.28318 * (uv.x * 150.0 + 1.5 * noise(uv, vec2(6.0, 5.0))));
  float sawn = saw * smoothstep(0.45, 0.75, noise(uv, vec2(5.0, 3.0)));

  vec3 color = mix(vec3(0.500, 0.372, 0.272), vec3(0.262, 0.172, 0.118), ring * 0.8);
  color *= 0.66 + 0.56 * fiber;
  color *= 0.62 + 0.64 * dirt;
  color = mix(color, color * vec3(1.07, 0.96, 0.89), noise(uv, vec2(3.0, 7.0)));
  color *= 1.0 - 0.34 * pores;
  color = mix(color, vec3(0.118, 0.070, 0.045), knot * 0.86);
  color *= 1.0 - 0.8 * crack;
  color *= 1.0 - 0.07 * sawn;

  float height = 0.38 * fiber + 0.20 * ring + 0.10 * sawn - 0.16 * pores - 0.95 * crack + 0.16 * knot;
  float rough = 0.60 + 0.20 * fiber - 0.14 * ring + 0.12 * dirt + 0.2 * crack;
  return Skin(color, height, clamp(rough, 0.4, 0.95), 1.0 - 0.7 * crack - 0.15 * pores);
}
`;

export const WOOD_END = `
Skin skinAt(vec2 uv) {
  vec2 away = (uv - vec2(0.44, -0.35)) * vec2(1.0, 1.1);
  float angle = atan(away.y, away.x);
  float far = length(away) * 46.0 + 2.4 * layers(uv, vec2(4.0)) + 0.3 * noise(uv, vec2(40.0));
  float turn = fract(far);
  float ring = (0.35 + 0.65 * noise(uv, vec2(7.0))) * smoothstep(0.1, 0.78, turn) * (1.0 - smoothstep(0.88, 1.0, turn));
  float ray = abs(fract(angle * 9.0 + 0.3 * noise(uv, vec2(9.0))) - 0.5);
  float split = smoothstep(0.55, 0.75, noise(uv + 0.37, vec2(6.0)));
  float crack = split * (1.0 - smoothstep(0.01, 0.05, ray));
  float grain = 0.5 * noise(uv, vec2(320.0)) + 0.5 * noise(uv, vec2(150.0));
  float saw = noise(uv, vec2(5.0, 190.0));

  vec3 color = mix(vec3(0.385, 0.278, 0.200), vec3(0.205, 0.135, 0.093), ring * 0.75);
  color *= 0.68 + 0.42 * grain;
  color *= 0.82 + 0.30 * layers(uv, vec2(5.0));
  color *= 0.90 + 0.16 * saw;
  color *= 1.0 - 0.8 * crack;
  float height = 0.40 * grain + 0.10 * ring + 0.35 * saw - 0.9 * crack;
  return Skin(color, height, 0.86, 1.0 - 0.7 * crack);
}
`;

export const METAL = `
Skin skinAt(vec2 uv) {
  float cloud = layers(uv, vec2(6.0));
  float grain = noise(uv, vec2(420.0));
  float brushed = noise(uv, vec2(9.0, 380.0));
  float line = abs(fract(uv.x * 7.0 + 3.0 * noise(uv, vec2(3.0))) - 0.5);
  float scratch = smoothstep(0.7, 0.85, noise(uv, vec2(11.0, 7.0))) * (1.0 - smoothstep(0.0, 0.012, line));
  vec3 color = mix(vec3(0.80, 0.83, 0.86), vec3(0.90, 0.89, 0.86), cloud);
  color *= 0.90 + 0.12 * brushed - 0.12 * scratch;
  float height = 0.10 * grain + 0.14 * brushed - 0.5 * scratch + 0.35 * cloud;
  return Skin(color, height, 0.24 + 0.20 * cloud + 0.10 * grain, 1.0);
}
`;

export const RUBBER = `
Skin skinAt(vec2 uv) {
  float grain = noise(uv, vec2(260.0));
  float dust = layers(uv, vec2(7.0));
  vec3 color = mix(vec3(0.115, 0.115, 0.120), vec3(0.175, 0.170, 0.162), smoothstep(0.35, 0.9, dust));
  color *= 0.86 + 0.24 * grain;
  return Skin(color, 0.5 * grain + 0.3 * dust, 0.70 + 0.18 * dust, 1.0);
}
`;

export const PLASTIC = `
Skin skinAt(vec2 uv) {
  float grain = noise(uv, vec2(300.0));
  float wear = layers(uv, vec2(5.0));
  return Skin(vec3(0.90 + 0.10 * wear), 0.3 * grain, 0.42 + 0.18 * wear, 1.0);
}
`;

export const PAINT = `
Skin skinAt(vec2 uv) {
  float peel = layers(uv, vec2(40.0));
  return Skin(vec3(0.95 + 0.05 * peel), 0.4 * peel, 0.55 + 0.12 * peel, 1.0);
}
`;

export const LEATHER = `
Skin skinAt(vec2 uv) {
  float grain = noise(uv, vec2(150.0)) * 0.6 + noise(uv, vec2(290.0)) * 0.4;
  float fold = abs(noise(uv + 0.02 * grain, vec2(26.0, 19.0)) - 0.5) * 2.0;
  float crease = 0.45 * (1.0 - smoothstep(0.0, 0.16, fold));
  float worn = layers(uv + 0.31, vec2(4.0));
  vec3 color = vec3(0.78 + 0.22 * grain) * (0.76 + 0.40 * worn) * (1.0 - 0.32 * crease);
  return Skin(color, 0.4 * grain - 0.6 * crease, 0.34 + 0.20 * grain + 0.14 * (1.0 - worn), 1.0 - 0.4 * crease);
}
`;

export const FABRIC = `
Skin skinAt(vec2 uv) {
  vec2 thread = uv * 90.0;
  float side = mod(floor(thread.x) + floor(thread.y), 2.0);
  vec2 inside = abs(fract(thread) - 0.5) * 2.0;
  float weave = 1.0 - pow(mix(inside.x, inside.y, side), 2.0);
  float fuzz = noise(uv, vec2(420.0));
  float worn = layers(uv, vec2(6.0));
  vec3 color = vec3(0.60 + 0.28 * weave + 0.12 * fuzz) * (0.72 + 0.46 * worn);
  return Skin(color, 0.6 * weave + 0.3 * fuzz, 0.95, 0.75 + 0.25 * weave);
}
`;

export const FINISHES = {
  wood: { repeats: true, pixels: 2048, metres: [1.2, 0.6], metallic: 0, relief: 0.0011, pattern: WOOD },
  woodEnd: { repeats: false, pixels: 1024, metres: [0.34, 0.34], metallic: 0, relief: 0.0007, pattern: WOOD_END },
  metal: { repeats: true, pixels: 1024, metres: [0.25, 0.25], metallic: 1, relief: 0.00012, pattern: METAL },
  rubber: { repeats: true, pixels: 512, metres: [0.12, 0.12], metallic: 0, relief: 0.00022, pattern: RUBBER },
  plastic: { repeats: true, pixels: 512, metres: [0.15, 0.15], metallic: 0, relief: 0.00004, pattern: PLASTIC },
  leather: { repeats: true, pixels: 1024, metres: [0.5, 0.5], metallic: 0, relief: 0.0005, pattern: LEATHER },
  fabric: { repeats: true, pixels: 1024, metres: [0.5, 0.5], metallic: 0, relief: 0.0009, pattern: FABRIC },
  paint: { repeats: true, pixels: 512, metres: [0.6, 0.6], metallic: 0, relief: 0.0002, pattern: PAINT },
} as const satisfies Readonly<Record<string, FinishLook>>;

export const MAPS = {
  color: `
void main(void) {
  gl_FragColor = vec4(clamp(skinAt(vUV).color, 0.0, 1.0), 1.0);
}
`,
  surface: `
void main(void) {
  Skin skin = skinAt(vUV);
  gl_FragColor = vec4(skin.open, skin.rough, METALLIC, 1.0);
}
`,
  relief: `
void main(void) {
  float here = skinAt(vUV).height;
  float right = skinAt(vUV + vec2(1.0 / PIXELS, 0.0)).height;
  float up = skinAt(vUV + vec2(0.0, 1.0 / PIXELS)).height;
  vec2 slope = vec2(here - right, here - up) * RELIEF * PIXELS / METRES;
  gl_FragColor = vec4(normalize(vec3(slope, 1.0)) * 0.5 + 0.5, 1.0);
}
`,
} as const;

export const STAMP = { wide: 512, tall: 256, color: "#241109" } as const;

export const SHADE = { pixels: 128, soft: 0.5, dark: 0.62 } as const;

export const STUDIO = { pixels: 96, level: 0.95 } as const;
