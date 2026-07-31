import { Html, PerspectiveCamera, useAnimations, useGLTF } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { useMenu } from '../store/menu';
import { useCharacter, type ClipName } from '../store/character';
import { useTheme } from '../store/theme';

const CDN = (import.meta.env.VITE_CDN_BASE ?? '').replace(/\/$/, '');
export const MODEL_URL = `${CDN}/models/jueun.glb`;
const MODEL_LOCAL = '/models/jueun.glb';

const ONE_SHOT: ClipName[] = ['excited', 'hit'];
const GATES = 12;
const GATE_GAP = 4;
const GATE_Z0 = -2;
const RUN = 26;

export const DOORS = [
  { to: '/movie', no: '01', label: '영화 소개' },
  { to: '/my-diary', no: '02', label: '나의 정신병 일지' },
  { to: '/your-diary', no: '03', label: '당신의 정신병 일지' },
  { to: '/recovery', no: '04', label: '회복 일지' },
  { to: '/archive', no: '05', label: '아카이빙' },
  { to: '/crew', no: '06', label: '제작진' },
];

const LIGHT = {
  dark: {
    ambient: ['#241811', 0.75] as const,
    key: ['#ffd6a4', 2.2] as const,
    ground: '#0f0a09',
    bg: '#0c0908',
    lamp: '#e9a15c',
    fog: 0.058,
    fogOpen: 0.026,
    gate: '#4a372e',
    exposure: 1.02,
  },
  light: {
    ambient: ['#d2cabc', 1.35] as const,
    key: ['#fff6ea', 2.4] as const,
    ground: '#cfc5b5',
    bg: '#f3efe7',
    lamp: '#c87a2c',
    fog: 0.05,
    fogOpen: 0.024,
    gate: '#8f8271',
    exposure: 1.06,
  },
};

