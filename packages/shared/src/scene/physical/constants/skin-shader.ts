export const SKIN_VERTEX = `
precision highp float;
attribute vec3 position;
attribute vec3 normal;
attribute vec2 uv;
attribute vec4 color;
#ifdef THING
uniform float spotShare;
#else
attribute vec4 light;
attribute vec3 way;
#endif
#include<instancesDeclaration>
#ifdef INSTANCES
attribute vec3 instanceTint;
attribute vec3 instanceLight;
#endif
uniform mat4 viewProjection;
uniform float time;
varying vec3 vPlace;
varying vec3 vNormal;
varying vec2 vUv;
varying vec4 vTint;
#ifndef THING
varying vec3 vLight;
varying vec3 vWay;
#endif
varying float vShare;
varying float vBroad;
invariant gl_Position;
void main(void) {
  #include<instancesVertex>
  vec4 place = finalWorld * vec4(position, 1.0);
  #ifndef THING
  float wind = light.a;
  if (wind > 0.0) {
    float gust = 0.6 + 0.4 * sin(time * 0.37 + place.x * 0.07 + place.z * 0.05);
    place.x += wind * gust * (0.55 * sin(time * 1.3 + place.x * 0.9 + place.z * 0.6) + 0.2 * sin(time * 3.7 + place.z * 2.3));
    place.z += wind * gust * (0.40 * sin(time * 1.1 + place.z * 0.8 + place.x * 0.4) + 0.15 * sin(time * 4.1 + place.x * 2.1));
  }
  #endif
  vPlace = place.xyz;
  vNormal = mat3(finalWorld) * normal;
  vUv = uv;
  vTint = color;
  #ifdef THING
  vShare = spotShare;
  #else
  vLight = light.rgb;
  vShare = max(0.0, -light.a);
  #endif
  vBroad = 0.5 + 0.28 * sin(vPlace.x * 0.9 + sin(vPlace.z * 0.7) * 1.7 + vPlace.y * 0.8) + 0.22 * sin(vPlace.z * 1.7 - vPlace.x * 1.3 + vPlace.y * 1.1);
  #ifndef THING
  vWay = mat3(finalWorld) * way;
  #endif
  #ifdef INSTANCES
  vTint.rgb *= instanceTint;
  vLight *= instanceLight;
  vWay = way;
  #endif
  gl_Position = viewProjection * place;
}
`;

