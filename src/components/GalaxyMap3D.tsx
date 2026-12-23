import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Play, RotateCcw } from 'lucide-react';
import { PLANET_GAMES } from '../data/games';
import { GameId, GameMeta } from '../types/eduplay';

interface GalaxyMap3DProps {
  userXp: number;
  userLevel: number;
  completedGameIds: string[];
  recommendedGameId?: GameId;
  onLaunchGame: (id: GameId) => void;
  compact?: boolean;
}

const _vec3 = new THREE.Vector3();

function createPlanetBandTexture(hexColor: string, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = hexColor;
  ctx.fillRect(0, 0, 256, 128);
  for (let y = 0; y < 128; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? accentHex : 'rgba(255,255,255,0.12)';
    ctx.globalAlpha = 0.25 + ((y * 13) % 30) / 100;
    ctx.fillRect(0, y, 256, 4 + (y % 5));
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

export function GalaxyMap3D({
  userXp,
  userLevel,
  completedGameIds,
  recommendedGameId = 'math-coding-quest',
  onLaunchGame,
  compact = false,
}: GalaxyMap3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [selected, setSelected] = useState<GameMeta>(PLANET_GAMES[0]);
  const [dockOpen, setDockOpen] = useState(true);
  const [autoOrbit, setAutoOrbit] = useState(true);
  const autoOrbitRef = useRef(true);
  const selectedRef = useRef<GameMeta>(PLANET_GAMES[0]);
  const onSelectRef = useRef((g: GameMeta) => setSelected(g));

  useEffect(() => {
    autoOrbitRef.current = autoOrbit;
  }, [autoOrbit]);
  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = Math.max(300, container.clientWidth);
    const height = Math.max(300, container.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#060b1c');
    scene.fog = new THREE.FogExp2('#060b1c', 0.0085);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.2, 220);
    camera.position.set(0, 24, 38);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 12;
    controls.maxDistance = 68;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.target.set(0, 0, 0);

    // Warm/cool lighting rig
    const hemi = new THREE.HemisphereLight('#b5d4ff', '#161b33', 0.9);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight('#fff2d6', 2.2);
    keyLight.position.set(16, 22, 18);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight('#38bdf8', 0.9);
    rimLight.position.set(-20, 10, -18);
    scene.add(rimLight);
    const sunPoint = new THREE.PointLight('#ffd27d', 22, 80, 1.4);
    scene.add(sunPoint);

    // Composite Knowledge Core Star (multi-part assembly)
    const sunGroup = new THREE.Group();
    const coreGeo = new THREE.SphereGeometry(2.3, 28, 28);
    const coreMat = new THREE.MeshStandardMaterial({
      color: '#fde68a',
      emissive: '#f59e0b',
      emissiveIntensity: 1.5,
      roughness: 0.35,
      metalness: 0.1,
    });
    sunGroup.add(new THREE.Mesh(coreGeo, coreMat));
    const coronaGeo = new THREE.TorusGeometry(3.2, 0.06, 12, 64);
    const coronaMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', metalness: 0.85, roughness: 0.25 });
    const ring1 = new THREE.Mesh(coronaGeo, coronaMat);
    ring1.rotation.x = Math.PI * 0.42;
    const ring2 = new THREE.Mesh(coronaGeo, new THREE.MeshStandardMaterial({ color: '#a78bfa', metalness: 0.85, roughness: 0.25 }));
    ring2.rotation.y = Math.PI * 0.3;
    ring2.scale.setScalar(1.18);
    sunGroup.add(ring1, ring2);
    scene.add(sunGroup);

    // Instanced starfield
    const starCount = 420;
    const starGeo = new THREE.OctahedronGeometry(0.16, 0);
    const starMat = new THREE.MeshBasicMaterial({ color: '#dbeafe' });
    const stars = new THREE.InstancedMesh(starGeo, starMat, starCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < starCount; i++) {
      const r = 42 + ((i * 73) % 70);
      const theta = i * 2.39996;
      const phi = Math.acos(1 - (2 * (i + 0.5)) / starCount);
      dummy.position.set(r * Math.sin(phi) * Math.cos(theta), (r * Math.cos(phi)) * 0.55, r * Math.sin(phi) * Math.sin(theta));
      const s = 0.45 + ((i * 17) % 10) / 12;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      stars.setMatrixAt(i, dummy.matrix);
    }
    stars.computeBoundingSphere();
    scene.add(stars);

    // Build 8 Composite Game Planets
    const planetPivots: Array<{ group: THREE.Group; game: GameMeta; angle: number; speed: number; hitMesh: THREE.Mesh; ring?: THREE.Mesh }> = [];
    const pickables: THREE.Mesh[] = [];
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    PLANET_GAMES.forEach((game, idx) => {
      const orbitPts = new THREE.TorusGeometry(game.orbitRadius, 0.035, 8, 96);
      const orbitMat = new THREE.MeshBasicMaterial({ color: '#334155', transparent: true, opacity: 0.55 });
      const orbitMesh = new THREE.Mesh(orbitPts, orbitMat);
      orbitMesh.rotation.x = Math.PI / 2;
      scene.add(orbitMesh);

      const group = new THREE.Group();
      const tex = createPlanetBandTexture(game.color, game.ringColor);
      tex.anisotropy = maxAniso;

      const body = new THREE.Mesh(
        new THREE.SphereGeometry(game.planetRadius, 24, 24),
        new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.65,
          metalness: 0.15,
        }),
      );
      body.userData = { game };
      group.add(body);
      pickables.push(body);

      // Atmosphere shell
      const atmo = new THREE.Mesh(
        new THREE.SphereGeometry(game.planetRadius * 1.12, 20, 20),
        new THREE.MeshBasicMaterial({ color: game.color, transparent: true, opacity: 0.16, depthWrite: false }),
      );
      group.add(atmo);

      let ringMesh: THREE.Mesh | undefined;
      if (game.hasRing) {
        ringMesh = new THREE.Mesh(
          new THREE.RingGeometry(game.planetRadius * 1.35, game.planetRadius * 1.9, 48),
          new THREE.MeshStandardMaterial({
            color: game.ringColor,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.72,
            roughness: 0.35,
            metalness: 0.5,
          }),
        );
        ringMesh.rotation.x = Math.PI * 0.42;
        group.add(ringMesh);
      }

      // Moons / satellite accents for composite 3-part assembly
      for (let m = 0; m < Math.max(1, game.moonCount); m++) {
        const moon = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 12, 12),
          new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.85, metalness: 0.1 }),
        );
        const ma = m * Math.PI * 0.9;
        moon.position.set(Math.cos(ma) * (game.planetRadius + 0.65), 0.18 * (m - 0.5), Math.sin(ma) * (game.planetRadius + 0.65));
        group.add(moon);
      }

      const startAngle = (idx / PLANET_GAMES.length) * Math.PI * 2 + 0.3;
      group.position.set(Math.cos(startAngle) * game.orbitRadius, 0, Math.sin(startAngle) * game.orbitRadius);
      scene.add(group);
      planetPivots.push({
        group,
        game,
        angle: startAngle,
        speed: 0.16 / (0.8 + idx * 0.25),
        hitMesh: body,
        ring: ringMesh,
      });
    });

    // Raycasting click
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onPointerDown = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      if (hits.length > 0) {
        const game = hits[0].object.userData.game as GameMeta;
        if (game) onSelectRef.current(game);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const onResize = () => {
      const w = Math.max(280, container.clientWidth);
      const h = Math.max(280, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 85);
        }
      };
      frameId = window.setTimeout(poll, 8);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      ring1.rotation.z += dt * 0.45;
      ring2.rotation.x += dt * 0.35;

      planetPivots.forEach((p) => {
        if (autoOrbitRef.current) p.angle += dt * p.speed;
        p.group.position.set(Math.cos(p.angle) * p.game.orbitRadius, Math.sin(p.angle * 2) * 0.35, Math.sin(p.angle) * p.game.orbitRadius);
        p.hitMesh.rotation.y += dt * 0.35;
      });

      const activeMeta = selectedRef.current;
      const activePivot = planetPivots.find((p) => p.game.id === activeMeta.id);
      if (activePivot && !isSoftwareGl) {
        _vec3.copy(activePivot.group.position).multiplyScalar(0.18);
        controls.target.lerp(_vec3, 1 - Math.exp(-2 * dt));
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  const unlocked = userLevel >= selected.unlockLevel || userXp >= selected.unlockXp;
  const isCompleted = completedGameIds.includes(selected.id);
  const isRecommended = selected.id === recommendedGameId;

  return (
    <div
      className={`relative rounded-2xl overflow-hidden border ${compact ? 'h-[400px]' : 'h-[580px] sm:h-[640px]'}`}
      style={{ borderColor: 'var(--border-subtle)', backgroundColor: '#060b1c' }}
    >
      {/* Isolated WebGL canvas container */}
      <div ref={mountRef} data-testid="galaxy-3d-canvas" className="w-full h-full" />

      {/* Top minimal overlay (no backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-start justify-between gap-3">
        <div className="pointer-events-auto px-3.5 py-2 rounded-xl border text-slate-100" style={{ backgroundColor: 'rgba(10,18,42,0.88)', borderColor: 'rgba(148,179,255,0.22)' }}>
          <p className="text-[11px] font-semibold text-sky-300">Dynamic Galaxy Learning Map</p>
          <p className="text-xs text-slate-300">Drag to orbit · Click any planet or select below</p>
        </div>
        <button
          type="button"
          onClick={() => setAutoOrbit((a) => !a)}
          className="pointer-events-auto px-3 py-2 rounded-xl border text-xs font-medium text-slate-100 flex items-center gap-1.5"
          style={{ backgroundColor: 'rgba(10,18,42,0.88)', borderColor: 'rgba(148,179,255,0.22)' }}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{autoOrbit ? 'Pause Orbit' : 'Resume Orbit'}</span>
        </button>
      </div>

      {/* Collapsible Bottom Control Dock (<= 15% unobstructed center) */}
      <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 w-[94%] max-w-[900px] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockOpen((o) => !o)}
          className="pointer-events-auto px-3 py-1 rounded-t-lg border border-b-0 text-[11px] font-semibold text-slate-200 flex items-center gap-1"
          style={{ backgroundColor: 'rgba(10,18,42,0.92)', borderColor: 'rgba(148,179,255,0.24)' }}
        >
          {dockOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          <span>{dockOpen ? 'Hide Controls' : 'Show Planets'}</span>
        </button>
        {dockOpen && (
          <div
            className="pointer-events-auto w-full rounded-xl border p-3 text-slate-100 space-y-2.5"
            style={{ backgroundColor: 'rgba(10,18,42,0.94)', borderColor: 'rgba(148,179,255,0.24)' }}
          >
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {PLANET_GAMES.map((g) => {
                const isSel = selected.id === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelected(g)}
                    className="px-2 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 border transition-colors"
                    style={{
                      backgroundColor: isSel ? 'rgba(56,189,248,0.22)' : 'rgba(255,255,255,0.04)',
                      borderColor: isSel ? g.color : 'rgba(148,179,255,0.16)',
                      color: isSel ? '#ffffff' : '#cbd5e1',
                    }}
                  >
                    {g.planetName}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-slate-700/60">
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">
                  {selected.title}{' '}
                  <span className="text-xs font-normal text-slate-400">
                    · {isCompleted ? 'Completed' : isRecommended ? 'Recommended Next' : unlocked ? 'Unlocked' : `Unlocks at Lv ${selected.unlockLevel}`}
                  </span>
                </p>
                <p className="text-xs text-slate-400 truncate">{selected.subtitle}</p>
              </div>
              <button
                type="button"
                disabled={!unlocked}
                onClick={() => onLaunchGame(selected.id)}
                className="px-4 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-45"
                style={{ backgroundColor: selected.color, color: '#061024' }}
              >
                <Play className="w-3.5 h-3.5" />
                <span>{unlocked ? 'Launch Mission' : `Lv ${selected.unlockLevel} Required`}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
