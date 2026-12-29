import { NOISE } from "./finishes.js";

export const DAYLIGHT = {
  away: 200,
  room: 40,
  pixels: 1024,
  shadows: 2048,
  steps: 28,
  lamps: 2,
  sky: 1.9,
  air: 1.5,
} as const;

export const OPENINGS = `
${NOISE}
uniform float time;

float opening(vec3 point, vec3 at, vec3 side, vec3 away, vec2 size, vec2 panes) {
  vec3 hit = point + FORWARD * (dot(at - point, away) / dot(FORWARD, away)) - at;
  vec2 place = vec2(dot(hit, side), hit.y);
  vec2 edge = size * 0.5 - abs(place);
  float open = smoothstep(-0.03, 0.035, min(edge.x, edge.y));
  vec2 bars = size / panes * (0.5 - abs(fract((place / size + 0.5) * panes) - 0.5));
  return open * smoothstep(0.012, 0.055, min(bars.x, bars.y));
}

void main(void) {
  vec2 place = (vUV * 2.0 - 1.0) * HALF;
  vec3 point = CENTER + RIGHT * place.x + UP * place.y;
  float open = 0.0;
  OPENINGS
  vec2 wind = vec2(sin(time * 0.7) + 0.5 * sin(time * 1.9 + 1.0), 0.6 * cos(time * 0.9)) * 0.004;
  float branch = layers(vUV + wind, vec2(4.0));
  float leaf = layers(vUV + wind * 2.2, vec2(17.0));
  float shade = smoothstep(0.40, 0.55, branch * 0.62 + leaf * 0.38);
  float glow = open * mix(1.0, 0.06 + 0.94 * shade, LEAVES);
  gl_FragColor = vec4(vec3(glow), 1.0);
}
`;

export const HAZE_VERTEX = `
precision highp float;
attribute vec3 position;
uniform mat4 world;
uniform mat4 viewProjection;
varying vec3 place;

void main(void) {
  vec4 own = world * vec4(position, 1.0);
  place = own.xyz;
  gl_Position = viewProjection * own;
}
`;

export const HAZE = `
precision highp float;
varying vec3 place;
uniform vec3 cameraPosition;
uniform float time;
uniform sampler2D openings;

float hash(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}

float cloud(vec3 p) {
  vec3 i = floor(p);
  vec3 f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1.0, 0.0, 0.0)), f.x), mix(hash(i + vec3(0.0, 1.0, 0.0)), hash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
    mix(mix(hash(i + vec3(0.0, 0.0, 1.0)), hash(i + vec3(1.0, 0.0, 1.0)), f.x), mix(hash(i + vec3(0.0, 1.0, 1.0)), hash(i + vec3(1.0)), f.x), f.y),
    f.z
  );
}

void main(void) {
  vec3 way = place - cameraPosition;
  float far = length(way);
  way /= far;
  vec3 first = (LOW - cameraPosition) / way;
  vec3 second = (HIGH - cameraPosition) / way;
  vec3 near = min(first, second);
  float start = max(0.0, max(near.x, max(near.y, near.z)));
  float stride = max(0.0, far - start) / float(STEPS);
  float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float sum = 0.0;
  for (int step = 0; step < STEPS; step++) {
    vec3 point = cameraPosition + way * (start + (float(step) + noise) * stride);
    vec3 away = point - CENTER;
    vec2 uv = vec2(dot(away, RIGHT), dot(away, UP)) / HALF * 0.5 + 0.5;
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) continue;
    float gone = max(0.0, dot(away, FORWARD));
    float dust = 0.55 + 0.9 * cloud(point * 1.7 + vec3(time * 0.05, -time * 0.03, time * 0.04));
    sum += texture2DLodEXT(openings, uv, 3.0).r * dust * exp(-gone * 0.13);
  }
  float towards = max(0.0, dot(way, -FORWARD));
  float seen = 0.5 + 1.3 * pow(towards, 5.0);
  float light = 1.0 - exp(-sum * stride * DENSITY * seen);
  gl_FragColor = vec4(TINT * light, 1.0);
}
`;
