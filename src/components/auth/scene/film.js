import { HalfFloatType, Uniform, Vector3 } from 'three';
import {
  BlendFunction, BloomEffect, DepthOfFieldEffect, Effect, EffectComposer, EffectPass, KernelSize,
  RenderPass, SMAAEffect, SMAAPreset, ToneMappingEffect, ToneMappingMode,
} from 'postprocessing';

// Post chain adapted from mega-landing-next/slice/film.js: bokeh DoF, selective
// HDR bloom, warm grade + ACES, SMAA, print grain/vignette and a touch of
// lateral chromatic separation. Each stage can be shed by the governor.

const gradeShader = `uniform vec3 grade; uniform float exposure, separation, lift;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 colour = inputColor.rgb;
  if (separation > 0.0) {
    vec2 axis = uv - .5; vec2 delta = axis * dot(axis, axis) * separation;
    colour.r = texture2D(inputBuffer, clamp(uv + delta, 0.0, 1.0)).r;
    colour.b = texture2D(inputBuffer, clamp(uv - delta, 0.0, 1.0)).b;
  }
  outputColor = vec4(max(colour * grade * exposure + lift, vec3(0.0)), inputColor.a);
}`;

const filmShader = `uniform float grain, vignette, seed;
float filmHash(vec2 x) { vec3 p = fract(vec3(x.xyx) * .1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec2 edge = (uv - .5) * vec2(1.30, 1.05);
  vec3 colour = inputColor.rgb * (1.0 - vignette * smoothstep(.05,.62,dot(edge,edge)));
  if (grain > 0.0) {
    float noise = filmHash(floor(gl_FragCoord.xy) + seed * 17.0) - .5;
    colour += noise * grain * (.25 + sqrt(dot(max(colour,vec3(0.0)),vec3(.2126,.7152,.0722))));
  }
  outputColor = vec4(max(colour, vec3(0.0)), inputColor.a);
}`;

export function createFilm(renderer, scene, camera, tier) {
  const composer = new EffectComposer(renderer, { frameBufferType: HalfFloatType, multisampling: 0 });
  composer.addPass(new RenderPass(scene, camera));
  const dof = new DepthOfFieldEffect(camera, { focusDistance: 6, focusRange: 1.4, bokehScale: 4, resolutionScale: tier > 2 ? .5 : .4 });
  const depth = new EffectPass(camera, dof);
  composer.addPass(depth);
  const bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, mipmapBlur: true,
    luminanceThreshold: .92, luminanceSmoothing: .25, intensity: .55, radius: .72,
    kernelSize: tier > 1 ? KernelSize.LARGE : KernelSize.MEDIUM, resolutionScale: tier > 1 ? .5 : .33 });
  const glow = new EffectPass(camera, bloom);
  composer.addPass(glow);
  const grade = new Effect('BoreGrade', gradeShader, { uniforms: new Map([
    ['grade', new Uniform(new Vector3(1.06, .99, .91))], ['exposure', new Uniform(1.05)],
    ['separation', new Uniform(0)], ['lift', new Uniform(.0)],
  ]) });
  composer.addPass(new EffectPass(camera, grade, new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC })));
  const smaa = new SMAAEffect({ preset: tier > 1 ? SMAAPreset.HIGH : SMAAPreset.LOW });
  const film = new Effect('PrintTexture', filmShader, { uniforms: new Map([
    ['grain', new Uniform(.032)], ['vignette', new Uniform(.62)], ['seed', new Uniform(0)],
  ]) });
  composer.addPass(new EffectPass(camera, smaa, film));

  return {
    composer, bloom, dof,
    render({ focus, range, bokeh, dofOn, bloomOn, bloomBoost = 0, grainOn, chroma, exposure, seed }) {
      depth.enabled = dofOn;
      dof.cocMaterial.copyCameraSettings(camera);
      dof.cocMaterial.focusDistance = focus;
      dof.cocMaterial.focusRange = range;
      dof.bokehScale = bokeh;
      glow.enabled = bloomOn;
      bloom.intensity = .55 + bloomBoost;
      grade.uniforms.get('exposure').value = exposure;
      grade.uniforms.get('separation').value = chroma;
      film.uniforms.get('grain').value = grainOn ? .034 : 0;
      film.uniforms.get('seed').value = seed;
      composer.render(0);
    },
    resize(w, h) { composer.setSize(w, h, false); },
    dispose() { composer.dispose(); },
  };
}
