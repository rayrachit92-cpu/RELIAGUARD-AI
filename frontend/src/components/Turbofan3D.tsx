import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface Turbofan3DProps {
  integrityScore?: number;
  highlightSensor?: string | null;
  interactive?: boolean;
}

export const Turbofan3D: React.FC<Turbofan3DProps> = ({
  integrityScore = 0.95,
  highlightSensor = null,
  interactive = true,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;
    const width = container.clientWidth || 500;
    const height = container.clientHeight || 380;

    // 1. Scene, Camera, Renderer
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 1000);
    camera.position.set(22, 10, 28);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);

    // 2. Lighting (Metallic Aerospace Silver & Cyan Highlights)
    const ambientLight = new THREE.AmbientLight(0x0f172a, 2.5);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 3.5);
    dirLight1.position.set(30, 40, 30);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x38bdf8, 2.8);
    dirLight2.position.set(-20, -10, -20);
    scene.add(dirLight2);

    const cyanPoint = new THREE.PointLight(0x00f2fe, 5.0, 50);
    cyanPoint.position.set(0, 0, 8);
    scene.add(cyanPoint);

    // 3. Turbofan Engine Group
    const engineGroup = new THREE.Group();
    scene.add(engineGroup);

    // Materials
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      metalness: 0.92,
      roughness: 0.18,
    });

    const titaniumMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.85,
      roughness: 0.3,
    });

    const darkSteelMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.7,
      roughness: 0.45,
    });

    const cyanGlowMat = new THREE.MeshBasicMaterial({
      color: 0x00f2fe,
      wireframe: true,
      transparent: true,
      opacity: 0.25,
    });

    // Rotor Shaft (Rotating)
    const rotorGroup = new THREE.Group();
    engineGroup.add(rotorGroup);

    // Spinner Nose Cone
    const coneGeo = new THREE.ConeGeometry(2.2, 5.0, 32);
    coneGeo.rotateX(Math.PI / 2);
    const cone = new THREE.Mesh(coneGeo, chromeMat);
    cone.position.z = 8.5;
    rotorGroup.add(cone);

    // Fan Blades Stage (24 titanium blades)
    const bladeGeo = new THREE.BoxGeometry(0.2, 5.8, 1.2);
    const numBlades = 22;
    for (let i = 0; i < numBlades; i++) {
      const angle = (i / numBlades) * Math.PI * 2;
      const blade = new THREE.Mesh(bladeGeo, chromeMat);
      blade.position.set(Math.cos(angle) * 3.8, Math.sin(angle) * 3.8, 6.0);
      blade.rotation.z = angle;
      blade.rotation.y = 0.35; // Aerodynamic pitch angle
      rotorGroup.add(blade);
    }

    // Outer Fan Nacelle Rim (Translucent Cyan Wireframe / Metallic Trim)
    const rimGeo = new THREE.CylinderGeometry(7.5, 7.8, 4.0, 48, 1, true);
    rimGeo.rotateX(Math.PI / 2);
    const rim = new THREE.Mesh(rimGeo, darkSteelMat);
    rim.position.z = 5.5;
    engineGroup.add(rim);

    const rimWire = new THREE.Mesh(rimGeo, cyanGlowMat);
    rimWire.position.z = 5.5;
    engineGroup.add(rimWire);

    // Compressor Casing (Middle Body)
    const compGeo = new THREE.CylinderGeometry(5.2, 6.6, 9.0, 40);
    compGeo.rotateX(Math.PI / 2);
    const compMesh = new THREE.Mesh(compGeo, titaniumMat);
    compMesh.position.z = -1.0;
    engineGroup.add(compMesh);

    // Stator Ring details
    for (let z = 2.0; z >= -4.0; z -= 1.8) {
      const ringGeo = new THREE.TorusGeometry(5.9, 0.25, 16, 48);
      const ringMesh = new THREE.Mesh(ringGeo, chromeMat);
      ringMesh.position.z = z;
      engineGroup.add(ringMesh);
    }

    // Turbine & Exhaust Nozzle (Back Section)
    const exhaustGeo = new THREE.CylinderGeometry(3.6, 4.8, 6.5, 36, 1, true);
    exhaustGeo.rotateX(Math.PI / 2);
    const exhaustMesh = new THREE.Mesh(exhaustGeo, darkSteelMat);
    exhaustMesh.position.z = -8.0;
    engineGroup.add(exhaustMesh);

    // Center Tail Cone
    const tailConeGeo = new THREE.ConeGeometry(1.8, 4.5, 32);
    tailConeGeo.rotateX(-Math.PI / 2);
    const tailCone = new THREE.Mesh(tailConeGeo, chromeMat);
    tailCone.position.z = -9.0;
    rotorGroup.add(tailCone);

    // 4. Glowing Cyan HUD Rings (Aviation telemetry styling from reference image)
    const hudGroup = new THREE.Group();
    engineGroup.add(hudGroup);

    const hudRing1 = new THREE.Mesh(
      new THREE.RingGeometry(8.5, 8.7, 64),
      new THREE.MeshBasicMaterial({ color: 0x00f2fe, side: THREE.DoubleSide, transparent: true, opacity: 0.6 })
    );
    hudRing1.position.z = 5.8;
    hudGroup.add(hudRing1);

    const hudRing2 = new THREE.Mesh(
      new THREE.RingGeometry(9.2, 9.35, 48),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.35 })
    );
    hudRing2.position.z = 5.8;
    hudGroup.add(hudRing2);

    // HUD Target Brackets
    for (let a = 0; a < 4; a++) {
      const angle = (a * Math.PI) / 2 + Math.PI / 4;
      const bracketGeo = new THREE.BoxGeometry(0.3, 1.8, 0.1);
      const bracket = new THREE.Mesh(bracketGeo, new THREE.MeshBasicMaterial({ color: 0x00f2fe }));
      bracket.position.set(Math.cos(angle) * 9.6, Math.sin(angle) * 9.6, 5.8);
      bracket.rotation.z = angle;
      hudGroup.add(bracket);
    }

    // Initial Engine tilt matching reference image
    engineGroup.rotation.y = -0.65;
    engineGroup.rotation.x = 0.22;

    // 5. Mouse Interaction
    let isDragging = false;
    let prevMouseX = 0;
    let prevMouseY = 0;

    const onMouseDown = (e: MouseEvent) => {
      isDragging = true;
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging || !interactive) return;
      const deltaX = e.clientX - prevMouseX;
      const deltaY = e.clientY - prevMouseY;
      engineGroup.rotation.y += deltaX * 0.008;
      engineGroup.rotation.x += deltaY * 0.008;
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;
    };

    const onMouseUp = () => {
      isDragging = false;
    };

    container.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    // 6. Animation Loop
    let animId: number;
    const animate = () => {
      animId = requestAnimationFrame(animate);

      // Spin blades at high realistic speed
      rotorGroup.rotation.z += 0.08;

      // Slow counter-rotation of HUD rings
      hudRing1.rotation.z += 0.004;
      hudRing2.rotation.z -= 0.003;

      // Subtle breathing rotation if user is not actively dragging
      if (!isDragging) {
        engineGroup.rotation.y += 0.0015;
      }

      renderer.render(scene, camera);
    };
    animate();

    // 7. Handle Resize
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      container.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('resize', handleResize);
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [interactive]);

  return (
    <div className="relative w-full h-full min-h-[380px] flex items-center justify-center overflow-hidden">
      {/* Three.js Canvas Container */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Floating HUD Reticle Overlay */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="w-72 h-72 rounded-full border border-cyan-500/20 flex items-center justify-center animate-pulse">
          <div className="w-48 h-48 rounded-full border border-dashed border-cyan-400/30" />
        </div>
      </div>

      {/* Corner Telemetry HUD Labels */}
      <div className="pointer-events-none absolute top-3 left-4 text-xs font-mono text-cyan-400/80 bg-aerospace-900/60 px-2 py-1 rounded border border-cyan-500/20 backdrop-blur-sm">
        TURBOFAN HPC-DEGRADATION // MODEL FD001
      </div>
      <div className="pointer-events-none absolute bottom-3 right-4 text-xs font-mono text-slate-400 bg-aerospace-900/60 px-2 py-1 rounded border border-slate-700/50 backdrop-blur-sm">
        DRAG TO ROTATE 3D ENGINE
      </div>
    </div>
  );
};
