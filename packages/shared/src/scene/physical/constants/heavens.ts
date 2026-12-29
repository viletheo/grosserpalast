import type { Hour } from "../types/air.js";

export const HEAVEN = `
precision highp float;
varying vec3 vPlace;
uniform vec3 cameraPosition;
uniform vec3 sunWay;
uniform float time;
uniform vec3 rimShown;
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float value(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float cloud(vec2 p) {
  float sum = 0.0;
  float share = 0.5;
  for (int i = 0; i < 6; i++) {
    sum += share * value(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1;
    share *= 0.5;
  }
  return sum;
}
`;

export const HEAVENS: Readonly<Record<Exclude<Hour, "none">, string>> = {
  afternoon: `${HEAVEN}
void main(void) {
  vec3 v = normalize(vPlace - cameraPosition);
  float up = max(v.y, 0.0);
  float near = max(dot(v, sunWay), 0.0);
  vec3 high = vec3(0.20, 0.36, 0.60);
  vec3 middle = vec3(0.50, 0.62, 0.72);
  vec3 rim = mix(vec3(0.86, 0.80, 0.68), vec3(1.0, 0.74, 0.44), pow(near, 3.0));
  vec3 sky = mix(rim, middle, smoothstep(0.0, 0.26, up));
  sky = mix(sky, high, smoothstep(0.18, 0.85, up));
  vec2 p = v.xz / (up + 0.16) * 1.35 + vec2(time * 0.0016, 0.0);
  float body = cloud(p);
  float lit = cloud(p + sunWay.xz * 0.16);
  float cover = smoothstep(0.50, 0.70, body) * smoothstep(0.015, 0.22, up);
  float edge = clamp((body - lit) * 3.4 + 0.55, 0.0, 1.0);
  vec3 bright = mix(vec3(0.62, 0.60, 0.64), mix(vec3(1.0, 0.95, 0.86), vec3(1.0, 0.80, 0.56), pow(near, 2.0)), edge);
  sky = mix(sky, bright, cover * 0.8) * 0.86;
  sky += vec3(1.0, 0.70, 0.36) * (0.12 * pow(near, 10.0) + 0.26 * pow(near, 120.0)) * (1.0 - 0.7 * cover);
  sky += vec3(1.0, 0.86, 0.62) * smoothstep(0.99945, 0.99975, near) * (1.0 - cover);
  sky = mix(sky, rimShown, max(0.94 * (1.0 - smoothstep(0.02, 0.24, v.y)), 0.62 * (1.0 - smoothstep(0.08, 0.52, v.y))));
  gl_FragColor = vec4(sky, 1.0);
}
`,
  evening: `${HEAVEN}
void main(void) {
  vec3 v = normalize(vPlace - cameraPosition);
  float up = max(v.y, 0.0);
  float near = max(dot(normalize(vec3(v.x, 0.0, v.z) + 0.0001), normalize(vec3(sunWay.x, 0.0, sunWay.z))), 0.0);
  vec3 high = vec3(0.045, 0.085, 0.200);
  vec3 middle = vec3(0.130, 0.200, 0.370);
  vec3 rim = mix(vec3(0.27, 0.29, 0.42), vec3(0.66, 0.42, 0.40), pow(near, 2.0));
  vec3 sky = mix(rim, middle, smoothstep(0.0, 0.24, up));
  sky = mix(sky, high, smoothstep(0.15, 0.8, up));
  vec2 p = v.xz / (up + 0.18) * 1.2 + vec2(time * 0.0012, 0.0);
  float body = cloud(p);
  float cover = smoothstep(0.50, 0.74, body) * smoothstep(0.01, 0.2, up);
  vec3 veil = mix(vec3(0.10, 0.13, 0.23), vec3(0.56, 0.36, 0.40), pow(near, 2.0) * (1.0 - smoothstep(0.0, 0.5, up)));
  sky = mix(sky, veil, cover * 0.75);
  vec2 s = floor(v.xz / (up + 0.4) * 210.0);
  float star = step(0.9975, hash(s)) * smoothstep(0.25, 0.7, up) * (1.0 - cover);
  sky += star * vec3(0.55, 0.62, 0.75) * (0.5 + 0.5 * hash(s + 3.0));
  sky = mix(sky, rimShown, max(0.94 * (1.0 - smoothstep(0.02, 0.24, v.y)), 0.62 * (1.0 - smoothstep(0.08, 0.52, v.y))));
  gl_FragColor = vec4(sky, 1.0);
}
`,
};
