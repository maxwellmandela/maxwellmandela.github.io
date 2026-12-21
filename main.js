import * as THREE from 'three';

const canvas = document.querySelector('#world');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = matchMedia('(max-width: 700px)').matches;
let renderer, scene, camera, rig, frame = 0, clock;
let scrollProgress = 0, pointerX = 0, pointerY = 0, targetX = 0, targetY = 0;
const clamp = THREE.MathUtils.clamp;
const mix = THREE.MathUtils.lerp;

function material(color, opacity = 1, wireframe = false) {
  return new THREE.MeshStandardMaterial({
    color, metalness: .68, roughness: .32, transparent: opacity < 1,
    opacity, wireframe, side: THREE.DoubleSide
  });
}

function makeLine(points, color = 0x76d8e6, opacity = .28, parent = rig) {
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
  parent.add(line);
  return line;
}

function buildWorld() {
  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x090d12, .025);
  camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, .1, 100);
  camera.position.set(0, 0, 13);

  renderer = new THREE.WebGLRenderer({
    canvas, alpha: true, antialias: !mobile, powerPreference: 'low-power'
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.15 : 1.6));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  scene.add(new THREE.AmbientLight(0x9db8c1, 1.25));
  const key = new THREE.PointLight(0xc8f169, 30, 18);
  key.position.set(4, 3, 5); scene.add(key);
  const rim = new THREE.PointLight(0x76d8e6, 24, 20);
  rim.position.set(-4, -2, -3); scene.add(rim);

  rig = new THREE.Group();
  scene.add(rig);
  const sculpture = new THREE.Group();
  sculpture.position.set(mobile ? .15 : 3.35, .1, -.6);
  rig.add(sculpture);

  // The central faceted core: solid form, fine wire shell and inner light.
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.45, 1), material(0x52766d, .82));
  sculpture.add(core);
  const shell = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.72, 1),
    new THREE.MeshBasicMaterial({ color: 0xc8f169, wireframe: true, transparent: true, opacity: .24 })
  );
  sculpture.add(shell);
  const inner = new THREE.Mesh(
    new THREE.IcosahedronGeometry(.78, 1),
    new THREE.MeshBasicMaterial({ color: 0x76d8e6, wireframe: true, transparent: true, opacity: .3 })
  );
  sculpture.add(inner);

  // Three orbital planes give the object a dimensional, instrument-like silhouette.
  const orbitSpecs = [
    [2.35, .012, [1.05, .2, -.28], 0x76d8e6, .48],
    [2.85, .008, [.35, 1.12, .45], 0xc8f169, .36],
    [3.35, .006, [1.42, -.48, .12], 0x9db8c1, .24]
  ];
  const orbits = [];
  for (const [radius, tube, rotation, color, opacity] of orbitSpecs) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius, tube, 6, 160),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity })
    );
    ring.rotation.set(...rotation);
    sculpture.add(ring); orbits.push(ring);
  }

  // Small orbiting nodes and their fine connector lines.
  const nodes = [];
  for (let i = 0; i < 9; i++) {
    const angle = i / 9 * Math.PI * 2;
    const radius = 2.45 + (i % 3) * .28;
    const node = new THREE.Mesh(
      new THREE.SphereGeometry(i % 3 === 0 ? .075 : .045, 12, 10),
      new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xc8f169 : 0x76d8e6 })
    );
    node.userData = { angle, radius, speed: (i % 2 ? 1 : -1) * (.12 + (i % 4) * .025), phase: i * .7 };
    sculpture.add(node); nodes.push(node);
  }

  // A quiet architectural skyline, like a miniature city of systems.
  const skyline = new THREE.Group();
  skyline.position.set(0, -3.2, -1.6);
  sculpture.add(skyline);
  for (let i = 0; i < 17; i++) {
    const x = (i - 8) * .36;
    const height = .35 + ((i * 17) % 11) * .105;
    const width = .12 + (i % 3) * .035;
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, .16),
      new THREE.MeshStandardMaterial({
        color: i % 4 === 0 ? 0xc8f169 : 0x42616a,
        metalness: .72, roughness: .38, transparent: true, opacity: i % 4 === 0 ? .58 : .38
      })
    );
    block.position.set(x, height / 2, Math.sin(i * .8) * .18);
    skyline.add(block);
  }

  // Ground plane and perspective grid, kept deliberately subtle.
  const grid = new THREE.GridHelper(16, 32, 0x76d8e6, 0x31464b);
  grid.position.set(0, -3.5, 0);
  grid.material.transparent = true;
  grid.material.opacity = .18;
  sculpture.add(grid);

  // A few long, precise connections make the composition feel engineered.
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    makeLine([
      new THREE.Vector3(Math.cos(a) * 1.2, Math.sin(a) * 1.2, -.1),
      new THREE.Vector3(Math.cos(a) * 3.8, Math.sin(a) * 3.8, -.8)
    ], i % 2 ? 0x76d8e6 : 0xc8f169, .13, sculpture);
  }

  // Distant dust / stars.
  const count = mobile ? 150 : 300;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - .5) * 24;
    positions[i * 3 + 1] = (Math.random() - .5) * 15;
    positions[i * 3 + 2] = (Math.random() - .5) * 12 - 2;
  }
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  scene.add(new THREE.Points(dustGeometry, new THREE.PointsMaterial({
    color: 0xb9d4c7, size: mobile ? .025 : .032, transparent: true, opacity: .48,
    sizeAttenuation: true
  })));

  return { sculpture, core, shell, inner, orbits, nodes, skyline };
}

