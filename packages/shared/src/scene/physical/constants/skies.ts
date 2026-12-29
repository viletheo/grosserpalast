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

const AIR = `
precision highp float;
varying vec3 vPlace;
uniform vec3 cameraPosition;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(123.45, 54.321))) * 4318.11);
}

float mist(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = smoothstep(vec2(0.0), vec2(1.0), fract(p));
  return mix(mix(hash(cell), hash(cell + vec2(1, 0)), f.x),
             mix(hash(cell + vec2(0, 1)), hash(cell + vec2(1)), f.x), f.y);
}

vec3 air(vec3 rim, vec3 high, vec3 tint, vec3 light, float cover) {
  vec3 v = normalize(vPlace - cameraPosition);
  float elevation = max(v.y, 0.0);
  vec2 p = v.xz * 2.8 / (elevation + 0.14);
  float billow = mist(p) * 0.53 + mist(p * 2.4) * 0.27 + mist(p * 5.0) * 0.13 + mist(p * 11.0) * 0.07;
  float alignment = max(0.0, dot(v, normalize(light)));
  vec3 sky = mix(rim, high, smoothstep(0.0, 0.87, pow(elevation, 0.63)));
  vec3 cloud = mix(rim, vec3(1.0), billow * 0.79);
  sky = mix(sky, cloud, smoothstep(cover, cover + 0.26, billow) * smoothstep(0.0, 0.18, elevation));
  return sky + tint * (0.29 * pow(alignment, 14.0) + 0.28 * pow(alignment, 120.0)
                     + 0.85 * smoothstep(0.99953, 0.99971, alignment));
}
`;

export const SKIES = {
  day: AIR + `
void main(void) {
  gl_FragColor = vec4(air(vec3(0.84, 0.87, 0.81), vec3(0.23, 0.51, 0.8),
                          vec3(1.0, 0.84, 0.58), vec3(0.64, 0.49, -0.59), 0.46), 1.0);
}
`,
  sun: AIR + `
void main(void) {
  gl_FragColor = vec4(air(vec3(0.99, 0.83, 0.64), vec3(0.27, 0.54, 0.78),
                          vec3(1.0, 0.82, 0.41), vec3(-0.57, 0.76, 0.31), 0.59), 1.0);
}
`,
  winter: AIR + `
void main(void) {
  gl_FragColor = vec4(air(vec3(0.91, 0.8, 0.82), vec3(0.27, 0.34, 0.58),
                          vec3(1.0, 0.74, 0.53), vec3(0.89, 0.19, 0.41), 0.39), 1.0);
}
`,
} as const satisfies Readonly<Record<string, string>>;
