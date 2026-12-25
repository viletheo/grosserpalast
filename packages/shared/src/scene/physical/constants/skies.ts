export const SKY_VERTEX = `
precision highp float;
attribute vec3 position;
uniform mat4 world;
uniform mat4 viewProjection;
varying vec3 vPlace;
void main(void) {
  vec4 place = world * vec4(position, 1.0);
  vPlace = place.xyz;
  gl_Position = viewProjection * place;
}
`;

export const SKY_NOISE = `
precision highp float;
varying vec3 vPlace;
uniform vec3 cameraPosition;
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y);
}
float layers(vec2 p) {
  return noise(p) * 0.5 + noise(p * 2.03) * 0.25 + noise(p * 4.1) * 0.125 + noise(p * 8.2) * 0.0625;
}
`;

export const DAY_FRAGMENT = `
${SKY_NOISE}
void main(void) {
  vec3 way = normalize(vPlace - cameraPosition);
  float rise = way.y;
  vec3 color = mix(vec3(0.8, 0.89, 0.92), vec3(0.27, 0.55, 0.86), pow(clamp(rise, 0.0, 1.0), 0.6));
  float cover = layers(way.xz / (max(rise, 0.02) + 0.22) * 1.3 + 3.0);
  color = mix(color, vec3(1.0), smoothstep(0.46, 0.72, cover) * smoothstep(0.02, 0.25, rise) * 0.9);
  float sun = max(0.0, dot(way, normalize(vec3(0.45, 0.62, 0.64))));
  color += vec3(1.0, 0.86, 0.6) * (pow(sun, 900.0) * 1.2 + pow(sun, 14.0) * 0.18);
  color = mix(color, vec3(0.34, 0.47, 0.23), smoothstep(-0.01, -0.1, rise));
  gl_FragColor = vec4(color, 1.0);
}
`;

export const NIGHT_FRAGMENT = `
${SKY_NOISE}
void main(void) {
  vec3 way = normalize(vPlace - cameraPosition);
  float rise = way.y;
  vec3 color = mix(vec3(0.24, 0.17, 0.27), vec3(0.025, 0.035, 0.1), pow(clamp(rise * 1.3, 0.0, 1.0), 0.5));
  vec2 field = way.xz / (abs(rise) + 0.35) * 46.0;
  float star = hash(floor(field));
  float spot = length(fract(field) - 0.5);
  color += vec3(0.9, 0.95, 1.0) * step(0.965, star) * smoothstep(0.22, 0.0, spot) * smoothstep(0.08, 0.4, rise);
  float moon = dot(way, normalize(vec3(-0.5, 0.5, 0.7)));
  color = mix(color, vec3(0.96, 0.95, 0.88) * (0.85 + 0.2 * noise(way.xy * 40.0)), smoothstep(0.9982, 0.9986, moon));
  color += vec3(0.35, 0.4, 0.55) * pow(max(0.0, moon), 60.0) * 0.35;
  color = mix(color, color * 0.75 + vec3(0.1, 0.08, 0.13), smoothstep(0.5, 0.75, layers(way.xz / (max(rise, 0.02) + 0.3) * 1.5)) * smoothstep(0.0, 0.3, rise));
  gl_FragColor = vec4(color, 1.0);
}
`;
