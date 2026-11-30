import {
  AmbientLight, DirectionalLight, ExtrudeGeometry, Mesh, MeshLambertMaterial,
  OrthographicCamera, Scene, Shape, WebGLRenderer,
} from 'three';

const root = document.querySelector('[data-scene]');
const canvas = root.querySelector('[data-scene-canvas]');
const preference = matchMedia('(prefers-reduced-motion: reduce)');
const gl = preference.matches ? null : canvas.getContext('webgl2');
if (gl) {
  const renderer = new WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true });
  const scene = new Scene();
  const camera = new OrthographicCamera(-1.4, 1.4, 1.4, -1.4, 0.1, 10);
  camera.position.set(0, 0, 4);
  const triangle = new Shape();
  triangle.moveTo(-0.75, -0.55);
  triangle.lineTo(-0.75, 0.65);
  triangle.lineTo(0.75, -0.55);
  triangle.closePath();
  const object = new Mesh(new ExtrudeGeometry(triangle, { depth: 0.32, bevelEnabled: false }),
    new MeshLambertMaterial({ color: 0xdc602e }));
  const light = new DirectionalLight(0xffffff, 2);
  light.position.set(1, 2, 4);
  scene.add(object, light, new AmbientLight(0xffffff, 0.6));
  function draw() {
    const rect = root.getBoundingClientRect();
    const span = rect.height - innerHeight;
    const progress = span <= 0 ? 1 : Math.min(1, Math.max(0, -rect.top / span));
    const size = canvas.getBoundingClientRect().width;
    renderer.setSize(size, size, false);
    object.rotation.y = -0.55 + progress;
    renderer.render(scene, camera);
  }
  function showStill() {
    root.removeAttribute('data-scene-motion');
    removeEventListener('scroll', draw);
    removeEventListener('resize', draw);
  }
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    showStill();
  });
  preference.addEventListener('change', event => {
    if (event.matches) showStill();
  });
  addEventListener('scroll', draw, { passive: true });
  addEventListener('resize', draw);
  draw();
  root.dataset.sceneMotion = '';
}
