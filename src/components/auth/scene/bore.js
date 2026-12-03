import * as THREE from 'three';

// The iris bore: chrome blades, bronze ring with patina, chrome lip, brass
// graduated bezel, copper inlay, brushed-steel flange, graphite housing,
// silver pivot rivets and steel cap screws. Blade geometry and the brushed
// strip shader are adapted from mega-landing-next/slice/iris.js; the timeline
// coupling (finaleFrame) is removed: callers pass plain numbers to frame().

export const BLADE_COUNT = 12;
const PIN = 1.30;

export function bladeGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(.10, -.34);
  shape.quadraticCurveTo(-.34, -.54, -.89, -.40);
  shape.quadraticCurveTo(-1.20, -.31, -1.34, -.08);
  shape.quadraticCurveTo(-.94, .34, -.40, .44);
  shape.quadraticCurveTo(.01, .35, .10, -.34);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: .022, bevelSize: .025, bevelThickness: .018, bevelSegments: 4, curveSegments: 14,
  });
  const { position, normal } = geometry.attributes;
  const rolled = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) + .58, y = position.getY(i);
    position.setZ(i, position.getZ(i) - .10 * x * x - .16 * y * y);
    rolled.set(normal.getX(i) + .20 * x * normal.getZ(i), normal.getY(i) + .32 * y * normal.getZ(i), normal.getZ(i)).normalize();
    normal.setXYZ(i, rolled.x, rolled.y, rolled.z);
  }
  return geometry;
}

// Turned profile (radius, z) pairs -> a lathe facing the camera.
function turned(points, segments = 128) {
  const geometry = new THREE.LatheGeometry(points.map(([r, z]) => new THREE.Vector2(r, z)), segments);
  geometry.rotateX(Math.PI / 2);
  return geometry;
}

function brushedNormal(size = 256, axial = true) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const t = axial ? y : x;
    const h = Math.sin(t * 17.13) * Math.sin(t * 3.71) + .35 * Math.sin(t * 41.7 + x * .02);
    data.set([128, 128 + h * 26, 252, 255], (y * size + x) * 4);
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

