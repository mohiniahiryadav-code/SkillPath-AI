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

function ReadinessOrbScene({ readinessScore = 0, skills = [] }) {
  const groupRef = useRef(null);
  const ringRef = useRef(null);

  const normalizedSkills = useMemo(() => {
    const list = skills.slice(0, 8);
    if (list.length === 0) {
      return [
        { name: 'Core', current: readinessScore, required: 80 },
        { name: 'Frontend', current: Math.max(25, readinessScore - 10), required: 80 },
        { name: 'Backend', current: Math.max(20, readinessScore - 15), required: 75 },
        { name: 'DSA', current: Math.max(20, readinessScore - 18), required: 75 },
      ];
    }
    return list.map((s) => ({
      name: s.skillName || s.name || 'Skill',
      current: Math.min(100, Math.max(5, s.currentProficiency ?? s.proficiency ?? 30)),
      required: Math.min(100, Math.max(40, s.requiredProficiency ?? 75)),
    }));
  }, [skills, readinessScore]);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.18;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z -= delta * 0.25;
    }
  });

  const progressRatio = Math.min(1, Math.max(0.05, readinessScore / 100));

  return (
    <group ref={groupRef}>
      {/* Central Readiness Sphere */}
      <Float speed={1.8} rotationIntensity={0.25} floatIntensity={0.35}>
        <mesh>
          <icosahedronGeometry args={[1.25, 1]} />
          <meshStandardMaterial
            color="#123F36"
            roughness={0.35}
            metalness={0.25}
            wireframe
          />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.92 * progressRatio + 0.25, 24, 24]} />
          <meshStandardMaterial
            color="#E3B341"
            roughness={0.25}
            metalness={0.45}
            emissive="#E3B341"
            emissiveIntensity={0.18}
          />
        </mesh>
      </Float>

      {/* Progress Torus Ring */}
      <mesh ref={ringRef} rotation={[Math.PI / 2.4, 0.2, 0]}>
        <torusGeometry args={[2.35, 0.045, 12, 72, Math.PI * 2 * progressRatio]} />
        <meshStandardMaterial color="#E3B341" roughness={0.3} metalness={0.5} />
      </mesh>
      <mesh rotation={[Math.PI / 2.4, 0.2, 0]}>
        <torusGeometry args={[2.35, 0.02, 8, 72]} />
        <meshBasicMaterial color="#8FB8AA" transparent opacity={0.35} />
      </mesh>

      {/* Surrounding Skill Pillars: Required (wireframe) vs Current (solid) */}
      {normalizedSkills.map((skill, idx) => {
        const angle = (idx / normalizedSkills.length) * Math.PI * 2;
        const radius = 3.15;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        const reqH = (skill.required / 100) * 2.2;
        const curH = (skill.current / 100) * 2.2;
        const met = skill.current >= skill.required;

        return (
          <group key={skill.name + idx} position={[x, -1.1, z]}>
            {/* Required Target Envelope */}
            <mesh position={[0, reqH / 2, 0]}>
              <cylinderGeometry args={[0.18, 0.18, reqH, 12]} />
              <meshBasicMaterial color="#8FB8AA" wireframe transparent opacity={0.45} />
            </mesh>
            {/* Actual Measured / Effective Proficiency */}
            <mesh position={[0, curH / 2, 0]}>
              <cylinderGeometry args={[0.13, 0.13, curH, 14]} />
              <meshStandardMaterial
                color={met ? '#123F36' : '#E3B341'}
                roughness={0.35}
                metalness={0.2}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function StaticReadinessFallback({ readinessScore }) {
  return (
    <div className="h-full w-full flex flex-col items-center justify-center bg-sage-light/30 rounded-2xl border border-sage/30 p-6 text-center">
      <div className="w-24 h-24 rounded-full border-4 border-forest flex items-center justify-center bg-white shadow-sm mb-3">
        <span className="text-2xl font-extrabold text-forest tabular-nums">{readinessScore}%</span>
      </div>
      <p className="text-xs font-semibold text-forest">Career Readiness Index</p>
      <p className="text-[11px] text-muted mt-1">3D view paused for reduced-motion or low-power mode</p>
    </div>
  );
}

export default function CareerReadiness3D({ readinessScore = 0, skills = [], roleTitle = 'Target Role' }) {
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const fallback = <StaticReadinessFallback readinessScore={readinessScore} />;

  if (prefersReducedMotion) return fallback;

  return (
    <div className="relative h-full w-full min-h-[270px] rounded-2xl overflow-hidden bg-gradient-to-b from-sage-light/35 to-cream border border-sage/30">
      <WebGLErrorBoundary fallback={fallback}>
        <Canvas
          camera={{ position: [0, 2.4, 7.2], fov: 44 }}
          dpr={[1, 1.5]}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <ambientLight intensity={0.85} />
          <directionalLight position={[5, 8, 5]} intensity={1.1} />
          <pointLight position={[-4, -2, -4]} intensity={0.5} color="#8FB8AA" />
          <ReadinessOrbScene readinessScore={readinessScore} skills={skills} />
          <OrbitControls
            enableZoom={false}
            enablePan={false}
            minPolarAngle={Math.PI / 4}
            maxPolarAngle={Math.PI / 1.9}
          />
        </Canvas>
      </WebGLErrorBoundary>

      {/* Clean HUD Legend */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
        <div className="bg-white/90 backdrop-blur-sm border border-sage/30 rounded-xl px-3 py-1.5 shadow-xs">
          <p className="text-[10px] font-semibold text-muted">3D Readiness Core</p>
          <p className="text-xs font-bold text-forest truncate max-w-[170px]">{roleTitle}</p>
        </div>
        <div className="bg-forest text-cream rounded-xl px-3 py-1.5 shadow-xs text-right">
          <span className="text-sm font-extrabold tabular-nums">{readinessScore}%</span>
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[10px] font-semibold text-muted">
        <span className="bg-white/85 px-2 py-0.5 rounded-lg border border-sage/20">
          Drag to orbit · Gold = Gap / Progress
        </span>
        <span className="bg-white/85 px-2 py-0.5 rounded-lg border border-sage/20">
          Wire = Required
        </span>
      </div>
    </div>
  );
}
