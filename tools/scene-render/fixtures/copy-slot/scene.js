const root = document.querySelector('[data-scene]');
const canvas = root.querySelector('[data-scene-canvas]');
const preference = matchMedia('(prefers-reduced-motion: reduce)');
const gl = preference.matches ? null : canvas.getContext('webgl2', { preserveDrawingBuffer: true });

if (gl) {
  gl.enable(gl.SCISSOR_TEST);
  gl.scissor(70, 48, 80, 64);
  gl.clearColor(0, 64 / 255, 1, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  root.setAttribute('data-scene-motion', '');

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    root.removeAttribute('data-scene-motion');
  });
  preference.addEventListener('change', event => {
    if (event.matches) root.removeAttribute('data-scene-motion');
  });
}
