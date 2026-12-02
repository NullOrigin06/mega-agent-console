import * as THREE from 'three';

// Dust motes lit by the key and warm light shafts. Adapted from
// mega-landing-next/slice/atmosphere.js: same seeded field and fake-bokeh
// sizing, re-staged in front of the bore instead of the exchanger bay.

function seeded(seed) {
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
}

export function makeDust(count, focus) {
  const rand = seeded(5839);
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions.set([(rand() - .5) * 7.5, (rand() - .5) * 4.6, -1.2 + rand() * 6.2], i * 3);
    seeds[i] = rand();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, opacity: { value: .8 }, ratio: { value: 1 }, focus: { value: focus }, drift: { value: 1 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float time, ratio, focus, drift; attribute float seed; varying float lit; varying float soft;
      void main(){
        vec3 v = position;
        float t = time * drift;
        v.x += sin(t * .11 + seed * 40.) * .22 + t * .012 * (seed - .3);
        v.y += cos(t * .09 + seed * 60.) * .16 - mod(t * .02 * (.4 + seed), 4.6);
        v.y = mod(v.y + 2.3, 4.6) - 2.3;
        vec4 eye = modelViewMatrix * vec4(v, 1.);
        gl_Position = projectionMatrix * eye;
        float defocus = abs(-eye.z - focus);
        gl_PointSize = clamp((1.3 + defocus * 3.2) * (.5 + seed) * ratio, 1., 16. * ratio);
        float beam = exp(-pow((v.x + v.y * .78 + .6) * .55, 2.));
        lit = (.12 + .88 * beam) * (.25 + .75 * seed * seed) / (1. + defocus * defocus * 2.2);
        soft = clamp(defocus * .5, 0., 1.);
      }`,
    fragmentShader: `uniform float opacity; varying float lit; varying float soft;
      void main(){
        vec2 xy = gl_PointCoord - .5; float r = dot(xy, xy);
        float disc = mix(exp(-r * 26.), smoothstep(.25, .19, r) * (.55 + .45 * smoothstep(.12,.24,r)), soft);
        gl_FragColor = vec4(vec3(1., .78, .52) * 1.6, disc * lit * opacity);
      }`,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 3;
  return points;
}

// Two warm shafts from the key (upper left) raking through haze across the bore.
export function makeShafts() {
  const material = new THREE.ShaderMaterial({
    uniforms: { opacity: { value: .5 }, time: { value: 0 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 q; void main(){ q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec2 q; uniform float opacity, time;
      float n(vec2 p){ return sin(p.x*1.3+time*.07)*sin(p.y*.9-time*.05)*.5+.5; }
      float beam(vec2 p, vec2 o, vec2 d, float w){
        vec2 v = p - o; float t = dot(v, d); vec2 c = v - d * t;
        float width = w * (.6 + t * .09);
        return exp(-dot(c,c) / (width*width)) * smoothstep(-.5, 2.5, t) * (1. - smoothstep(6., 12., t));
      }
      void main(){
        vec2 d = normalize(vec2(.78, -.62));
        float a = beam(q, vec2(-6.2, 4.4), d, .55);
        float b = beam(q, vec2(-5.0, 5.2), d, .28) * .7;
        float c = beam(q, vec2(-7.4, 3.2), d, .9) * .45;
        float haze = .65 + .35 * n(q * .8);
        vec3 col = vec3(1., .62, .30) * (a + b) + vec3(.85, .55, .32) * c;
        gl_FragColor = vec4(col * haze * opacity * .11, 1.);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(20, 12), material);
  mesh.position.set(0, 0, 1.1);
  mesh.renderOrder = 2;
  return mesh;
}