export const SKIN_FRAGMENT = `
precision highp float;
varying vec3 vPlace;
varying vec3 vNormal;
varying vec2 vUv;
varying vec4 vTint;
#ifdef THING
uniform vec3 spotLight[6];
uniform vec3 spotWay[6];
vec3 vLight;
vec3 vWay;
#else
varying vec3 vLight;
varying vec3 vWay;
#endif
varying float vShare;
varying float vBroad;
uniform sampler2D skinA;
uniform sampler2D skinB;
uniform vec2 metres;
uniform float metallic;
uniform vec3 eye;
uniform float time;
uniform vec3 hazeColor;
uniform vec4 airs;
uniform vec3 sunColor;
uniform vec3 sunWay;
uniform mat4 sunView;
uniform sampler2D sunDepth;
uniform sampler2D sunPanes;
uniform vec3 skyColor;
uniform vec4 moods;
uniform vec3 veil;
uniform vec4 auraAt[8];
uniform vec3 auraTint[8];
uniform vec4 paneAt[PANES];
uniform vec4 paneSide[PANES];
uniform float paneCount;

float hash21(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float value(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
}
float grainAt(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}
float leaves(vec2 p) {
  vec2 sway = vec2(sin(time * 0.7 + p.y * 0.8), cos(time * 0.53 + p.x * 0.7)) * 0.07;
  float big = value(p * 0.85 + sway * 0.5 + 3.0);
  float small = value(p * 3.3 + sway * 2.0);
  float fine = value(p * 7.7 - sway * 3.0 + 11.0);
  float mass = big * 0.62 + small * 0.28 + fine * 0.16;
  return smoothstep(0.47, 0.60, mass);
}
vec3 toSun(vec3 place) {
  return (sunView * vec4(place, 1.0)).xyz * 0.5 + 0.5;
}
float openAt(vec3 q, float loose) {
  if (airs.z < 0.5) {
    vec4 pane = texture2D(sunPanes, q.xy);
    if (q.z < pane.r || q.z > pane.g) return 0.0;
  }
  return step(q.z - loose, texture2D(sunDepth, q.xy).r);
}
float paneNear(vec3 q, float soft) {
  float found = 0.0;
  for (int i = 0; i < 5; i++) {
    vec2 at = i == 0 ? vec2(0.0) : vec2(i < 3 ? 1.0 : -1.0, (i == 1 || i == 3) ? 1.0 : -1.0) * soft * 0.72;
    vec4 pane = texture2D(sunPanes, q.xy + at);
    found = max(found, step(pane.r, q.z) * step(q.z, pane.g));
  }
  return found;
}
float throughPanes(vec3 place) {
  float most = 0.0;
  for (int i = 0; i < PANES; i++) {
    if (float(i) >= paneCount) break;
    vec4 at = paneAt[i];
    vec4 pane = paneSide[i];
    float facing = sunWay.x * pane.y - sunWay.z * pane.x;
    float t = ((at.x - place.x) * pane.y - (at.z - place.z) * pane.x) / facing;
    if (!(t > 0.0 && t < at.w)) continue;
    vec3 hit = place + sunWay * t - at.xyz;
    float broad = dot(pane.xy, pane.xy);
    vec2 cells = vec2(floor(pane.w / 16.0), mod(pane.w, 16.0));
    vec2 spot = vec2(dot(hit.xz, pane.xy) / broad * 0.5 + 0.5, hit.y / pane.z);
    if (spot.x < 0.0 || spot.y < 0.0 || spot.x > 1.0 || spot.y > 1.0) continue;
    vec2 metre = cells / vec2(2.0 * sqrt(broad), pane.z);
    vec2 soft = (0.010 + 0.006 * t) * metre;
    vec2 edge = 0.5 - 0.025 * metre;
    vec2 open = 1.0 - smoothstep(edge - soft, edge + soft * 0.5, abs(fract(spot * cells) - 0.5));
    most = max(most, open.x * open.y);
  }
  return most;
}
float sunAt(vec3 place, vec3 normal) {
  #ifndef RICH
  if (airs.w < 0.5) return 0.0;
  #ifdef THING
  if (airs.z < 0.5 && paneCount < 0.5) return 0.0;
  #else
  if (vShare < 0.02) return 0.0;
  #endif
  vec3 side = normalize(vec3(sunWay.z, 0.0, -sunWay.x));
  vec3 rise = cross(sunWay, side);
  vec2 p = vec2(dot(place, side), dot(place, rise));
  float grown = value(p * 1.3 + 3.0) * 0.55 + value(p * 4.1) * 0.30 + value(p * 9.3 + 11.0) * 0.15;
  float level = smoothstep(0.24, 0.76, grown);
  float leafy = mix(1.0, smoothstep(0.30, 0.46, grown), moods.x);
  if (vShare > 1.5) return leafy;
  if (airs.z < 0.5) return throughPanes(place) * leafy;
  float whole = smoothstep(0.90, 0.99, vShare);
  float part = smoothstep(level - 0.10, level + 0.10, vShare);
  return mix(part, leafy, whole);
  #else
  if (airs.w < 0.5) return 0.0;
  vec3 q = toSun(place + normal * 0.03);
  if (q.x < 0.005 || q.y < 0.005 || q.x > 0.995 || q.y > 0.995 || q.z > 1.0) return airs.z;
  float lean = max(dot(normal, sunWay), 0.12);
  float loose = (0.02 + 0.055 * sqrt(1.0 - lean * lean) / lean) / 130.0;
  float reach = airs.z > 0.5 ? 2.0 : clamp((q.z - texture2D(sunPanes, q.xy).r) * 130.0, 0.0, 9.0);
  float soft = (0.016 + 0.007 * reach) / moods.w;
  if (airs.z < 0.5 && paneNear(q, soft) < 0.5) return 0.0;
  float sum = 0.0;
  float turn = 6.28318 * grainAt(gl_FragCoord.xy);
  mat2 spin = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));
  for (int i = 0; i < 8; i++) {
    float f = float(i) + 0.5;
    vec2 at = spin * vec2(cos(f * 2.39996), sin(f * 2.39996)) * sqrt(f / 8.0) * soft;
    sum += openAt(vec3(q.xy + at, q.z), loose);
  }
  float edge = smoothstep(0.42, 0.495, max(abs(q.x - 0.5), abs(q.y - 0.5)));
  float seen = mix(sum / 8.0, airs.z, edge);
  if (seen <= 0.0) return 0.0;
  return seen * mix(1.0, leaves(q.xy * moods.w), moods.x);
  #endif
}
vec3 shafts(vec3 to, float far, vec3 facing) {
  vec3 sum = vec3(0.0);
  vec3 way = (to - eye) / far;
  #ifdef RICH
  if (airs.w > 0.5 && moods.y > 0.0) {
    float whole = min(far, airs.z > 0.5 ? 26.0 : 13.0);
    float each = whole / 12.0;
    vec2 own = mod(floor(gl_FragCoord.xy), 2.0);
    float start = fract(grainAt(floor(gl_FragCoord.xy * 0.5) + 5.0) + own.x * 0.5 + own.y * 0.25);
    float lit = 0.0;
    for (int i = 0; i < 12; i++) {
      float t = (float(i) + start) * each;
      vec3 q = toSun(eye + way * t);
      if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) continue;
      float open = openAt(q, 0.0004);
      if (open > 0.0) lit += open * mix(1.0, leaves(q.xy * moods.w), moods.x) * exp(-t * 0.05);
    }
    lit -= (own.x * 2.0 - 1.0) * 0.5 * dFdx(lit);
    lit -= (own.y * 2.0 - 1.0) * 0.5 * dFdy(lit);
    float phase = 0.45 + 1.6 * pow(max(dot(way, sunWay), 0.0), 4.0);
    sum += sunColor * lit * each * moods.y * phase;
  }
  #endif
  #ifdef RICH
  if (moods.z > 0.0) {
    for (int i = 0; i < 8; i++) {
      if (auraAt[i].w <= 0.0) break;
      vec3 off = auraAt[i].xyz - eye;
      float along = dot(off, way);
      float away = sqrt(max(dot(off, off) - along * along, 0.012));
      float glow = (atan((far - along) / away) + atan(along / away)) / away;
      glow *= smoothstep(-0.12, 0.05, dot(auraAt[i].xyz - to, facing));
      sum += auraTint[i] * auraAt[i].w * glow * moods.z * exp(-away * 0.55);
    }
  }
  #endif
  return sum;
}
vec3 filmic(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}
float shine(float rough, float nh) {
  float a = rough * rough;
  float a2 = a * a;
  float d = nh * nh * (a2 - 1.0) + 1.0;
  return a2 / (3.14159 * d * d + 0.0002);
}

void main(void) {
  vec3 seen = eye - vPlace;
  float far = length(seen);
  vec3 v = seen / far;
  vec3 n = normalize(vNormal);
  #ifdef THING
  vec3 shares = n * n;
  vLight = (n.x > 0.0 ? spotLight[0] : spotLight[1]) * shares.x + (n.y > 0.0 ? spotLight[2] : spotLight[3]) * shares.y + (n.z > 0.0 ? spotLight[4] : spotLight[5]) * shares.z;
  vWay = (n.x > 0.0 ? spotWay[0] : spotWay[1]) * shares.x + (n.y > 0.0 ? spotWay[2] : spotWay[3]) * shares.y + (n.z > 0.0 ? spotWay[4] : spotWay[5]) * shares.z;
  #endif
  vec2 uv = vUv / metres;
  #ifdef WATER
  vec4 one = texture2D(skinB, uv + vec2(0.011, 0.007) * time);
  vec4 two = texture2D(skinB, uv * 1.7 - vec2(0.008, 0.013) * time);
  vec3 bump = normalize(vec3((one.xy + two.xy - 1.0) * 0.9, 1.0));
  n = normalize(vec3(bump.x, 1.6, bump.y));
  float sheen = 0.03 + 0.97 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
  vec3 r = reflect(-v, n);
  vec3 mirrored = mix(vLight * 0.8, mix(hazeColor, skyColor, clamp(r.y * 1.4, 0.0, 1.0)), airs.y);
  float sunny = sunAt(vPlace, vec3(0.0, 1.0, 0.0));
  vec3 deep = vTint.rgb * (vLight * 0.75 + sunColor * sunny * max(sunWay.y, 0.0) * 0.7);
  float glint = shine(0.09, max(dot(normalize(v + sunWay), n), 0.0));
  vec3 glare = vLight * shine(0.16, max(dot(normalize(v + normalize(vWay + vec3(0.0001))), n), 0.0)) * length(vWay) * 0.05;
  vec3 color = mix(deep, mirrored, sheen) + sunColor * sunny * glint * 0.05 + glare;
  float alpha = mix(vTint.a, 1.0, sheen);
  #else
  vec4 a = texture2D(skinA, uv);
  #ifdef CUT
  if (a.a < 0.45) discard;
  #endif
  #ifdef GLOW
  vec3 color = vTint.rgb * vLight * pow(a.rgb, vec3(2.2));
  float alpha = vTint.a;
  #else
  vec4 b = texture2D(skinB, uv);
  #ifndef CUT
  vec3 px = dFdx(vPlace);
  vec3 py = dFdy(vPlace);
  vec2 ux = dFdx(vUv);
  vec2 uy = dFdy(vUv);
  vec3 cy = cross(py, n);
  vec3 cx = cross(n, px);
  vec3 t = cy * ux.x + cx * uy.x;
  vec3 s = cy * ux.y + cx * uy.y;
  float size = inversesqrt(max(max(dot(t, t), dot(s, s)), 1e-12));
  vec2 slope = (b.xy * 2.0 - 1.0);
  float calm = 1.0 / (1.0 + far * 0.035);
  vec3 flat_ = n;
  n = normalize(t * size * slope.x * calm + s * size * slope.y * calm + n * sqrt(max(0.05, 1.0 - dot(slope, slope))));
  #else
  vec3 flat_ = n;
  #endif
  #ifdef BLENDS
  vec2 ground = abs(flat_.y) > 0.6 ? vPlace.xz : vec2(vPlace.x + vPlace.z, vPlace.y);
  float broad = value(ground * 1.4) * 0.6 + value(ground * 3.9 + 7.0) * 0.4;
  #else
  float broad = vBroad;
  #endif
  vec3 albedo = pow(a.rgb, vec3(2.2)) * vTint.rgb * (0.90 + 0.20 * broad);
  float rough = clamp(b.z + 0.12 * (broad - 0.5), 0.06, 1.0);
  float open = b.w;
  float lead = length(vWay);
  vec3 from = lead > 0.001 ? vWay / lead : flat_;
  float before = max(dot(flat_, from), 0.18);
  float after = max(dot(n, from), 0.0);
  float turn = mix(1.0, clamp(after / before, 0.0, 2.2), clamp(lead * 1.15, 0.0, 1.0));
  vec3 soft = vLight * turn * open;
  float facing = dot(n, sunWay);
  float sunny = 0.0;
  if (facing > 0.0 || airs.w > 1.5) sunny = sunAt(vPlace, flat_);
  vec3 direct = sunColor * sunny * max(facing, 0.0);
  #ifdef CUT
  float through = 0.35 + 0.65 * pow(max(dot(-v, sunWay), 0.0), 3.0);
  direct = sunColor * sunny * (0.45 * max(facing, 0.0) + 0.42 * through);
  soft = vLight * (0.75 + 0.35 * a.r);
  #endif
  #ifdef LEAF
  float across = pow(max(dot(-v, sunWay), 0.0), 2.0);
  float shone = sunAt(vPlace, flat_);
  vec3 fresh = mix(sunColor, vec3(dot(sunColor, vec3(0.3, 0.6, 0.1))), 0.5);
  direct = fresh * shone * (0.62 * max(facing * 0.75 + 0.25, 0.0) + vec3(0.26, 0.34, 0.10) * across);
  albedo = mix(albedo, vec3(dot(albedo, vec3(0.3, 0.6, 0.1))), 0.12);
  #endif
  #ifdef VEIL
  direct = sunColor * sunAt(vPlace + sunWay * 0.06, sunWay) * (0.30 + 0.25 * abs(facing));
  #endif
  vec3 f0 = mix(vec3(0.04), albedo, metallic);
  float nv = max(dot(n, v), 0.001);
  vec3 fresnel = f0 + (max(vec3(1.0 - rough), f0) - f0) * pow(1.0 - nv, 5.0);
  vec3 r = reflect(-v, n);
  float level = 0.35 + 0.65 * smoothstep(-0.4, 0.9, r.y);
  vec3 around = vLight * mix(0.55, 1.0, level);
  vec3 h = normalize(v + from);
  float gloss = shine(max(rough, 0.13), max(dot(n, h), 0.0)) * max(after, 0.0);
  vec3 bright = around * fresnel * open * mix(1.0, 0.35, rough) + vLight * f0 * gloss * lead * 0.9 * open;
  vec3 hs = normalize(v + sunWay);
  bright += direct * f0 * shine(max(rough, 0.1), max(dot(n, hs), 0.0)) * 0.8;
  #ifdef RICH
  float reached = min(1.0, dot(vLight, vec3(1.6)));
  for (int i = 0; i < 8; i++) {
    if (auraAt[i].w <= 0.0) break;
    vec3 off = auraAt[i].xyz - vPlace;
    float square = dot(off, off);
    vec3 to = off / sqrt(square);
    vec3 hl = normalize(v + to);
    float near = max(dot(n, to), 0.0) / (0.4 + square * 0.4);
    bright += auraTint[i] * auraAt[i].w * f0 * shine(max(rough, 0.16), max(dot(n, hl), 0.0)) * near * reached * open * 2.2 * smoothstep(0.75, 0.3, rough) * step(0.5, flat_.y);
  }
  #endif
  vec3 color = albedo * (1.0 - metallic) * (soft + direct) + bright;
  float alpha = vTint.a;
  #ifdef STAMP
  alpha *= a.a;
  #endif
  #ifdef BLENDS
  float turned = step(1.5, vTint.a);
  float cover = clamp(vTint.a - 2.0 * turned, 0.0, 1.0);
  alpha = smoothstep(0.32, 0.68, cover + 0.22 * (a.a - 0.5) + 0.75 * (broad - 0.5) * (1.0 - 2.0 * turned));
  alpha *= smoothstep(0.0, 0.12, cover);
  #endif
  #ifdef GLASS
  float edge = 0.04 + 0.96 * pow(1.0 - abs(dot(flat_, v)), 5.0);
  color = around * (0.35 + edge * 1.4) + vTint.rgb * vLight * 0.12;
  alpha = clamp(0.07 + edge, 0.0, 0.85);
  #endif
  #endif
  #endif
  #ifdef GLARE
  vec2 round_ = 1.0 - smoothstep(0.30, 1.0, abs(vUv));
  gl_FragColor = vec4(vTint.rgb * vTint.a * round_.x * round_.y, 1.0);
  return;
  #endif
  #ifdef BEAM
  float along = vUv.y;
  float thin = value(vec2(vUv.x * 7.0 + 3.0, time * 0.11));
  float broad_ = value(vec2(vUv.x * 2.3 + 17.0, time * 0.06 + 4.0));
  float streak = 0.30 + 0.95 * broad_ * (0.45 + 0.75 * thin);
  float ends = smoothstep(0.0, 0.05, along) * pow(1.0 - along, 1.35);
  float skim = abs(dot(normalize(vNormal), v));
  float soft_ = smoothstep(0.02, 0.62, skim);
  float close = smoothstep(0.25, 1.6, far) * (1.0 - smoothstep(veil.x * 0.35, veil.y * 0.8, far)) * mix(1.0, 0.6 - 0.6 * smoothstep(8.0, 24.0, far), step(0.5, airs.w));
  gl_FragColor = vec4(vTint.rgb * vTint.a * streak * ends * soft_ * close, 1.0);
  return;
  #endif
  #ifdef GLOOM
  gl_FragColor = vec4(hazeColor * EXPOSURE * 0.02, vTint.a);
  return;
  #endif
  float thick = far * airs.x;
  float mist = 1.0 - exp(-thick * sqrt(thick));
  float toward = pow(max(dot(-v, sunWay), 0.0), 6.0);
  vec3 haze = hazeColor + sunColor * toward * 0.16 * step(0.5, airs.w);
  color = mix(color, haze, max(mist, veil.z * smoothstep(veil.x, veil.y, far))) + shafts(vPlace, far, normalize(vNormal));
  color = filmic(color * EXPOSURE);
  gl_FragColor = vec4(pow(color, vec3(1.0 / 2.2)) + (grainAt(gl_FragCoord.xy) - 0.5) / 160.0, alpha);
}
`;