let world;
function start() {
  try {
    world = buildWorld();
    clock = new THREE.Clock();
    if (reduced) {
      renderer.render(scene, camera);
    } else {
      draw();
    }
    addEventListener('resize', resize, { passive: true });
    addEventListener('scroll', updateScroll, { passive: true });
    addEventListener('pointermove', updatePointer, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) cancelAnimationFrame(frame);
      else if (!reduced) draw();
    });
    updateScroll();
  } catch (error) {
    canvas.style.display = 'none';
    console.warn('WebGL unavailable; static portfolio remains available.', error);
  }
}

function updateScroll() {
  const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  scrollProgress = clamp(scrollY / max, 0, 1);
}
function updatePointer(event) {
  targetX = (event.clientX / innerWidth - .5) * 2;
  targetY = (event.clientY / innerHeight - .5) * 2;
}
function draw() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(draw);
  const t = clock.getElapsedTime();
  pointerX = mix(pointerX, targetX, .035);
  pointerY = mix(pointerY, targetY, .035);

  const { sculpture, core, shell, inner, orbits, nodes, skyline } = world;
  sculpture.rotation.y = t * .075 + pointerX * .09 + scrollProgress * .55;
  sculpture.rotation.x = Math.sin(t * .16) * .035 + pointerY * .045;
  sculpture.position.y = .1 + Math.sin(t * .35) * .09 - scrollProgress * .28;
  core.rotation.set(t * .12, -t * .17, t * .08);
  shell.rotation.set(-t * .08, t * .11, -t * .04);
  inner.rotation.set(t * .18, t * .13, -t * .15);
  orbits.forEach((ring, i) => { ring.rotation.z += (i % 2 ? -1 : 1) * .0008; });
  nodes.forEach(node => {
    const { angle, radius, speed, phase } = node.userData;
    const a = angle + t * speed;
    node.position.set(Math.cos(a) * radius, Math.sin(a) * radius * .72, Math.sin(a * 2 + phase) * .5);
  });
  skyline.rotation.y = Math.sin(t * .12) * .035;
  camera.position.x = mix(camera.position.x, pointerX * .35, .025);
  camera.position.y = mix(camera.position.y, -scrollProgress * 1.15 - pointerY * .22, .025);
  camera.position.z = mix(camera.position.z, 13 - scrollProgress * .65, .025);
  camera.lookAt(0, -.05 - scrollProgress * .2, 0);
  renderer.render(scene, camera);
}

function resize() {
  if (!renderer) return;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.15 : 1.6));
}

const toggle = document.querySelector('.menu');
const menu = document.querySelector('.mobile-nav');
toggle.addEventListener('click', () => {
  const open = menu.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(open));
});
menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  menu.classList.remove('open');
  toggle.setAttribute('aria-expanded', 'false');
}));
document.querySelector('#year').textContent = new Date().getFullYear();

function reveals() {
  if (!window.gsap || !window.ScrollTrigger || reduced) return;
  gsap.registerPlugin(ScrollTrigger);
  gsap.utils.toArray('.project,.craft-grid>div,.about-copy,.section-head').forEach(el => {
    gsap.from(el, {
      y: 34, rotateX: 3, opacity: 0, duration: .8, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true }
    });
  });
  gsap.to('.hero-copy', {
    y: -38, opacity: .78, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
  });
}
start();
addEventListener('load', reveals, { once: true });
