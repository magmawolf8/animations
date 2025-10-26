const gallery = document.getElementById('gallery');
const template = document.getElementById('animation-card');
const loops = [];

const hideFallback = (node) => {
  if (!node) return;
  node.style.opacity = '0';
  node.style.transition = 'opacity 300ms ease';
  setTimeout(() => node.remove(), 400);
};

const registerLoop = (fn) => {
  loops.push(fn);
};

const startMasterLoop = () => {
  const frame = () => {
    loops.forEach((fn) => fn());
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
};

const createThreeContext = (canvas, { camera } = {}) => {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  const cam = camera || new THREE.PerspectiveCamera(60, 1, 0.1, 100);
  const scene = new THREE.Scene();

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    if (cam.isPerspectiveCamera) {
      cam.aspect = width / height;
      cam.updateProjectionMatrix();
    }
  };

  resize();
  window.addEventListener('resize', resize);

  return { renderer, scene, camera: cam, resize };
};

const createCanvas2d = (canvas) => {
  const ctx = canvas.getContext('2d');
  const state = { width: canvas.clientWidth || 1, height: canvas.clientHeight || 1 };

  const resize = () => {
    state.width = canvas.clientWidth || 1;
    state.height = canvas.clientHeight || 1;
    const ratio = window.devicePixelRatio || 1;
    const displayWidth = Math.floor(state.width * ratio);
    const displayHeight = Math.floor(state.height * ratio);
    if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
      canvas.width = displayWidth;
      canvas.height = displayHeight;
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  };

  resize();
  window.addEventListener('resize', resize);

  return {
    ctx,
    resize,
    get width() {
      return state.width;
    },
    get height() {
      return state.height;
    },
  };
};

let particlesHostCount = 0;

