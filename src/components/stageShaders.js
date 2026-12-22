// World units are CSS pixels, y down, origin at the canvas centre; the camera sits CAM px in front of z = 0.
const COMMON = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform vec2 uTilt;
uniform vec2 uShake;
uniform float uTime, uCharge, uLightOn;
uniform vec3 uLight;
const float CAM = 1000.;
float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
vec3 tilt(vec3 p) {
  float a = uTilt.x, b = uTilt.y;
  p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
  p.yz = mat2(cos(b), -sin(b), sin(b), cos(b)) * p.yz;
  return p;
}
vec4 project(vec3 p) {
  p = tilt(p);
  p.xy += uShake;
  float zc = CAM - p.z, n = 20., f = 5000.;
  return vec4(p.x * 2. / uRes.x, -p.y * 2. / uRes.y, ((f + n) * zc - 2. * f * n) / (f - n) / CAM, zc / CAM);
}
`;

const FRAG = `#version 300 es
precision mediump float;
in vec3 vColor;
out vec4 frag;
void main() { frag = vec4(vColor, 1.); }`;

export const NAME = {
  frag: FRAG,
  vert: `${COMMON}
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec4 iPos; // xyz + heat
uniform float uSize, uDepth;
uniform vec3 uInk, uHot;
out vec3 vColor;
void main() {
  float id = float(gl_InstanceID), heat = iPos.w;
  // at rest a block is a long bar, which extrudes the letters. A loose one shrinks to a cube first and only then
  // tumbles, so bars never swing through their neighbours.
  float cube = smoothstep(0., .3, heat), loose = smoothstep(.25, 1., heat);
  vec3 size = vec3(vec2(uSize * (1. + heat * .3)), mix(uDepth, uSize * 1.3, cube));
  vec3 local = (aPos - vec3(0., 0., .5 * (1. - cube))) * size;
  vec3 ax = normalize(vec3(hash(id), hash(id + 7.), hash(id + 13.)) - .5 + 1e-4);
  // bounded, so a small change in heat is always a small change in angle
  float an = loose * (hash(id + 3.) * 4. - 2. + 1.6 * sin(uTime * (.8 + hash(id + 5.)) + id));
  float c = cos(an), s = sin(an);
  local = local * c + cross(ax, local) * s + ax * dot(ax, local) * (1. - c);
  vec3 nrm = aNormal * c + cross(ax, aNormal) * s + ax * dot(ax, aNormal) * (1. - c);
  vec3 p = iPos.xyz + local;
  p.z += cube * hash(id + 9.) * uSize; // stops squeezed blocks from sharing a plane and flickering

  float front = step(.5, aNormal.z);
  vec3 toL = uLight - p;
  float near = uLightOn / (1. + dot(toL, toL) / 42000.);
  float lam = max(0., dot(nrm, normalize(toL)));
  float key = mix(front, 0., heat) + mix(1. - front, 1., heat) * (.62 + .38 * max(0., dot(nrm, normalize(vec3(-.35, -.55, .75)))));
  // cream faces, orange sides that fall into shadow towards the wall
  vec3 rest = mix(uHot * (.34 + .6 * (aPos.z + .5)), uInk * .97, front);
  vec3 col = mix(rest, uHot * 1.08, smoothstep(.12, .75, heat)) * key;
  col += mix(uInk, uHot, .25 + .75 * uCharge) * near * lam * (.34 + uCharge * .5);
  vColor = col;
  gl_Position = project(p);
}`,
};

export const WALL = {
  frag: FRAG,
  vert: `${COMMON}
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
uniform float uGap, uCols, uRows, uQuiet;
uniform vec4 uRipple[6]; // x, y, radius, strength
uniform vec3 uInk, uHot, uPin;
out vec3 vColor;
void main() {
  float id = float(gl_InstanceID);
  vec2 g = (vec2(mod(id, uCols), floor(id / uCols)) - vec2(uCols - 1., uRows - 1.) * .5) * uGap;
  float wave = 0.;
  for (int i = 0; i < 6; i++) {
    float band = abs(distance(g, uRipple[i].xy) - uRipple[i].z);
    wave = max(wave, smoothstep(64., 0., band) * uRipple[i].w);
  }
  // keep the area under the copy calm so the text stays readable
  wave *= mix(1., .22, smoothstep(uQuiet - 30., uQuiet + 50., g.y));
  float d = distance(g, uLight.xy);
  float glow = uLightOn * exp(-d * d / (52000. + 90000. * uCharge));
  float lift = max(wave * 1.1, glow * (.55 + uCharge));
  vec3 size = vec3(vec2(2. + 5.5 * lift), 3. + 95. * lift);
  vec3 p = vec3(g, -110.) + (aPos + vec3(0., 0., .5)) * size;
  float shade = mix(.42 + .3 * (aPos.z + .5), 1., step(.5, aNormal.z));
  vec3 lit = mix(uInk * .55, uHot, clamp(wave * 1.6 + uCharge, 0., 1.));
  vColor = mix(uPin, lit, clamp(lift * 1.7, 0., 1.)) * shade;
  gl_Position = project(p);
}`,
};
