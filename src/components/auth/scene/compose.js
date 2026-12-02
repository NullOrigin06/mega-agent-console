// Pure framing maths shared by the scene and the DOM annotation layer, so the
// drawing grammar (centre lines, bore diameter leader) lands on the real ring.
export const RING_RADIUS = 1.69;   // bronze ring outer radius, scene units
export const BEZEL_RADIUS = 2.72;  // brass bezel outer radius
export const FOV = 30;

export function cameraDistance(aspect) {
  const t = Math.tan(FOV / 2 * Math.PI / 180);
  // Desktop: ring outer diameter ~94% of the frame height. Portrait: ring slightly wider than the screen so its arcs frame the plate.
  if (aspect < .6) return RING_RADIUS / (.74 * t); // phones: ring ~74% of height, arcs show above and below the plate
  return aspect >= 1 ? RING_RADIUS / (.94 * t) : Math.max(RING_RADIUS / (.94 * t), 1.5 / (aspect * t));
}

// Phones lift the bore so the ring arc and blade tips show above the plate.
export function centreShift(width, height) {
  return width / height < .6 ? -.08 : 0;
}

export function ringPixels(width, height, radius = RING_RADIUS) {
  const t = Math.tan(FOV / 2 * Math.PI / 180);
  const D = cameraDistance(width / height);
  return radius / (D * t) * height / 2; // view offset does not change scale
}