export const DEPTH_VERTEX = `
precision highp float;
attribute vec3 position;
#include<instancesDeclaration>
uniform mat4 sunView;
varying float vDepth;
#ifdef CUT
attribute vec2 uv;
varying vec2 vUv;
#endif
varying vec3 vPlace;
void main(void) {
  #include<instancesVertex>
  vPlace = (finalWorld * vec4(position, 1.0)).xyz;
  gl_Position = sunView * vec4(vPlace, 1.0);
  vDepth = gl_Position.z * 0.5 + 0.5;
  #ifdef CUT
  vUv = uv;
  #endif
}
`;

export const DEPTH_FRAGMENT = `
precision highp float;
varying float vDepth;
varying vec3 vPlace;
uniform sampler2D sunPanes;
#ifdef CUT
varying vec2 vUv;
uniform sampler2D skinA;
uniform vec2 metres;
#endif
float lump(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float sum = 0.0;
  for (int n = 0; n < 8; n++) {
    vec3 c = vec3(float(n & 1), float((n >> 1) & 1), float((n >> 2) & 1));
    vec3 q = fract((i + c) * vec3(0.1031, 0.1130, 0.0973));
    q += dot(q, q.yzx + 33.33);
    vec3 w = mix(1.0 - f, f, c);
    sum += fract((q.x + q.y) * q.z) * w.x * w.y * w.z;
  }
  return sum;
}
void main(void) {
  #ifdef LEAF
  if (lump(vPlace * 1.05) * 0.62 + lump(vPlace * 3.4 + 7.0) * 0.38 > 0.485) discard;
  #endif
  #ifdef CUT
  if (texture2D(skinA, vUv / metres).a < 0.45) discard;
  #endif
  vec4 pane = texture2D(sunPanes, gl_FragCoord.xy / vec2(textureSize(sunPanes, 0)));
  if (vDepth < pane.r + 0.0002 || vDepth > pane.g) discard;
  gl_FragColor = vec4(vDepth, 0.0, 0.0, 1.0);
}
`;

