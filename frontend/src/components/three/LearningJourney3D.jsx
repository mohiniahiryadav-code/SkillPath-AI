import { Component, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Float } from '@react-three/drei';
import * as THREE from 'three';

class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function JourneyPathScene({ items = [] }) {
  const groupRef = useRef(null);

  const { points, curve, nodes } = useMemo(() => {
    const count = Math.max(4, Math.min(10, items.length || 5));
    const pts = [];
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const x = (t - 0.5) * 8.2;
      const y = Math.sin(t * Math.PI * 1.35) * 1.1 + (t - 0.3) * 0.9;
      const z = Math.cos(t * Math.PI * 1.6) * 0.9;
      pts.push(new THREE.Vector3(x, y, z));
    }
    const c = new THREE.CatmullRomCurve3(pts);
    const mapped = pts.map((pos, idx) => ({
      pos,
      status: items[idx]?.status || (idx === 0 ? 'COMPLETED' : idx === 1 ? 'IN_PROGRESS' : 'NOT_STARTED'),
      title: items[idx]?.title || `Milestone ${idx + 1}`,
    }));
    return { points: pts, curve: c, nodes: mapped };
  }, [items]);

  const tubeGeometry = useMemo(() => new THREE.TubeGeometry(curve, 48, 0.05, 8, false), [curve]);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(Date.now() * 0.00035) * 0.22;
    }
  });

  return (
    <group ref={groupRef}>
      <mesh geometry={tubeGeometry}>
        <meshStandardMaterial color="#8FB8AA" roughness={0.4} metalness={0.2} />
      </mesh>

      {nodes.map((node, i) => {
        const isDone = node.status === 'COMPLETED';
        const isActive = node.status === 'IN_PROGRESS';
        const isTarget = i === nodes.length - 1;
        const color = isDone ? '#123F36' : isActive || isTarget ? '#E3B341' : '#DCEBE5';
        const radius = isTarget ? 0.32 : isActive ? 0.27 : 0.21;

        return (
          <Float key={i} speed={isActive || isTarget ? 2.2 : 1.1} floatIntensity={isActive ? 0.28 : 0.1}>
            <mesh position={node.pos}>
              {isTarget ? <octahedronGeometry args={[radius, 0]} /> : <sphereGeometry args={[radius, 18, 18]} />}
              <meshStandardMaterial
                color={color}
                roughness={0.3}
                metalness={0.35}
                emissive={isActive || isTarget ? '#E3B341' : '#000000'}
                emissiveIntensity={isActive || isTarget ? 0.25 : 0}
              />
            </mesh>
          </Float>
        );
      })}
    </group>
  );
}

export default function LearningJourney3D({ items = [], progressPct = 0 }) {
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const fallback = (
    <div className="h-44 w-full rounded-2xl bg-sage-light/35 border border-sage/30 flex items-center justify-center px-6 text-center">
      <div>
        <p className="text-sm font-bold text-forest">Learning Journey Progress: {progressPct}%</p>
        <p className="text-xs text-muted mt-1">
          {items.filter((i) => i.status === 'COMPLETED').length} of {items.length} milestones completed
        </p>
      </div>
    </div>
  );

  if (prefersReducedMotion) return fallback;

  return (
    <div className="relative h-56 w-full rounded-2xl overflow-hidden bg-gradient-to-r from-forest-dark via-forest to-forest-dark border border-sage/30 shadow-sm">
      <WebGLErrorBoundary fallback={fallback}>
        <Canvas
          camera={{ position: [0, 0.9, 6.4], fov: 44 }}
          dpr={[1, 1.5]}
          gl={{ antialias: true, alpha: true }}
        >
          <ambientLight intensity={0.95} />
          <directionalLight position={[4, 6, 4]} intensity={1.15} />
          <JourneyPathScene items={items} />
          <OrbitControls enableZoom={false} enablePan={false} />
        </Canvas>
      </WebGLErrorBoundary>

      <div className="pointer-events-none absolute top-3 left-4 right-4 flex items-center justify-between text-xs">
        <div className="bg-white/10 backdrop-blur-md text-cream px-3 py-1 rounded-xl border border-white/15 font-semibold">
          3D Milestone Trajectory · Drag to inspect
        </div>
        <div className="bg-gold text-forest px-3 py-1 rounded-xl font-extrabold tabular-nums">
          {progressPct}% Complete
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-2.5 left-4 right-4 flex items-center justify-between text-[11px] text-cream/80 font-medium">
        <span>Start</span>
        <span>Active Focus (Gold)</span>
        <span>Target Career</span>
      </div>
    </div>
  );
}
