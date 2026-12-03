import * as THREE from 'three';

// Light-rig environment adapted from mega-landing-next/slice/studio.js
// (makeEnvironment). Long hot strips give chrome crisp reflection bands; a warm
// bronze kicker and a cold slit split the palette into warm metal / cold room.
export function makeEnvironment(renderer, size) {
  const rig = new THREE.Scene();
  rig.background = new THREE.Color(.018, .022, .03);
  const resources = new Set();
  function panel(w, h, position, rgb, aim = [0, 0, 0]) {
    const geometry = new THREE.PlaneGeometry(w, h);
    const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(...rgb), side: THREE.DoubleSide });
    resources.add(geometry).add(material);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.lookAt(...aim);
    rig.add(mesh);
  }
  // Overhead softbox and hot strips (cool white)
  panel(19, 3.8, [-1, 9, 2], [.30, .40, .55]);
  panel(18, .27, [-1.3, 7.5, 1.15], [10.1, 12.2, 15.0]);
  panel(15, .18, [.8, 7, 3.39], [6.6, 8.2, 11.0]);
  // Warm bronze kicker and its hot core, upper left in front of the iris (the key)
  panel(9, 3.2, [-7, 5, 7], [1.6, .92, .42]);
  panel(8, .30, [-6.5, 4.4, 7.4], [16, 8.6, 3.6]);
  // Rear warm leak (through the bore)
  panel(13, 2.7, [2, 4, -8.5], [.92, .54, .26]);
  panel(12, .30, [1.5, 3.85, -7.9], [12, 6.8, 3.0]);
  // Cold window slit, left, and warm practical, right
  panel(.50, 7.8, [-10, 2.5, 3.1], [4.0, 6.8, 11.5]);
  panel(2.6, 8, [-11, 2, 2.3], [.9, 1.2, 1.7]);
  panel(3.1, 8, [10.5, 1.7, .8], [1.5, .98, .67]);
  panel(.22, 7.2, [9.8, 1.5, -.1], [7.5, 4, 2.05]);
  // Low fill and a thin floor bounce
  panel(10, 2, [0, -6, 5], [.30, .32, .36]);
  panel(12, .14, [0, -2.5, 7.6], [2.4, 3.0, 4.0]);
  panel(6, .9, [0, -.42, 8.7], [.76, .53, .34]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  try {
    return pmrem.fromScene(rig, 0, .1, 60, { size, position: new THREE.Vector3(0, 0, 0) });
  } finally {
    pmrem.dispose();
    for (const item of resources) item.dispose();
  }
}

// Dark graphite room behind the iris: panelled wall, a warm pool low left,
// a cold slit high right, film-friendly near-black. Lit only by its shader.
export function makeBackdrop() {
  const material = new THREE.ShaderMaterial({
    uniforms: { warm: { value: 1 }, exitMix: { value: 0 }, time: { value: 0 } },
    depthWrite: false,
    vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec2 p; uniform float warm, exitMix, time;
      float h(vec2 c){ return fract(52.9829189 * fract(dot(c, vec2(.06711056,.00583715)))); }
      void main(){
        vec2 q = p;
        float pool = exp(-dot((q - vec2(-6.5,-4.2)) * vec2(.10,.19), (q - vec2(-6.5,-4.2)) * vec2(.10,.19)));
        float halo = exp(-dot(q * vec2(.085,.11), q * vec2(.085,.11)));
        float slit = exp(-pow((q.x - 9.0 - .25*q.y) * 1.6, 2.)) * smoothstep(-6., 6., q.y);
        float seams = smoothstep(.0, .05, abs(fract(q.x * .25) - .5));
        float rails = 1. - .35 * exp(-pow((q.y + 3.2) * 4., 2.));
        float grit = (h(floor(q * 41.)) - .5) * .12;
        vec3 c = vec3(.0040, .0050, .0072) * (1. + grit);
        c += vec3(.050, .026, .010) * pool * warm;
        c += vec3(.016, .013, .010) * halo;
        c += vec3(.006, .012, .024) * slit;
        c *= (.82 + .18 * seams) * rails;
        gl_FragColor = vec4(mix(c, vec3(.001), exitMix), 1.);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(60, 34), material);
  mesh.position.z = -7;
  mesh.renderOrder = -5;
  return mesh;
}

export function makeLights(scene) {
  const key = new THREE.DirectionalLight(new THREE.Color(1, .80, .58), 2.6);
  key.position.set(-4.6, 4.2, 5.5);
  const rim = new THREE.DirectionalLight(new THREE.Color(.62, .78, 1), 1.4);
  rim.position.set(4.5, 2.6, -3.5);
  const fill = new THREE.DirectionalLight(new THREE.Color(.35, .55, 1), .45);
  fill.position.set(5, -3, 4);
  const pointer = new THREE.PointLight(new THREE.Color(1, .93, .82), 0, 9, 1.6);
  pointer.position.set(0, 0, 2.4);
  const leak = new THREE.PointLight(new THREE.Color(1, .55, .22), 3.5, 5, 1.8);
  leak.position.set(0, 0, -.6);
  scene.add(key, rim, fill, pointer, leak);
  return { key, rim, fill, pointer, leak };
}