export const SKIN_MAPS = {
  color: `
void main(void) {
  Skin skin = skinAt(vUV);
  gl_FragColor = vec4(clamp(skin.color, 0.0, 1.0), CUT);
}
`,
  surface: `
void main(void) {
  Skin skin = skinAt(vUV);
  float step_ = 1.0 / PIXELS;
  float right = skinAt(vUV + vec2(step_, 0.0)).height;
  float up = skinAt(vUV + vec2(0.0, step_)).height;
  vec2 slope = vec2(skin.height - right, skin.height - up) * RELIEF * PIXELS / METRES;
  vec3 normal = normalize(vec3(slope, 1.0));
  gl_FragColor = vec4(normal.xy * 0.5 + 0.5, clamp(skin.rough, 0.0, 1.0), clamp(skin.open, 0.0, 1.0));
}
`,
} as const;

export const PANE_VERTEX = `
precision highp float;
attribute vec3 position;
attribute vec2 uv;
uniform mat4 sunView;
varying float vDepth;
varying float vReach;
void main(void) {
  gl_Position = sunView * vec4(position, 1.0);
  vDepth = gl_Position.z * 0.5 + 0.5;
  vReach = uv.x;
}
`;

export const PANE_FRAGMENT = `
precision highp float;
varying float vDepth;
varying float vReach;
void main(void) {
  gl_FragColor = vec4(vDepth, vDepth + vReach / 130.0, 0.0, 1.0);
}
`;

