/* বান্দরবান এক্সপ্রেস — ধুলা: ইট বা মাটিতে চাকা পড়লে লালচে ধুলার মেঘ ওড়ে। */
import * as THREE from '../../_shared/vendor/three-0.170.0.module.min.js';

const VS = `
attribute float aSize; attribute float aAlpha;
uniform float uScale;
varying float vA; varying float vD;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * uScale / max(0.5, -mv.z);
  vA = aAlpha; vD = -mv.z;
}`;
const FS = `
uniform vec3 uColor; uniform vec3 uFog; uniform float uNear; uniform float uFar;
varying float vA; varying float vD;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float r = dot(p, p);
  if (r > 1.0) discard;
  // নরম কিনারা, মাঝখানে একটু ঘন — আর হালকা দানা যাতে মেঘের মতো লাগে
  float n = fract(sin(dot(floor(gl_PointCoord * 6.0), vec2(12.9898, 78.233))) * 43758.5453);
  float a = (1.0 - r) * (1.0 - r) * vA * (0.85 + 0.15 * n);
  float f = smoothstep(uNear, uFar, vD);
  gl_FragColor = vec4(mix(uColor, uFog, f), a * (1.0 - f * 0.7));
}`;

export class Dust {
  constructor(scene, max) {
    this.max = max; this.k = 0;
    this.p = new Float32Array(max * 3); this.v = new Float32Array(max * 3);
    this.age = new Float32Array(max).fill(1e9); this.life = new Float32Array(max).fill(1);
    this.s0 = new Float32Array(max); this.s1 = new Float32Array(max); this.a0 = new Float32Array(max);
    this.size = new Float32Array(max); this.alpha = new Float32Array(max);
    const g = new THREE.BufferGeometry();
    this.posA = new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage);
    this.sizeA = new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage);
    this.alphaA = new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.posA); g.setAttribute('aSize', this.sizeA); g.setAttribute('aAlpha', this.alphaA);
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false,
      uniforms: { uScale: { value: 500 }, uColor: { value: new THREE.Color(0.66, 0.53, 0.42) }, uFog: { value: new THREE.Color(0.8, 0.85, 0.9) }, uNear: { value: 60 }, uFar: { value: 400 } },
    });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = 2;
    scene.add(this.pts);
    this.live = 0;
  }
  // রঙ: ধুলার রং আকাশের আলো আর কুয়াশার সাথে মেলানো
  tint(dust, fog, light) {
    this.mat.uniforms.uColor.value.setRGB(dust[0] * light, dust[1] * light, dust[2] * light);
    if (fog) { this.mat.uniforms.uFog.value.copy(fog.color); this.mat.uniforms.uNear.value = fog.near; this.mat.uniforms.uFar.value = fog.far; }
  }
  emit(x, y, z, vx, vy, vz, s0, s1, life, a0) {
    const i = this.k; this.k = (this.k + 1) % this.max;
    this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z;
    this.v[i * 3] = vx; this.v[i * 3 + 1] = vy; this.v[i * 3 + 2] = vz;
    this.age[i] = 0; this.life[i] = life; this.s0[i] = s0; this.s1[i] = s1; this.a0[i] = a0;
  }
  update(dt, camera, renderer) {
    const h = renderer.getDrawingBufferSize(this._v || (this._v = new THREE.Vector2())).y;
    this.mat.uniforms.uScale.value = h / (2 * Math.tan((camera.fov * Math.PI) / 360));
    const drag = Math.exp(-dt * 1.6);
    let live = 0;
    for (let i = 0; i < this.max; i++) {
      const t = (this.age[i] += dt) / this.life[i];
      if (t >= 1) { this.alpha[i] = 0; this.size[i] = 0; continue; }
      live++;
      const j = i * 3;
      this.v[j] *= drag; this.v[j + 2] *= drag; this.v[j + 1] = this.v[j + 1] * drag + 0.12 * dt;
      this.p[j] += this.v[j] * dt; this.p[j + 1] += this.v[j + 1] * dt; this.p[j + 2] += this.v[j + 2] * dt;
      this.size[i] = this.s0[i] + (this.s1[i] - this.s0[i]) * Math.sqrt(t);
      this.alpha[i] = this.a0[i] * Math.min(1, t * 8) * (1 - t) * (1 - t);
    }
    this.live = live;
    this.posA.needsUpdate = this.sizeA.needsUpdate = this.alphaA.needsUpdate = true;
  }
}
