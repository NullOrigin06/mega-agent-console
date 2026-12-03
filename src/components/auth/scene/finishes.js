import * as THREE from 'three';

const finishes = {
  steel: { color: 0x9cacc2, metalness: .96, roughness: .43, anisotropy: .76, anisotropyRotation: Math.PI / 2 },
  chrome: { color: 0xe5eaf1, metalness: 1, roughness: .135 },
  titanium: { color: 0x9285d5, metalness: .92, roughness: .44, iridescence: .86, iridescenceIOR: 1.52,
    iridescenceThicknessRange: [185, 345] },
  copper: { color: 0xd56c50, metalness: .96, roughness: .46, anisotropy: .58 },
  bronze: { color: 0xbf7d3d, metalness: .91, roughness: .48, clearcoat: .12, clearcoatRoughness: .28 },
  gold: { color: 0xffbe5a, metalness: .94, roughness: .31, anisotropy: .31 },
  brass: { color: 0xae7630, metalness: .93, roughness: .28 },
  silver: { color: 0xf2f2f0, metalness: 1, roughness: .19 },
  graphite: { color: 0x454d58, metalness: .32, roughness: .72, clearcoat: .20, clearcoatRoughness: .38 },
  gasket: { color: 0x29272a, metalness: .04, roughness: .94 },
  weld: { color: 0xb2a39a, metalness: .86, roughness: .47 },
};

const size = 256;
const tau = 2 * Math.PI;
const { lerp, smoothstep, clamp } = THREE.MathUtils;

function hash(x, y) {
  let value = Math.imul(x + 317, 374761393) ^ Math.imul(y + 613, 668265263);
  value = Math.imul(value ^ value >>> 13, 1274126177);
  return ((value ^ value >>> 16) >>> 0) / 4294967295;
}

// Every field wraps at its period, including the samples used to derive the normal.
function noise(u, v, nx, ny) {
  const x = ((u % 1 + 1) % 1) * nx;
  const y = ((v % 1 + 1) % 1) * ny;
  const i = Math.floor(x), j = Math.floor(y), k = (i + 1) % nx, l = (j + 1) % ny;
  const a = smoothstep(x - i, 0, 1), b = smoothstep(y - j, 0, 1);
  return lerp(lerp(hash(i, j), hash(k, j), a), lerp(hash(i, l), hash(k, l), a), b);
}

function surface(kind, u, v) {
  const grit = noise(u, v, 117, 111);
  const cloud = noise(u, v, 7, 9);
  const brushed = noise(u, v, 6, 118);
  const drawn = noise(u, v, 112, 5);
  if (kind === 'steel') return .88 * noise(u, v, 122, 3) + .12 * grit;
  if (kind === 'gold') return .79 * brushed + .11 * grit + .1 * noise(u, v, 3, 39);
  if (kind === 'chrome' || kind === 'brass' || kind === 'silver') return .14 * grit + .30 * smoothstep(brushed, .77, .98);
  if (kind === 'copper') return .74 * drawn + .11 * grit + .15 * cloud;
  if (kind === 'bronze') return .61 * noise(u, v, 24, 25) + .25 * grit + .14 * cloud;
  if (kind === 'weld') return .64 * Math.sin(tau * (u * 24 + .16 * Math.cos(v * tau))) + .36 * grit;
  if (kind === 'gasket') return .38 * Math.sin(u * tau * 47) * Math.sin(v * tau * 47) + .42 * grit;
  return .42 * grit + .35 * noise(u, v, 39, 38) + .23 * cloud;
}