const animations = [
  {
    id: 'nebula-relay',
    title: 'Nebula Relay',
    description: 'Point-cloud telemetry swirling around a virtual lens, ideal for background hero footage.',
    tags: ['three.js', 'volumetric'],
    init: ({ canvas, fallback }) => {
      const { renderer, scene, camera, resize } = createThreeContext(canvas);
      camera.position.z = 7;
      scene.fog = new THREE.FogExp2(0x010409, 0.18);

      const particleCount = 2600;
      const positions = new Float32Array(particleCount * 3);
      const colors = new Float32Array(particleCount * 3);
      for (let i = 0; i < particleCount; i++) {
        const radius = 1 + Math.random() * 4.5;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const i3 = i * 3;
        positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
        positions[i3 + 1] = radius * Math.cos(phi);
        positions[i3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
        const hue = 175 + Math.random() * 70;
        const color = new THREE.Color(`hsl(${hue}, 80%, 65%)`);
        colors[i3] = color.r;
        colors[i3 + 1] = color.g;
        colors[i3 + 2] = color.b;
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      const material = new THREE.PointsMaterial({
        vertexColors: true,
        size: 0.07,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
      });

      const points = new THREE.Points(geometry, material);
      scene.add(points);

      const clock = new THREE.Clock();
      registerLoop(() => {
        resize();
        const t = clock.getElapsedTime();
        points.rotation.y = t * 0.05;
        points.rotation.x = Math.sin(t * 0.25) * 0.2;
        renderer.render(scene, camera);
      });

      hideFallback(fallback);
    },
  },
  {
    id: 'signal-canopy',
    title: 'Signal Canopy',
    description: 'A reactive wireframe landscape representing live data confidence rolling toward the viewer.',
    tags: ['three.js', 'data terrain'],
    init: ({ canvas, fallback }) => {
      const { renderer, scene, camera, resize } = createThreeContext(canvas);
      camera.position.set(0, 2.8, 7);
      camera.lookAt(0, 0, 0);

      const geometry = new THREE.PlaneGeometry(12, 12, 50, 50);
      const material = new THREE.MeshStandardMaterial({
        color: 0x5bd0ff,
        wireframe: true,
        emissive: 0x060f1a,
      });
      const wave = new THREE.Mesh(geometry, material);
      wave.rotation.x = -Math.PI / 3;
      scene.add(wave);

      const basePositions = geometry.attributes.position.array.slice();
      const hemi = new THREE.HemisphereLight(0x7fffff, 0x0c0f20, 0.8);
      scene.add(hemi);
      const point = new THREE.PointLight(0x60f5ff, 1.4, 20, 2);
      point.position.set(0, 5, 2);
      scene.add(point);

      const clock = new THREE.Clock();
      registerLoop(() => {
        resize();
        const t = clock.getElapsedTime();
        const attr = geometry.attributes.position;
        const positions = attr.array;
        for (let i = 0; i < positions.length; i += 3) {
          const x = basePositions[i];
          const y = basePositions[i + 1];
          positions[i + 2] = Math.sin((x + t) * 0.8) * 0.35 + Math.cos((y - t * 1.2)) * 0.25;
        }
        attr.needsUpdate = true;
        wave.rotation.z = Math.sin(t * 0.2) * 0.15;
        renderer.render(scene, camera);
      });

      hideFallback(fallback);
    },
  },
  {
    id: 'prism-network',
    title: 'Prism Network',
    description: 'Floating verification nodes share strands of truth across a rotating lattice.',
    tags: ['three.js', 'graph'],
    init: ({ canvas, fallback }) => {
      const { renderer, scene, camera, resize } = createThreeContext(canvas);
      camera.position.set(0, 0, 8);

      const nodeCount = 24;
      const nodeBlueprint = Array.from({ length: nodeCount }, () => ({
        radius: 2 + Math.random() * 1.8,
        offset: Math.random() * Math.PI * 2,
        speed: 0.2 + Math.random() * 0.4,
      }));

      const nodes = [];
      const nodeGeo = new THREE.SphereGeometry(0.09, 12, 12);
      nodeBlueprint.forEach((_, idx) => {
        const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(`hsl(${180 + idx * 6}, 80%, 65%)`) });
        const mesh = new THREE.Mesh(nodeGeo, mat);
        scene.add(mesh);
        nodes.push(mesh);
      });

      const links = [];
      for (let i = 0; i < nodeCount; i++) {
        links.push([i, (i + 5) % nodeCount]);
        if (i % 2 === 0) links.push([i, (i + 9) % nodeCount]);
      }

      const linePositions = new Float32Array(links.length * 2 * 3);
      const lineGeometry = new THREE.BufferGeometry();
      lineGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
      const lineMaterial = new THREE.LineBasicMaterial({ color: 0x7fffd4, transparent: true, opacity: 0.4 });
      const lines = new THREE.LineSegments(lineGeometry, lineMaterial);
      scene.add(lines);

      const clock = new THREE.Clock();
      registerLoop(() => {
        resize();
        const t = clock.getElapsedTime();
        nodes.forEach((mesh, index) => {
          const data = nodeBlueprint[index];
          const angle = data.offset + t * data.speed;
          mesh.position.set(
            Math.cos(angle) * data.radius,
            Math.sin(angle * 0.85) * 1.6,
            Math.sin(angle * 0.6) * 1.2
          );
        });

        links.forEach((pair, idx) => {
          const [a, b] = pair;
          const start = nodes[a].position;
          const end = nodes[b].position;
          const base = idx * 6;
          linePositions[base] = start.x;
          linePositions[base + 1] = start.y;
          linePositions[base + 2] = start.z;
          linePositions[base + 3] = end.x;
          linePositions[base + 4] = end.y;
          linePositions[base + 5] = end.z;
        });
        lineGeometry.attributes.position.needsUpdate = true;
        scene.rotation.y = Math.sin(t * 0.2) * 0.4;
        renderer.render(scene, camera);
      });

      hideFallback(fallback);
    },
  },
  {
    id: 'aurora-sweep',
    title: 'Aurora Sweep',
    description: 'Layered spectral ribbons emulate contextual truth layers flowing past the lens.',
    tags: ['canvas', 'sine'],
    init: ({ canvas, fallback }) => {
      const surface = createCanvas2d(canvas);
      const { ctx, resize } = surface;
      const ribbons = Array.from({ length: 3 }, (_, i) => ({
        hue: 180 + i * 30,
        offset: Math.random() * Math.PI * 2,
        speed: 0.0004 + i * 0.0002,
      }));

      registerLoop(() => {
        resize();
        const w = surface.width;
        const h = surface.height;
        ctx.clearRect(0, 0, w, h);
        const time = performance.now();
        ribbons.forEach((ribbon, idx) => {
          ctx.beginPath();
          const amplitude = h * (0.15 + idx * 0.08);
          const yOffset = h * (0.35 + idx * 0.15);
          for (let x = 0; x <= w + 20; x += 18) {
            const angle = ribbon.offset + x * 0.01 + time * ribbon.speed;
            const y = yOffset + Math.sin(angle) * amplitude;
            x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
          }
          const grad = ctx.createLinearGradient(0, 0, w, h);
          grad.addColorStop(0, `hsla(${ribbon.hue}, 80%, 65%, 0.3)`);
          grad.addColorStop(1, `hsla(${ribbon.hue + 40}, 80%, 55%, 0.05)`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 45 - idx * 12;
          ctx.lineCap = 'round';
          ctx.stroke();
        });
      });

      hideFallback(fallback);
    },
  },
  {
    id: 'pulse-grid',
    title: 'Pulse Grid',
    description: 'A HUD-style matrix where cells flare as confidence spikes propagate diagonally.',
    tags: ['canvas', 'hud'],
    init: ({ canvas, fallback }) => {
      const surface = createCanvas2d(canvas);
      const { ctx, resize } = surface;
      const cols = 12;
      const rows = 8;

      registerLoop(() => {
        resize();
        const w = surface.width;
        const h = surface.height;
        ctx.clearRect(0, 0, w, h);
        const time = performance.now() * 0.0025;
        const cellW = w / cols;
        const cellH = h / rows;
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            const pulse = 0.4 + 0.6 * Math.sin(time + (x + y) * 0.6);
            ctx.fillStyle = `rgba(96,245,255,${pulse * 0.35})`;
            ctx.fillRect(x * cellW + cellW * 0.15, y * cellH + cellH * 0.2, cellW * 0.7, cellH * 0.6);
          }
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        for (let x = 0; x <= cols; x++) {
          ctx.beginPath();
          ctx.moveTo(x * cellW, 0);
          ctx.lineTo(x * cellW, h);
          ctx.stroke();
        }
        for (let y = 0; y <= rows; y++) {
          ctx.beginPath();
          ctx.moveTo(0, y * cellH);
          ctx.lineTo(w, y * cellH);
          ctx.stroke();
        }
      });

      hideFallback(fallback);
    },
  },
  {
    id: 'chrono-ripple',
    title: 'Chrono Ripple',
    description: 'Radial scans emulate fact-check sweeps, pinging outward from a verified source.',
    tags: ['canvas', 'radar'],
    init: ({ canvas, fallback }) => {
      const surface = createCanvas2d(canvas);
      const { ctx, resize } = surface;
      const sparks = Array.from({ length: 40 }, () => ({
        angle: Math.random() * Math.PI * 2,
        speed: 0.002 + Math.random() * 0.003,
        radius: Math.random(),
      }));

      registerLoop(() => {
        resize();
        const w = surface.width;
        const h = surface.height;
        const cx = w / 2;
        const cy = h / 2;
        ctx.fillStyle = 'rgba(7,9,20,0.85)';
        ctx.fillRect(0, 0, w, h);
        const time = performance.now() * 0.002;
        const rings = 5;
        for (let i = 1; i <= rings; i++) {
          const radius = (Math.abs(Math.sin(time * 0.8 + i)) * 0.5 + i / rings) * Math.min(cx, cy);
          ctx.beginPath();
          ctx.strokeStyle = `rgba(96,245,255,${0.2 - i * 0.02})`;
          ctx.lineWidth = 2;
          ctx.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx.stroke();
        }
        sparks.forEach((spark) => {
          spark.radius = (spark.radius + spark.speed) % 1;
          const r = spark.radius * Math.min(cx, cy);
          const x = cx + Math.cos(spark.angle + time * 0.5) * r;
          const y = cy + Math.sin(spark.angle + time * 0.5) * r;
          ctx.fillStyle = 'rgba(223,247,255,0.8)';
          ctx.fillRect(x, y, 2, 2);
        });
      });

      hideFallback(fallback);
    },
  },
  {
    id: 'particle-drift',
    title: 'Particle Drift',
    description: 'Particles orbit a focal point, hinting at sensor data being scrubbed before broadcast.',
    tags: ['particles.js', 'flow'],
    init: ({ canvas, wrapper, fallback }) => {
      canvas.style.display = 'none';
      const host = document.createElement('div');
      host.className = 'particles-host';
      host.id = `particles-host-${particlesHostCount++}`;
      wrapper.appendChild(host);
      hideFallback(fallback);

      particlesJS(host.id, {
        particles: {
          number: { value: 80, density: { enable: true, value_area: 800 } },
          color: { value: ['#60f5ff', '#a3ffcf', '#ffffff'] },
          shape: { type: 'circle' },
          opacity: { value: 0.6, random: true },
          size: { value: 3, random: true },
          line_linked: { enable: true, distance: 120, color: '#60f5ff', opacity: 0.25, width: 1 },
          move: { enable: true, speed: 2, random: false, straight: false, out_mode: 'bounce' },
        },
        interactivity: {
          detect_on: 'canvas',
          events: { onhover: { enable: true, mode: 'grab' }, onclick: { enable: false }, resize: true },
          modes: { grab: { distance: 140, line_linked: { opacity: 0.4 } } },
        },
        retina_detect: true,
      });
    },
  },
  {
    id: 'sensor-bloom',
    title: 'Sensor Bloom',
    description: 'A cascade of verified fragments colliding and recombining via soft-body physics.',
    tags: ['matter.js', 'physics'],
    init: ({ canvas, fallback }) => {
      const engine = Matter.Engine.create();
      const pixelRatio = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const render = Matter.Render.create({
        engine,
        canvas,
        options: {
          width,
          height,
          pixelRatio,
          background: 'transparent',
          wireframes: false,
        },
      });

      const adjustBounds = () => {
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        const ratio = window.devicePixelRatio || 1;
        render.canvas.width = w * ratio;
        render.canvas.height = h * ratio;
        render.canvas.style.width = `${w}px`;
        render.canvas.style.height = `${h}px`;
        render.options.width = w;
        render.options.height = h;
        Matter.Render.setPixelRatio(render, ratio);
      };

      adjustBounds();
      window.addEventListener('resize', adjustBounds);

      const walls = [
        Matter.Bodies.rectangle(width / 2, height + 25, width + 200, 50, { isStatic: true }),
        Matter.Bodies.rectangle(width / 2, -25, width + 200, 50, { isStatic: true }),
        Matter.Bodies.rectangle(-25, height / 2, 50, height + 200, { isStatic: true }),
        Matter.Bodies.rectangle(width + 25, height / 2, 50, height + 200, { isStatic: true }),
      ];

      const stack = Matter.Composites.stack(0, 0, 7, 4, 5, 5, (x, y) => {
        const radius = 12 + Math.random() * 10;
        return Matter.Bodies.circle(x + 30, y, radius, {
          restitution: 0.9,
          frictionAir: 0.02,
          render: {
            fillStyle: `hsl(${180 + Math.random() * 90}, 70%, 60%)`,
          },
        });
      });

      Matter.World.add(engine.world, [...walls, stack]);

      const runner = Matter.Runner.create();
      Matter.Render.run(render);
      Matter.Runner.run(runner, engine);

      hideFallback(fallback);
    },
  },
  {
    id: 'orbit-chorus',
    title: 'Orbit Chorus',
    description: 'Miniature satellites track around an anchor, echoing how sources reinforce a claim.',
    tags: ['canvas', 'orbital'],
    init: ({ canvas, fallback }) => {
      const surface = createCanvas2d(canvas);
      const { ctx, resize } = surface;
      const bodies = Array.from({ length: 6 }, (_, i) => ({
        radius: 30 + i * 20,
        speed: 0.0015 + i * 0.0004,
        size: 4 + i,
        phase: Math.random() * Math.PI * 2,
      }));

      registerLoop(() => {
        resize();
        const w = surface.width;
        const h = surface.height;
        const cx = w / 2;
        const cy = h / 2;
        ctx.fillStyle = 'rgba(4,5,12,0.96)';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        bodies.forEach((body) => {
          ctx.beginPath();
          ctx.arc(cx, cy, body.radius, 0, Math.PI * 2);
          ctx.stroke();
        });
        const time = performance.now();
        bodies.forEach((body, idx) => {
          const angle = body.phase + time * body.speed;
          const x = cx + Math.cos(angle) * body.radius;
          const y = cy + Math.sin(angle) * body.radius;
          ctx.fillStyle = idx % 2 === 0 ? '#60f5ff' : '#b881ff';
          ctx.beginPath();
          ctx.arc(x, y, body.size, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx, cy, 10, 0, Math.PI * 2);
        ctx.fill();
      });

      hideFallback(fallback);
    },
  },
  {
    id: 'flux-tunnel',
    title: 'Flux Tunnel',
    description: 'A toroidal conduit pulses with packets, evoking verified data speeding through Mithril.',
    tags: ['three.js', 'flow field'],
    init: ({ canvas, fallback }) => {
      const { renderer, scene, camera, resize } = createThreeContext(canvas);
      camera.position.set(0, 0, 6);

      const torus = new THREE.TorusKnotGeometry(1.7, 0.45, 220, 24);
      const material = new THREE.MeshStandardMaterial({
        color: 0x2de2ff,
        emissive: 0x122f3f,
        metalness: 0.6,
        roughness: 0.2,
      });
      const mesh = new THREE.Mesh(torus, material);
      scene.add(mesh);

      const pulseGeo = new THREE.BufferGeometry();
      const pulseCount = 600;
      const pulsePositions = new Float32Array(pulseCount * 3);
      const radius = 2.4;
      for (let i = 0; i < pulseCount; i++) {
        const angle = (i / pulseCount) * Math.PI * 6;
        const i3 = i * 3;
        pulsePositions[i3] = Math.cos(angle) * radius;
        pulsePositions[i3 + 1] = Math.sin(angle * 0.8) * 0.8;
        pulsePositions[i3 + 2] = Math.sin(angle) * radius;
      }
      pulseGeo.setAttribute('position', new THREE.BufferAttribute(pulsePositions, 3));
      const pulseMaterial = new THREE.PointsMaterial({ color: 0xffffff, size: 0.05, transparent: true, opacity: 0.6 });
      const pulses = new THREE.Points(pulseGeo, pulseMaterial);
      scene.add(pulses);

      const ambient = new THREE.AmbientLight(0x0a0d22, 1.2);
      const spot = new THREE.PointLight(0x60f5ff, 1.8, 10);
      spot.position.set(3, 3, 3);
      scene.add(ambient, spot);

      const clock = new THREE.Clock();
      registerLoop(() => {
        resize();
        const t = clock.getElapsedTime();
        mesh.rotation.y = t * 0.4;
        mesh.rotation.x = Math.sin(t * 0.2) * 0.3;
        pulses.rotation.y = t * 0.6;
        pulseMaterial.size = 0.05 + Math.sin(t * 3) * 0.015;
        material.emissiveIntensity = 0.5 + Math.sin(t * 2) * 0.2;
        renderer.render(scene, camera);
      });

      hideFallback(fallback);
    },
  },
];

const buildGallery = () => {
  animations.forEach((config) => {
    const fragment = template.content.cloneNode(true);
    const section = fragment.querySelector('.animation-card');
    section.querySelector('h2').textContent = config.title;
    section.querySelector('p').textContent = config.description;
    const tags = section.querySelector('.tags');
    config.tags.forEach((tag) => {
      const chip = document.createElement('span');
      chip.textContent = tag;
      tags.appendChild(chip);
    });

    const canvasWrapper = section.querySelector('.canvas-wrapper');
    const canvas = canvasWrapper.querySelector('canvas');
    const fallback = canvasWrapper.querySelector('.fallback');

    gallery.appendChild(fragment);

    requestAnimationFrame(() => {
      config.init({ canvas, wrapper: canvasWrapper, fallback });
    });
  });
};

buildGallery();
startMasterLoop();
