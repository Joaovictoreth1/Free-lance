import * as THREE from './vendor/three.min.js';

export function cameraPose(bounds, viewportHeight, pointerX = 0, pointerY = 0) {
  const position = bounds.top + bounds.height / 2;
  const progress = Math.max(-1, Math.min(1, 1 - 2 * position / viewportHeight));
  return { yaw: -.65 + .42 * progress + .6 * pointerX, pitch: -.14 + .36 * pointerY };
}

export function buildCamera() {
  const body = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xcedcde, roughness: .38, metalness: .45 });
  const graphite = new THREE.MeshStandardMaterial({ color: 0x15242c, roughness: .34, metalness: .65 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x4acaba, roughness: .19, metalness: .7 });
  const led = new THREE.MeshStandardMaterial({
    color: 0x62f2e0, emissive: 0x149e8e, emissiveIntensity: 1.3,
  });

  function mesh(parent, geometry, material, x, y, z) {
    const object = new THREE.Mesh(geometry, material);
    object.position.set(x, y, z);
    parent.add(object);
    return object;
  }

  function box(parent, w, h, d, material, x, y, z) {
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2, -h / 2);
    shape.lineTo(w / 2, -h / 2);
    shape.lineTo(w / 2, h / 2);
    shape.lineTo(-w / 2, h / 2);
    shape.closePath();
    return mesh(parent, extrude(shape, d), material, x, y, z);
  }

  function cylinder(parent, radius, depth, material, x, y, z) {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, radius, 0, Math.PI * 2);
    return mesh(parent, extrude(shape, depth), material, x, y, z);
  }

  function extrude(shape, depth) {
    return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 32 })
      .translate(0, 0, -depth / 2);
  }

  const lens = new THREE.Group();
  lens.rotation.x = .16;
  lens.position.y = .35;
  body.add(lens);
  box(lens, 1.58, 1.15, 2.36, white, 0, .12, -.17);
  box(lens, 1.68, .12, 2.53, white, 0, .74, .02);
  box(lens, 1.41, .97, .13, graphite, 0, .12, 1.04);
  cylinder(lens, .41, .17, graphite, 0, .12, 1.16);
  cylinder(lens, .3, .035, glass, 0, .12, 1.26);
  cylinder(lens, .18, .04, graphite, 0, .12, 1.28);
  cylinder(lens, .08, .045, glass, -.04, .18, 1.3);
  for (const sign of [-1, 1]) {
    cylinder(lens, .039, .05, led, .54 * sign, -.16, 1.12);
    for (let slat = 0; slat < 5; slat++) {
      box(lens, .024, .23, .05, graphite, .8 * sign, -.17, -.38 - .12 * slat);
    }
  }
  cylinder(body, .25, .26, graphite, 0, -.46, -.55);
  const post = box(body, .26, .67, .27, white, 0, -.79, -.55);
  post.rotation.x = -.28;
  const base = cylinder(body, .51, .13, graphite, 0, -1.13, -.47);
  base.rotation.x = Math.PI / 2;
  return body;
}

export function disposeCamera(root) {
  const materials = new Set();
  root.traverse((node) => {
    if (!node.isMesh) return;
    node.geometry.dispose();
    materials.add(node.material);
  });
  for (const material of materials) material.dispose();
}

export function mountCamera(mount, canvas, context) {
  const renderer = new THREE.WebGLRenderer({ canvas, context });
  renderer.setPixelRatio(Math.min(1.75, window.devicePixelRatio));
  const scene = new THREE.Scene();
  const view = new THREE.PerspectiveCamera(34, 1, .1, 60);
  view.position.set(0, .75, 7.2);
  view.lookAt(0, 0, 0);
  const ambient = new THREE.AmbientLight(0xd7fbff, 1.55);
  const key = new THREE.DirectionalLight(0xe7fcff, 3);
  key.position.set(2, 5, 5);
  const rim = new THREE.DirectionalLight(0x62f2e0, 2.4);
  rim.position.set(-4, 1, -2);
  const model = buildCamera();
  scene.add(ambient, key, rim, model);
  mount.append(canvas);
  let x = 0;
  let y = 0;
  let frame = 0;

  function draw() {
    frame = 0;
    const { yaw, pitch } = cameraPose(mount.getBoundingClientRect(), window.innerHeight, x, y);
    model.rotation.set(pitch, yaw, 0);
    renderer.render(scene, view);
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function size() {
    const { width, height } = mount.getBoundingClientRect();
    if (!width || !height) return;
    view.aspect = width / height;
    view.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    schedule();
  }

  function move(event) {
    if (event.pointerType === 'touch') return;
    const rect = mount.getBoundingClientRect();
    x = 2 * (event.clientX - rect.left) / rect.width - 1;
    y = 2 * (event.clientY - rect.top) / rect.height - 1;
    schedule();
  }

  function leave() {
    x = y = 0;
    schedule();
  }

  const resize = new ResizeObserver(size);
  resize.observe(mount);
  mount.addEventListener('pointermove', move);
  mount.addEventListener('pointerleave', leave);
  window.addEventListener('scroll', schedule, { passive: true });
  size();

  return {
    dispose() {
      if (frame) cancelAnimationFrame(frame);
      resize.disconnect();
      mount.removeEventListener('pointermove', move);
      mount.removeEventListener('pointerleave', leave);
      window.removeEventListener('scroll', schedule);
      disposeCamera(model);
      renderer.dispose();
      canvas.remove();
    },
  };
}