// Brass bezel face: engraved graduations and numerals baked to a canvas so the
// lettering is real engraving (dark fill, light lower lip) not a decal.
function bezelTexture() {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  ctx.translate(size / 2, size / 2);
  const R = size / 2;
  for (let i = 0; i < 120; i++) {
    const a = i / 120 * Math.PI * 2;
    const long = i % 10 === 0, mid = i % 5 === 0;
    const r0 = R * (long ? .895 : mid ? .915 : .93), r1 = R * .975;
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = '#101010';
    ctx.fillRect(r0, -(long ? 1.8 : 1.1), r1 - r0, long ? 3.6 : 2.2);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  return tex;
}

export function createBore(scene, metals, { detail = 1 } = {}) {
  const root = new THREE.Group();
  scene.add(root);
  const iris = new THREE.Group();
  root.add(iris);
  const owned = [];
  const own = x => (owned.push(x), x);

  const sweep = { value: 0 }, portalDetail = { value: detail }, pointerUv = { value: new THREE.Vector2(9, 9) };
  const hook = (material, extra = '', key = 'bore') => {
    material.onBeforeCompile = shader => {
      shader.uniforms.portalSweep = sweep;
      shader.uniforms.portalDetail = portalDetail;
      shader.uniforms.pointerUv = pointerUv;
      shader.vertexShader = 'varying vec3 vPortal; varying vec3 vWorldP;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nvPortal = position;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvWorldP = (modelMatrix * vec4(transformed,1.)).xyz;');
      shader.fragmentShader = 'varying vec3 vPortal; varying vec3 vWorldP; uniform float portalSweep, portalDetail; uniform vec2 pointerUv;\n'
        + 'float bHash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }\n'
        + 'float bNoise(vec2 p){ vec2 i = floor(p), f = smoothstep(0.,1.,fract(p)); return mix(mix(bHash(i), bHash(i+vec2(1,0)), f.x), mix(bHash(i+vec2(0,1)), bHash(i+1.), f.x), f.y); }\n'
        + shader.fragmentShader.replace('#include <opaque_fragment>', `
          float band = exp(-pow((vWorldP.x + vWorldP.y * .36 + 2.0 - portalSweep * 4.0) * 7., 2.));
          float hair = .85 + .15 * sin(vPortal.y * 1800.);
          float cursor = exp(-dot(vWorldP.xy - pointerUv, vWorldP.xy - pointerUv) * 2.2);
          ${extra}
          outgoingLight += portalDetail * band * hair * vec3(.50,.58,.70) * .55;
          outgoingLight += cursor * vec3(.32,.28,.22) * portalDetail * .35;
          #include <opaque_fragment>
        `);
    };
    material.customProgramCacheKey = () => 'auth-bore-' + key;
    return material;
  };

  // Chrome blades with fine axial brushing (landing iris recipe).
  const brushed = own(brushedNormal());
  brushed.repeat.set(3, 3);
  const chrome = hook(metals.get('chrome', { roughness: .22, anisotropy: .84, anisotropyRotation: .15, normalMap: brushed,
    normalScale: new THREE.Vector2(.14, .22), side: THREE.DoubleSide }), `
    float recess = 1. - smoothstep(-.12, .08, vPortal.z);
    float overlap = exp(-pow((vPortal.x + .92) * 19., 2.)) * .10;
    outgoingLight *= 1. - portalDetail * (recess * .16 + overlap);`, 'chrome');

  // Bronze ring with verdigris patina seated in the low, cooler side.
  const bronze = hook(metals.get('bronze', { color: 0x9a6232, roughness: .46 }), `
    float pat = bNoise(vWorldP.xy * 9.) * .6 + bNoise(vWorldP.xy * 31.) * .4;
    float seat = smoothstep(.48, .82, pat) * (.55 + .45 * smoothstep(.6, -1.6, vWorldP.y));
    outgoingLight = mix(outgoingLight, outgoingLight * vec3(.42,.78,.70) + vec3(.006,.016,.013), seat * .62 * portalDetail);`, 'bronze');

  const steel = metals.get('steel', { anisotropy: .9, anisotropyRotation: 0 });
  const brass = metals.get('brass', { roughness: .30 });
  const copper = metals.get('copper', { roughness: .32 });
  const silver = metals.get('silver');
  const graphite = metals.get('graphite', { color: 0x14171c, roughness: .58, clearcoat: .3 });

  // Graphite housing face with a chamfered inner edge (the instrument body).
  const housing = own(turned([[1.88, .16], [1.94, .22], [2.95, .22], [3.04, .14], [3.08, -.2]]));
  root.add(new THREE.Mesh(housing, graphite));
  // Brushed-steel flange stepping down into the bore.
  const flange = own(turned([[1.62, .30], [1.66, .36], [1.80, .38], [1.86, .30], [1.88, .16]]));
  root.add(new THREE.Mesh(flange, steel));
  // Brass graduated bezel ring on the housing face, engraved.
  const bezelMap = own(bezelTexture());
  const bezelGeo = own(new THREE.RingGeometry(1.99, 2.22, 200, 1));
  { // planar UVs so the canvas engraving lines up radially
    const pos = bezelGeo.attributes.position, uv = bezelGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, .5 + pos.getX(i) / 4.44, .5 + pos.getY(i) / 4.44);
  }
  const bezelMat = metals.get('brass', { color: 0x8a6a3c, roughness: .36, bumpMap: bezelMap, bumpScale: -1.6, aoMap: null });
  bezelMat.onBeforeCompile = shader => {
    shader.uniforms.engraving = { value: bezelMap };
    shader.fragmentShader = 'uniform sampler2D engraving;\n' + shader.fragmentShader.replace('#include <metalnessmap_fragment>', `
      #include <metalnessmap_fragment>
      float cut = 1. - texture2D(engraving, vBumpMapUv).r * 1.0;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.035,.028,.02), smoothstep(.3,.7,cut));
      roughnessFactor = mix(roughnessFactor, .75, smoothstep(.3,.7,cut));`);
  };
  bezelMat.customProgramCacheKey = () => 'auth-bezel';
  const bezel = new THREE.Mesh(bezelGeo, bezelMat);
  bezel.position.z = .232;
  root.add(bezel);
  // Raised brass lips either side of the bezel and a copper inlay ring.
  const bezelLip = own(turned([[1.93, .22], [1.955, .265], [1.985, .26], [2.0, .232]]));
  const bezelOuter = own(turned([[2.21, .232], [2.235, .27], [2.27, .27], [2.30, .22]]));
  root.add(new THREE.Mesh(bezelLip, brass), new THREE.Mesh(bezelOuter, brass));
  const inlay = own(new THREE.TorusGeometry(2.40, .014, 10, 200));
  const inlayMesh = new THREE.Mesh(inlay, copper);
  inlayMesh.position.z = .225;
  root.add(inlayMesh);

  // Steel cap screws with hex sockets on the housing.
  const screwGeo = own(new THREE.CylinderGeometry(.075, .082, .05, 28));
  screwGeo.rotateX(Math.PI / 2);
  const socketGeo = own(new THREE.CylinderGeometry(.032, .032, .052, 6));
  socketGeo.rotateX(Math.PI / 2);
  const screws = new THREE.InstancedMesh(screwGeo, steel, 8);
  const sockets = new THREE.InstancedMesh(socketGeo, graphite, 8);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < 8; i++) {
    const a = (i + .5) / 8 * Math.PI * 2;
    const p = new THREE.Vector3(Math.cos(a) * 2.66, Math.sin(a) * 2.66, .245);
    q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), i * 1.7);
    screws.setMatrixAt(i, m.compose(p, q, s));
    sockets.setMatrixAt(i, m.compose(p.clone().setZ(.255), q, s));
  }
  root.add(screws, sockets);

  // Bronze ring and chrome lip (landing proportions).
  const ringGeo = own(new THREE.TorusGeometry(1.57, .12, 24, 160));
  const lipGeo = own(new THREE.TorusGeometry(1.43, .042, 16, 160));
  const ring = new THREE.Mesh(ringGeo, bronze);
  const lip = new THREE.Mesh(lipGeo, chrome);
  ring.position.z = .27;
  lip.position.z = .31;
  iris.add(ring, lip);

  // Blades on pivot pins, silver rivets at each pivot.
  const blade = own(bladeGeometry());
  const rivetGeo = own(new THREE.SphereGeometry(.05, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2));
  rivetGeo.rotateX(Math.PI / 2);
  const pivots = [];
  for (let i = 0; i < BLADE_COUNT; i++) {
    const pin = new THREE.Group();
    pin.rotation.z = i * Math.PI * 2 / BLADE_COUNT;
    const pivot = new THREE.Mesh(blade, chrome);
    pivot.position.set(PIN, 0, .025 + i * .018);
    const rivet = new THREE.Mesh(rivetGeo, silver);
    rivet.position.set(PIN + .02, -.01, .07 + i * .018);
    rivet.scale.z = .6;
    pin.add(pivot, rivet);
    iris.add(pin);
    pivots.push(pivot);
  }

  // Warm light leak through the aperture (behind the blades).
  const glowMaterial = new THREE.ShaderMaterial({
    uniforms: { strength: { value: 0 }, sweep, time: { value: 0 } },
    vertexShader: 'varying vec2 q; void main(){q=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 q; uniform float strength, sweep, time;
      void main(){float r=length(q); float halo=pow(max(0.,1.-r),2.2);
        float streak=exp(-abs(q.y-.04*sin(sweep*3.))*110.)*exp(-abs(q.x)*2.6);
        float flicker=.94+.06*sin(time*1.7)*sin(time*2.9+1.);
        gl_FragColor=vec4(vec3(1.,.56,.21)*(halo*.5+streak*.8)*flicker,strength*(halo+streak)*.42);}`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const glow = new THREE.Mesh(own(new THREE.PlaneGeometry(3.0, 3.0)), glowMaterial);
  glow.position.z = -.07;
  iris.add(glow);

  // Rear chamber: low-key warm haze and static bokeh seen through the bore.
  const chamberMaterial = new THREE.ShaderMaterial({
    uniforms: { arrival: { value: 1 }, portalDetail, sweep, open: { value: 0 } },
    vertexShader: 'varying vec2 q; void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 q; uniform float arrival, portalDetail, sweep, open;
      void main(){
        float r=length(q*vec2(1.,1.2));
        vec3 c=mix(vec3(.010,.006,.003),vec3(.0012,.0012,.0018),smoothstep(.02,.28,r));
        float haze=exp(-pow(q.y+.02,2.)*1600.)*exp(-q.x*q.x*60.);
        float halo=exp(-dot(q*7.,q*7.));
        float bokeh=0.;
        for(int i=0;i<9;i++){
          float k=float(i);vec2 at=vec2(sin(k*9.3)*.16,cos(k*4.7)*.11);
          bokeh+=exp(-dot(q-at,q-at)*(5200.+k*900.))*(.3+.7*sin(k+1.)*sin(k+1.));
        }
        c+=portalDetail*(vec3(.11,.05,.018)*haze+vec3(.06,.028,.01)*halo*(1.+2.*open)+vec3(.09,.06,.03)*bokeh);
        gl_FragColor=vec4(c,arrival);
      }`,
    transparent: true, depthWrite: false,
  });
  const chamber = new THREE.Mesh(own(new THREE.PlaneGeometry(16, 16)), chamberMaterial);
  chamber.position.z = -.4;
  chamber.renderOrder = -1;
  iris.add(chamber);

  const materials = [glowMaterial, chamberMaterial];
  return {
    root, iris, textures: [brushed, bezelMap],
    // open: 0 closed .. 1 landing finale .. 1.35 fully dilated
    frame({ open, sweep: s, leak, time, pointer, detail: d = 1 }) {
      for (const pivot of pivots) pivot.rotation.z = 1.34 * open;
      sweep.value = s;
      portalDetail.value = d;
      glowMaterial.uniforms.strength.value = leak;
      glowMaterial.uniforms.time.value = time;
      chamberMaterial.uniforms.open.value = Math.max(0, open - 1);
      if (pointer) pointerUv.value.set(pointer.x * 2.6, pointer.y * 1.7); else pointerUv.value.set(9, 9);
    },
    dispose() {
      for (const x of owned) x.dispose();
      for (const x of materials) x.dispose();
      screws.dispose(); sockets.dispose();
    },
  };
}