export const FIRST_VERTEX = `
precision highp float;
attribute vec3 position;
#include<instancesDeclaration>
uniform mat4 viewProjection;
invariant gl_Position;
void main(void) {
  #include<instancesVertex>
  vec4 place = finalWorld * vec4(position, 1.0);
  gl_Position = viewProjection * place;
}
`;

export const FIRST_FRAGMENT = `
precision mediump float;
void main(void) {
  gl_FragColor = vec4(1.0);
}
`;

export const HALO_VERTEX = `
precision highp float;
attribute vec3 position;
attribute vec2 uv;
attribute vec4 color;
uniform mat4 viewProjection;
uniform vec3 eye;
varying vec2 vUv;
varying vec4 vTint;
void main(void) {
  vec3 to = position - eye;
  float far = length(to);
  vec3 way = to / max(far, 0.001);
  vec3 side = normalize(vec3(way.z, 0.0, -way.x) + 0.00001);
  vec3 up = cross(way, side);
  float size = color.a;
  vec3 place = position - way * min(0.07, far * 0.3) + (side * uv.x + up * uv.y) * size;
  vUv = uv;
  vTint = vec4(color.rgb, smoothstep(0.5, 2.0, far));
  gl_Position = viewProjection * vec4(place, 1.0);
}
`;

export const HALO_FRAGMENT = `
precision highp float;
varying vec2 vUv;
varying vec4 vTint;
void main(void) {
  float square = dot(vUv, vUv);
  if (square > 1.0) discard;
  float edge = 1.0 - square;
  float glow = (0.50 * exp(-square * 26.0) + 0.30 * exp(-square * 6.0) + 0.13) * edge * edge;
  gl_FragColor = vec4(vTint.rgb * glow * vTint.a, 1.0);
}
`;
