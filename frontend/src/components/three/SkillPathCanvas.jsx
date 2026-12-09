import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Interactive Three.js 3D Skill Constellation & Orbital Geometry canvas.
 * Supports "hero" (light cream background) and "dark" (deep forest background) variants.
 */
export default function SkillPathCanvas({ variant = 'hero', className = '' }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return undefined;

    let renderer;
    let animationFrameId;
    let resizeObserver;

    try {
      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
      camera.position.z = 26;

      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.setClearColor(0x000000, 0);
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const isDark = variant === 'dark';
      const primaryColor = isDark ? 0x8fb8aa : 0x123f36;
      const accentColor = 0xe3b341; // Warm Gold
      const lineColor = isDark ? 0x8fb8aa : 0x4b7f72;

      const rootGroup = new THREE.Group();
      scene.add(rootGroup);

      // 1. Central Wireframe Geodesic Core
      const coreGeo = new THREE.IcosahedronGeometry(7.2, 1);
      const coreMat = new THREE.MeshBasicMaterial({
        color: primaryColor,
        wireframe: true,
        transparent: true,
        opacity: isDark ? 0.18 : 0.12,
      });
      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      rootGroup.add(coreMesh);

      // 2. Two Tilted Orbital Rings
      const ringGeo1 = new THREE.TorusGeometry(9.8, 0.04, 8, 96);
      const ringMat1 = new THREE.MeshBasicMaterial({
        color: accentColor,
        transparent: true,
        opacity: isDark ? 0.42 : 0.35,
      });
      const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
      ring1.rotation.x = Math.PI * 0.36;
      ring1.rotation.y = Math.PI * 0.15;
      rootGroup.add(ring1);

      const ringGeo2 = new THREE.TorusGeometry(11.6, 0.03, 8, 96);
      const ringMat2 = new THREE.MeshBasicMaterial({
        color: primaryColor,
        transparent: true,
        opacity: isDark ? 0.25 : 0.18,
      });
      const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
      ring2.rotation.x = -Math.PI * 0.28;
      ring2.rotation.z = Math.PI * 0.22;
      rootGroup.add(ring2);

      // 3. Floating 3D Skill Nodes + Neural Connections
      const nodeCount = 52;
      const nodePositions = [];
      const nodeVelocities = [];
      const nodeMeshes = [];

      const sphereGeo = new THREE.SphereGeometry(0.18, 12, 12);
      const forestNodeMat = new THREE.MeshBasicMaterial({
        color: primaryColor,
        transparent: true,
        opacity: isDark ? 0.85 : 0.65,
      });
      const goldNodeMat = new THREE.MeshBasicMaterial({
        color: accentColor,
        transparent: true,
        opacity: isDark ? 0.95 : 0.85,
      });

      for (let i = 0; i < nodeCount; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const radius = 6.5 + Math.random() * 8.5;

        const pos = new THREE.Vector3(
          radius * Math.sin(phi) * Math.cos(theta),
          radius * Math.sin(phi) * Math.sin(theta) * 0.75,
          radius * Math.cos(phi)
        );
        nodePositions.push(pos);
        nodeVelocities.push(
          new THREE.Vector3(
            (Math.random() - 0.5) * 0.012,
            (Math.random() - 0.5) * 0.012,
            (Math.random() - 0.5) * 0.012
          )
        );

        const mesh = new THREE.Mesh(sphereGeo, i % 4 === 0 ? goldNodeMat : forestNodeMat);
        mesh.position.copy(pos);
        const s = i % 4 === 0 ? 1.35 : 0.85 + Math.random() * 0.6;
        mesh.scale.set(s, s, s);
        rootGroup.add(mesh);
        nodeMeshes.push(mesh);
      }

      // Dynamic LineSegments for nearby nodes
      const maxSegments = (nodeCount * (nodeCount - 1)) / 2;
      const linePositions = new Float32Array(maxSegments * 6);
      const lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
      const lineMat = new THREE.LineBasicMaterial({
        color: lineColor,
        transparent: true,
        opacity: isDark ? 0.22 : 0.16,
      });
      const lineSegments = new THREE.LineSegments(lineGeo, lineMat);
      rootGroup.add(lineSegments);

      // Pointer parallax tracking
      const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
      const handlePointerMove = (e) => {
        const rect = container.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        pointer.targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        pointer.targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      };
      window.addEventListener('pointermove', handlePointerMove, { passive: true });

      const handleResize = () => {
        if (!container || !renderer) return;
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (!w || !h) return;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };

      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(handleResize);
        resizeObserver.observe(container);
      } else {
        window.addEventListener('resize', handleResize);
      }

      let elapsed = 0;
      const maxDistSq = 6.2 * 6.2;

      const animate = () => {
        animationFrameId = requestAnimationFrame(animate);
        elapsed += 0.008;

        // Smooth pointer parallax
        pointer.x += (pointer.targetX - pointer.x) * 0.05;
        pointer.y += (pointer.targetY - pointer.y) * 0.05;

        rootGroup.rotation.y = elapsed * 0.22 + pointer.x * 0.35;
        rootGroup.rotation.x = Math.sin(elapsed * 0.5) * 0.12 + pointer.y * 0.25;

        coreMesh.rotation.y -= 0.0025;
        coreMesh.rotation.z += 0.0015;
        ring1.rotation.z += 0.004;
        ring2.rotation.y -= 0.003;

        // Drift nodes gently and update connections
        let ptr = 0;
        const attr = lineGeo.attributes.position;
        for (let i = 0; i < nodeCount; i++) {
          const p = nodePositions[i];
          p.add(nodeVelocities[i]);
          if (p.length() > 16 || p.length() < 5.5) {
            nodeVelocities[i].negate();
          }
          nodeMeshes[i].position.copy(p);

          for (let j = i + 1; j < nodeCount; j++) {
            const q = nodePositions[j];
            const dx = p.x - q.x;
            const dy = p.y - q.y;
            const dz = p.z - q.z;
            if (dx * dx + dy * dy + dz * dz < maxDistSq) {
              linePositions[ptr++] = p.x;
              linePositions[ptr++] = p.y;
              linePositions[ptr++] = p.z;
              linePositions[ptr++] = q.x;
              linePositions[ptr++] = q.y;
              linePositions[ptr++] = q.z;
            }
          }
        }
        lineGeo.setDrawRange(0, ptr / 3);
        attr.needsUpdate = true;

        renderer.render(scene, camera);
      };

      animate();

      return () => {
        cancelAnimationFrame(animationFrameId);
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('resize', handleResize);
        if (resizeObserver) resizeObserver.disconnect();
        coreGeo.dispose();
        coreMat.dispose();
        ringGeo1.dispose();
        ringMat1.dispose();
        ringGeo2.dispose();
        ringMat2.dispose();
        sphereGeo.dispose();
        forestNodeMat.dispose();
        goldNodeMat.dispose();
        lineGeo.dispose();
        lineMat.dispose();
        if (renderer) {
          renderer.dispose();
          if (renderer.domElement && renderer.domElement.parentNode) {
            renderer.domElement.parentNode.removeChild(renderer.domElement);
          }
        }
      };
    } catch {
      // Graceful fallback when WebGL is unavailable
      return undefined;
    }
  }, [variant]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    />
  );
}