function texture(pixels, width, height, name, color = false) {
  const map = new THREE.DataTexture(pixels, width, height);
  map.name = name;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.anisotropy = 4;
  if (color) map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

function mapsFor(kind) {
  const normal = new Uint8Array(size * size * 4);
  const finish = new Uint8Array(normal.length);
  const color = new Uint8Array(normal.length);
  const scale = { silver: .10, steel: .28, chrome: .12, copper: .35, bronze: .94, titanium: .29,
    gold: .30, brass: .24, graphite: .76, weld: 1.12, gasket: .52 }[kind];
  const repeat = { silver: 3, steel: 3, chrome: 3, copper: 2, bronze: 4, titanium: 3,
    gold: 2, brass: 2, graphite: 5, weld: 1, gasket: 2 }[kind];
  for (let y = 0, i = 0; y < size; y++) {
    for (let x = 0; x < size; x++, i += 4) {
      const u = x / size, v = y / size, step = 1 / size;
      const h = surface(kind, u, v);
      const dx = (surface(kind, u - step, v) - surface(kind, u + step, v)) * scale;
      const dy = (surface(kind, u, v - step) - surface(kind, u, v + step)) * scale;
      const length = Math.hypot(dx, dy, 1);
      normal.set([128 + 127 * dx / length, 128 + 127 * dy / length, 128 + 127 / length, 255], i);
      const stains = noise(u, v, 5, 6) * .72 + noise(u, v, 18, 23) * .28;
      const pit = smoothstep(stains, .44, .78);
      const recess = smoothstep(1 - h, .58, .82) * smoothstep(stains, .46, .80);
      const variation = kind === 'steel' ? .81 + .18 * h : kind === 'bronze' ?
        clamp(.72 + .25 * h + .30 * recess, .22, 1) : clamp(.77 + .29 * h + .20 * pit, .22, 1);
      finish.set([255 * clamp(.77 + .29 * h, .46, 1), 255 * variation, 255 * (.65 + .33 * stains), 255], i);
      const tint = kind === 'steel' ? .92 + .08 * h : .87 + .13 * clamp(h, 0, 1);
      let r = tint, g = tint, b = tint;
      if (kind === 'bronze') {
        r *= 1 - recess * .38; g *= 1 - recess * .52; b *= 1 - recess * .65;
      }
      if (kind === 'copper') {
        r *= 1 - .52 * pit; g *= 1 - .44 * pit; b *= 1 - .29 * pit;
      }
      if (kind === 'weld') {
        const heat = .5 + .5 * Math.sin(tau * (v * 2 + .31 * stains));
        r *= lerp(.48, 1, heat); g *= lerp(.63, .84, heat); b *= lerp(1, .39, heat);
      }
      color.set([r * 255, g * 255, b * 255, 255], i);
    }
  }
  const result = {
    normalMap: texture(normal, size, size, kind + ' micro-normal'),
    roughnessMap: texture(finish, size, size, kind + ' AO / roughness / oxide thickness'),
    map: texture(color, size, size, kind + ' surface colour', true),
  };
  result.aoMap = result.roughnessMap;
  for (const map of new Set(Object.values(result))) map.repeat.set(repeat, repeat);
  return result;
}


// Adapted from mega-landing-next/slice/finishes.js (createMetalLibrary).
// Engraving and turned-face variants are omitted: the bore scene does not use
// the exchanger nameplate. Same procedural tiles, same parameter table, so a
// later shared package can export one library to both builds.
export const FINISH_TABLE = finishes;

export function createMetalLibrary() {
  const tiles = new Map();
  const owned = new Set();
  const made = new Set();
  function get(kind, overrides = {}) {
    if (!tiles.has(kind)) {
      const maps = mapsFor(kind);
      tiles.set(kind, maps);
      Object.values(maps).forEach(map => owned.add(map));
    }
    const material = new THREE.MeshPhysicalMaterial({
      ...finishes[kind], ...tiles.get(kind), name: kind, side: THREE.DoubleSide, aoMapIntensity: kind === 'gold' ? .9 : .56, ...overrides,
    });
    made.add(material);
    return material;
  }
  return {
    get, textures: owned,
    dispose() {
      for (const material of made) material.dispose();
      for (const map of owned) map.dispose();
    },
  };
}