function useScrollDrive() {
  const progress = useRef(0);
  const velocity = useRef(0);
  useEffect(() => {
    let raf = 0;
    let last = window.scrollY;
    let lastTime = performance.now();
    const tick = () => {
      const now = performance.now();
      const dt = Math.max(16, now - lastTime) / 1000;
      const y = window.scrollY;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      progress.current += (Math.min(1, Math.max(0, y / max)) - progress.current) * 0.12;
      const instant = (y - last) / dt / 250;
      velocity.current += (instant - velocity.current) * 0.14;
      if (Math.abs(velocity.current) < 0.01) velocity.current = 0;
      last = y;
      lastTime = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return { progress, velocity };
}

export const CAM_START = 15.5;

function Atmosphere({ menu, base, open }: { menu: React.MutableRefObject<number>; base: number; open: number }) {
  const { scene } = useThree();
  useFrame((_, delta) => {
    const fog = scene.fog as THREE.FogExp2 | null;
    if (fog && 'density' in fog) {
      fog.density = THREE.MathUtils.lerp(fog.density, base + (open - base) * menu.current, delta * 2.4);
    }
  });
  return null;
}

function Rig({
  progress,
  menu,
}: {
  progress: React.MutableRefObject<number>;
  menu: React.MutableRefObject<number>;
}) {
  const cam = useRef<THREE.PerspectiveCamera>(null);
  const size = useThree((s) => s.size);
  const portrait = size.height > size.width;
  const base = portrait ? CAM_START + 6 : CAM_START;

  useFrame((_, delta) => {
    if (!cam.current) return;
    const m = menu.current;
    cam.current.position.z = THREE.MathUtils.lerp(
      cam.current.position.z,
      base - progress.current * 4 - m * 4.5,
      delta * 2.6,
    );
    cam.current.position.x = THREE.MathUtils.lerp(cam.current.position.x, 0, delta * 2);
  });

  return <PerspectiveCamera makeDefault ref={cam} fov={portrait ? 34 : 38} position={[0, 1.62, base]} rotation={[-0.03, 0, 0]} />;
}

export const gateZ = (i: number) => GATE_Z0 - i * GATE_GAP;

function Gates({
  color,
  menu,
  passed,
  onPick,
}: {
  color: string;
  menu: React.MutableRefObject<number>;
  passed: number;
  onPick: (to: string) => void;
}) {
  const group = useRef<THREE.Group>(null);
  const mats = useRef<THREE.MeshStandardMaterial[]>([]);
  const positions = useMemo(() => Array.from({ length: GATES }, (_, i) => gateZ(i)), []);

  useFrame((_, delta) => {
    const target = 0.06 + menu.current * 1.5;
    mats.current.forEach((m) => {
      if (m) m.opacity = THREE.MathUtils.lerp(m.opacity, target, delta * 3);
    });
  });

  const bar = (key: string, args: [number, number, number], pos: [number, number, number], idx: number) => (
    <mesh key={key} position={pos}>
      <boxGeometry args={args} />
      <meshStandardMaterial
        ref={(m) => {
          if (m) mats.current[idx] = m;
        }}
        color={color}
        roughness={0.96}
        transparent
        opacity={0.06}
      />
    </mesh>
  );

  return (
    <group ref={group}>
      {positions.map((z, i) => {
        const door = DOORS[i];
        const shown = Boolean(door) && passed > i;
        return (
          <group key={z} position={[0, 0, z]}>
            {bar(`l${i}`, [0.16, 4.4, 0.16], [-4.6, 2.2, 0], i * 3)}
            {bar(`r${i}`, [0.16, 4.4, 0.16], [4.6, 2.2, 0], i * 3 + 1)}
            {bar(`t${i}`, [9.36, 0.13, 0.16], [0, 4.4, 0], i * 3 + 2)}
            {i % 3 === 0 && <pointLight color="#ffd9ac" intensity={5} distance={9} position={[0, 3.8, 0]} />}
            {door && (
              <Html
                position={[i % 2 ? 4.5 : -4.5, 0.75 + i * 0.34, 0]}
                distanceFactor={6}
                zIndexRange={[60, 40]}
                occlude={false}
                style={{ pointerEvents: shown ? 'auto' : 'none' }}
              >
                <button
                  className={[
                    'door-tag',
                    i % 2 ? 'door-tag--r' : 'door-tag--l',
                    shown ? 'door-tag--in' : '',
                    passed === i + 1 ? 'door-tag--pass' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  tabIndex={shown ? 0 : -1}
                  onClick={() => onPick(door.to)}
                >
                  <span className="door-no">{door.no}</span>
                  <span className="door-label">{door.label}</span>
                </button>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}

type JueunProps = {
  progress: React.MutableRefObject<number>;
  velocity: React.MutableRefObject<number>;
  lamp: string;
  intensity: number;
  menu: React.MutableRefObject<number>;
  onPass: (n: number) => void;
  onOpen: () => void;
};

class ModelBoundary extends Component<{ onFail: () => void; children: ReactNode }, { dead: boolean }> {
  state = { dead: false };
  static getDerivedStateFromError() {
    return { dead: true };
  }
  componentDidCatch(err: unknown) {
    console.warn('[jueun] 모델 로드 실패', err);
    this.props.onFail();
  }
  render() {
    return this.state.dead ? null : this.props.children;
  }
}

function JueunWithFallback(props: JueunProps) {
  const [src, setSrc] = useState(MODEL_URL);

  const fail = useCallback(() => {
    setSrc((cur) => {
      try {
        useGLTF.clear(cur);
      } catch {
        /* noop */
      }
      return cur !== MODEL_LOCAL ? MODEL_LOCAL : '';
    });
  }, []);

  if (!src) return null;

  return (
    <ModelBoundary key={src} onFail={fail}>
      <Suspense fallback={null}>
        <Jueun {...props} url={src} />
      </Suspense>
    </ModelBoundary>
  );
}

function Jueun({
  progress,
  velocity,
  lamp,
  intensity,
  menu,
  onPass,
  onOpen,
  url,
}: JueunProps & { url: string }) {
  const group = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(url, false, true);
  const model = useMemo(() => skeletonClone(scene), [scene]);
  const { actions, mixer } = useAnimations(animations, group);
  const size = useThree((s) => s.size);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;

  const clip = useCharacter((s) => s.clip);
  const token = useCharacter((s) => s.oneShotToken);
  const setClip = useCharacter((s) => s.setClip);
  const setLoaded = useCharacter((s) => s.setLoaded);

  const current = useRef<ClipName | null>(null);
  const locked = useRef(false);
  const prev = useRef(new THREE.Vector3());
  const clock = useRef(0);
  const keyLight = useRef<THREE.PointLight>(null);
  const rimLight = useRef<THREE.PointLight>(null);
  const lastPass = useRef(0);
  const travelYaw = useRef(0);

  const span = useMemo(() => {
    const aspect = size.width / Math.max(1, size.height);
    const halfH = Math.tan(THREE.MathUtils.degToRad((camera.fov ?? 38) / 2)) * Math.abs(camera.position.z || 15);
    return Math.max(2.6, halfH * aspect * 0.9);
  }, [size.width, size.height, camera]);

  useEffect(() => {
    model.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.frustumCulled = false;
      }
    });
    setLoaded(true);
    return () => setLoaded(false);
  }, [model, setLoaded]);

  useEffect(() => {
    const next = actions[clip];
    if (!next) return;
    const before = current.current ? actions[current.current] : null;
    const one = ONE_SHOT.includes(clip);

    next.reset();
    next.setLoop(one ? THREE.LoopOnce : THREE.LoopRepeat, one ? 1 : Infinity);
    next.clampWhenFinished = one;
    next.fadeIn(0.28).play();
    if (before && before !== next) before.fadeOut(0.28);

    current.current = clip;
    locked.current = one;
    if (!one) return;

    const done = (e: { action: THREE.AnimationAction }) => {
      if (e.action !== next) return;
      locked.current = false;
      setClip('walk');
    };
    mixer.addEventListener('finished', done as never);
    return () => mixer.removeEventListener('finished', done as never);
  }, [clip, token, actions, mixer, setClip]);

  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;

    clock.current += delta;
    const t = progress.current;
    const speed = Math.abs(velocity.current);
    const ease = menu.current;

    const roomX = -span * 0.15 + t * span * 1.05;
    const roomZ = 2.2 - t * 2;

    const sway = Math.sin(clock.current * 1.3) * 0.5;

    const x = THREE.MathUtils.lerp(roomX, sway, ease);
    const z = Math.max(gateZ(DOORS.length - 1) - 2.5, roomZ - RUN * ease);
    g.position.set(x, 0, z);

    const d = new THREE.Vector3(x, 0, z).sub(prev.current);
    if (d.lengthSq() > 1e-7) travelYaw.current = Math.atan2(d.x, d.z);
    const wantYaw = ease > 0.1 ? Math.PI + sway * 0.3 : travelYaw.current;
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, wantYaw, delta * 4);
    prev.current.set(x, 0, z);

    const cleared = ease > 0.04 ? DOORS.filter((_, i) => z < gateZ(i) - 0.3).length : 0;
    if (cleared !== lastPass.current) {
      lastPass.current = cleared;
      onPass(cleared);
    }

    if (keyLight.current) {
      keyLight.current.intensity = intensity * (1 + ease * 1.8);
      keyLight.current.distance = 4.6 + ease * 3;
    }
    if (rimLight.current) {
      rimLight.current.intensity = intensity * 0.6 * (1 + ease * 2.2);
      rimLight.current.distance = 4 + ease * 2.6;
    }

    if (locked.current) return;

    const running = ease > 0.1 || speed > 1.1;
    const want: ClipName = running ? 'run' : 'walk';
    if (want !== current.current) setClip(want);

    const action = current.current ? actions[current.current] : null;
    if (action) {
      const target = running ? THREE.MathUtils.clamp(1 + speed * 0.3, 1, 2) : 1;
      action.timeScale = THREE.MathUtils.lerp(action.timeScale, target, delta * 4);
    }
  });

  return (
    <group
      ref={group}
      dispose={null}
      onClick={(e) => {
        e.stopPropagation();
        onOpen();
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = '';
      }}
    >
      <primitive object={model} />
      <mesh position={[0, 0.95, 0]}>
        <boxGeometry args={[2.1, 2.4, 1.6]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <pointLight ref={keyLight} color="#ffe0bb" intensity={intensity} distance={4.6} decay={2} position={[0.6, 1.5, 1.2]} />
      <pointLight ref={rimLight} color={lamp} intensity={intensity * 0.6} distance={4} decay={2} position={[-0.9, 1.2, -1]} />
    </group>
  );
}

export function RoomStage({
  menuOpen,
  onOpenMenu,
  onPick,
}: {
  menuOpen: boolean;
  onOpenMenu: () => void;
  onPick: (to: string) => void;
}) {
  const theme = useTheme((s) => s.theme);
  const cfg = LIGHT[theme];
  const { progress, velocity } = useScrollDrive();
  const [visible, setVisible] = useState(true);
  const [passed, setPassed] = useState(0);
  const host = useRef<HTMLDivElement>(null);
  const setDoor = useMenu((s) => s.setDoor);
  const menu = useRef(0);
  const raf = useRef(0);

  const onPass = useCallback(
    (n: number) => {
      setPassed(n);
      setDoor(Math.min(n, DOORS.length) - 1);
    },
    [setDoor],
  );

  useEffect(() => {
    cancelAnimationFrame(raf.current);
    const from = menu.current;
    const to = menuOpen ? 1 : 0;
    const t0 = performance.now();
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / 6500);
      menu.current = from + (to - from) * (k * k * (3 - 2 * k));
      if (k < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [menuOpen]);

  useEffect(() => {
    const onVis = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const reduced =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  return (
    <div className="room-stage" ref={host}>
      <Canvas
        dpr={[1, 1.5]}
        shadows
        frameloop={visible && !reduced ? 'always' : 'demand'}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
        onCreated={({ gl, scene }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = cfg.exposure;
          scene.background = new THREE.Color(cfg.bg);
          scene.fog = new THREE.FogExp2(cfg.bg, cfg.fog);
        }}
      >
        <Rig progress={progress} menu={menu} />
        <Atmosphere menu={menu} base={cfg.fog} open={cfg.fogOpen} />
        <ambientLight color={cfg.ambient[0]} intensity={cfg.ambient[1]} />
        <directionalLight
          color={cfg.key[0]}
          intensity={cfg.key[1]}
          position={[-6, 5, 6]}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-11}
          shadow-camera-right={11}
          shadow-camera-top={11}
          shadow-camera-bottom={-11}
          shadow-camera-far={34}
          shadow-bias={-0.0009}
        />
        <pointLight color={cfg.lamp} intensity={theme === 'dark' ? 26 : 8} distance={22} position={[0, 3.4, 2]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[300, 300]} />
          <meshStandardMaterial color={cfg.ground} roughness={1} metalness={0} />
        </mesh>
        <Gates color={cfg.gate} menu={menu} passed={passed} onPick={onPick} />
        <JueunWithFallback
          progress={progress}
          velocity={velocity}
          lamp={cfg.lamp}
          intensity={theme === 'dark' ? 9 : 4}
          menu={menu}
          onPass={onPass}
          onOpen={onOpenMenu}
        />
      </Canvas>
      <div className="room-vignette" aria-hidden />
    </div>
  );
}

try {
  useGLTF.preload(MODEL_URL);
} catch {
  /* noop */
}
