import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

function canUseWebGL(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

function VaultCssFallback() {
  return (
    <div className="vault-fallback" aria-hidden="true">
      <div className="vault-stack-layer l3" />
      <div className="vault-stack-layer l2" />
      <div className="vault-stack-layer l1" />
    </div>
  );
}

/**
 * Interactive procedural Three.js Fintech Ledger Vault sculpture.
 * Renders stacked translucent glass ledger slabs, an orbiting brushed-gold
 * cryptographic ring, and four orbital ETL nodes with mouse-follow parallax
 * and full GPU disposal on unmount.
 */
export default function LedgerSculpture3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!canUseWebGL()) {
      setFallback(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
      });
    } catch {
      setFallback(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.className = 'sculpture-canvas';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(0, 1.35, 6.2);
    camera.lookAt(0, 0, 0);

    // Studio three-point lighting tuned for emerald glass + champagne gold
    const ambient = new THREE.HemisphereLight(0xccfbf1, 0x0b2b2c, 0.95);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff7e6, 2.2);
    keyLight.position.set(4.5, 6, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x2dd4bf, 1.9);
    rimLight.position.set(-5, 2.5, -3.5);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0x14b8a6, 1.4, 14);
    fillLight.position.set(0, -2.5, 3);
    scene.add(fillLight);

    const root = new THREE.Group();
    root.rotation.set(0.18, -0.45, 0);
    scene.add(root);

    const disposables: Array<{ dispose: () => void }> = [];

    // 3 stacked architectural ledger slabs (ETL / IndexedDB / Audit Chain)
    const slabGeo = new THREE.BoxGeometry(2.15, 0.28, 2.15);
    const edgeGeo = new THREE.EdgesGeometry(slabGeo);
    disposables.push(slabGeo, edgeGeo);

    const slabColors = [
      { color: 0x0d9488, emissive: 0x064e3b, y: -0.68, opacity: 0.72 },
      { color: 0x14b8a6, emissive: 0x0f766e, y: 0.0, opacity: 0.62 },
      { color: 0x5eead4, emissive: 0x0d9488, y: 0.68, opacity: 0.48 }
    ];

    const slabs: THREE.Group[] = [];
    slabColors.forEach((cfg, idx) => {
      const mat = new THREE.MeshPhysicalMaterial({
        color: cfg.color,
        emissive: cfg.emissive,
        emissiveIntensity: 0.35,
        metalness: 0.22,
        roughness: 0.16,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        transparent: true,
        opacity: cfg.opacity
      });
      const edgeMat = new THREE.LineBasicMaterial({
        color: idx === 2 ? 0xfde68a : 0x99f6e4,
        transparent: true,
        opacity: idx === 2 ? 0.65 : 0.45
      });
      disposables.push(mat, edgeMat);

      const group = new THREE.Group();
      group.position.y = cfg.y;
      group.add(new THREE.Mesh(slabGeo, mat));
      group.add(new THREE.LineSegments(edgeGeo, edgeMat));
      root.add(group);
      slabs.push(group);
    });

    // Central cryptographic core octahedron
    const coreGeo = new THREE.OctahedronGeometry(0.46, 0);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xe6c36f,
      emissive: 0x926a19,
      emissiveIntensity: 0.4,
      metalness: 0.9,
      roughness: 0.18
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    disposables.push(coreGeo, coreMat);
    root.add(core);

    // Orbiting brushed-gold cryptographic ring + 4 ETL stage nodes
    const ringGeo = new THREE.TorusGeometry(1.95, 0.032, 16, 96);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xd9b55f,
      metalness: 0.88,
      roughness: 0.24
    });
    const ringGroup = new THREE.Group();
    ringGroup.rotation.set(Math.PI * 0.38, 0.25, 0);
    ringGroup.add(new THREE.Mesh(ringGeo, ringMat));
    disposables.push(ringGeo, ringMat);

    const nodeGeo = new THREE.SphereGeometry(0.085, 16, 16);
    const nodeMat = new THREE.MeshStandardMaterial({
      color: 0x5eead4,
      emissive: 0x14b8a6,
      emissiveIntensity: 1.1,
      metalness: 0.2,
      roughness: 0.2
    });
    disposables.push(nodeGeo, nodeMat);
    for (let i = 0; i < 4; i += 1) {
      const angle = (i / 4) * Math.PI * 2;
      const node = new THREE.Mesh(nodeGeo, nodeMat);
      node.position.set(Math.cos(angle) * 1.95, Math.sin(angle) * 1.95, 0);
      ringGroup.add(node);
    }
    root.add(ringGroup);

    // Subtle secondary tilted wireframe orbit
    const ring2Geo = new THREE.TorusGeometry(2.38, 0.014, 10, 96);
    const ring2Mat = new THREE.MeshBasicMaterial({
      color: 0x5eead4,
      transparent: true,
      opacity: 0.24
    });
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.rotation.set(-Math.PI * 0.32, 0.4, 0.2);
    disposables.push(ring2Geo, ring2Mat);
    root.add(ring2);

    // Ambient micro-constellation points
    const starCount = 44;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i += 1) {
      const r = 2.4 + Math.random() * 1.8;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.72;
      starPositions[i * 3 + 2] = r * Math.cos(phi);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0x99f6e4,
      size: 0.048,
      transparent: true,
      opacity: 0.65
    });
    const stars = new THREE.Points(starGeo, starMat);
    disposables.push(starGeo, starMat);
    scene.add(stars);

    const resize = () => {
      const w = container.clientWidth || 360;
      const h = container.clientHeight || 248;
      camera.aspect = w / h;
      camera.position.z = w < 380 ? 7.4 : 6.2;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(container);

    // Smooth pointer-follow parallax + drag rotation
    let targetRotX = 0.18;
    let targetRotY = -0.45;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (dragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        targetRotY += dx * 0.01;
        targetRotX = Math.max(-0.55, Math.min(0.65, targetRotX + dy * 0.008));
        lastX = e.clientX;
        lastY = e.clientY;
        return;
      }
      const nx = (e.clientX - (rect.left + rect.width / 2)) / Math.max(1, rect.width);
      const ny = (e.clientY - (rect.top + rect.height / 2)) / Math.max(1, rect.height);
      targetRotY = -0.45 + nx * 0.55;
      targetRotX = 0.18 + ny * 0.28;
    };

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onPointerUp = () => {
      dragging = false;
    };

    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);

    let rafId = 0;
    const clock = new THREE.Clock();

    const renderFrame = () => {
      const t = clock.getElapsedTime();

      if (!prefersReduced) {
        root.rotation.y += (targetRotY + Math.sin(t * 0.38) * 0.16 - root.rotation.y) * 0.06;
        root.rotation.x += (targetRotX + Math.cos(t * 0.3) * 0.05 - root.rotation.x) * 0.06;

        slabs.forEach((slab, idx) => {
          slab.position.y = slabColors[idx].y + Math.sin(t * 1.15 + idx * 0.85) * 0.09;
          slab.rotation.y = Math.sin(t * 0.45 + idx) * 0.04;
        });

        core.rotation.y = t * 0.7;
        core.rotation.x = t * 0.35;
        ringGroup.rotation.z = t * 0.38;
        ring2.rotation.z = -t * 0.2;
        stars.rotation.y = t * 0.04;
      }

      renderer.render(scene, camera);
      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (fallback) {
    return (
      <div className="hero-canvas-wrap">
        <VaultCssFallback />
        <span className="sculpture-caption">Local Vault · 3-Layer Stack</span>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="hero-canvas-wrap">
      <span className="sculpture-caption">Drag to orbit · 3D Vault</span>
    </div>
  );
}
