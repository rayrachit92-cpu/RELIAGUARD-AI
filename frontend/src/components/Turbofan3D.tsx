import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface Turbofan3DProps { integrityScore?: number; highlightSensor?: string | null; interactive?: boolean; }

function EngineFallback() {
  return <div className="absolute inset-0 grid place-items-center" aria-label="Turbofan engine visualization fallback">
    <svg viewBox="0 0 560 330" className="h-full w-full max-w-2xl" role="img" aria-label="Technical turbofan engine illustration">
      <defs><linearGradient id="metal" x2="0" y2="1"><stop stopColor="#e2e8f0"/><stop offset=".5" stopColor="#64748b"/><stop offset="1" stopColor="#cbd5e1"/></linearGradient><radialGradient id="fan"><stop stopColor="#0f2437"/><stop offset=".72" stopColor="#475569"/><stop offset=".78" stopColor="#22d3ee"/><stop offset=".82" stopColor="#0e7490"/><stop offset=".9" stopColor="#94a3b8"/></radialGradient></defs>
      <ellipse cx="220" cy="165" rx="145" ry="115" fill="none" stroke="#0891b2" strokeOpacity=".45"/><ellipse cx="220" cy="165" rx="158" ry="126" fill="none" stroke="#38bdf8" strokeOpacity=".2" strokeDasharray="4 7"/>
      <path d="M220 62h214l45 25v156l-45 25H220z" fill="url(#metal)" stroke="#94a3b8"/><path d="M285 85h125v160H285z" fill="#1e293b" stroke="#cbd5e1"/><path d="M410 100h25v130h-25z" fill="#0f172a" stroke="#94a3b8"/>
      <ellipse cx="220" cy="165" rx="82" ry="101" fill="url(#fan)" stroke="#cbd5e1" strokeWidth="5"/>{Array.from({length:18},(_,i)=>{const a=i*Math.PI*2/18;return <path key={i} d={`M220 165 L${220+Math.cos(a)*68} ${165+Math.sin(a)*84} Q${220+Math.cos(a+.15)*39} ${165+Math.sin(a+.15)*48} 220 165`} fill="#dbeafe" stroke="#475569" strokeWidth="1"/>})}<circle cx="220" cy="165" r="19" fill="#64748b" stroke="#e2e8f0" strokeWidth="3"/>
    </svg>
  </div>;
}

export const Turbofan3D: React.FC<Turbofan3DProps> = ({ integrityScore = 0.95, interactive = true }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch { setWebglFailed(true); return; }
    setWebglFailed(false);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 200);
    const cameraTarget = new THREE.Vector3();
    const scoreColor = integrityScore >= .85 ? 0x22d3ee : integrityScore >= .5 ? 0xfbbf24 : 0xfb7185;
    const ambient = new THREE.HemisphereLight(0xc8e9ff, 0x101c2d, 2.2); scene.add(ambient);
    const key = new THREE.DirectionalLight(0xffffff, 3.4); key.position.set(8, 12, 14); scene.add(key);
    const rimLight = new THREE.DirectionalLight(0x21c9f3, 2.8); rimLight.position.set(-12, -3, -8); scene.add(rimLight);
    const engine = new THREE.Group(); scene.add(engine);
    const model = new THREE.Group(); engine.add(model);
    const rotor = new THREE.Group(); model.add(rotor);
    const metal = new THREE.MeshStandardMaterial({ color: 0xb9c5d2, metalness: .9, roughness: .26 });
    const brightMetal = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: .92, roughness: .19 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x344255, metalness: .82, roughness: .32, side: THREE.DoubleSide });
    const ringMat = new THREE.MeshBasicMaterial({ color: scoreColor, transparent: true, opacity: .38, side: THREE.DoubleSide });
    const objects: THREE.Object3D[] = [];
    const add = <T extends THREE.Object3D>(object: T, parent: THREE.Group = model): T => { parent.add(object); objects.push(object); return object; };
    const cyl = (rTop: number, rBottom: number, length: number, z: number, mat: THREE.Material, radial = 64, open = false) => {
      const geometry = new THREE.CylinderGeometry(rTop, rBottom, length, radial, 1, open); geometry.rotateX(Math.PI / 2);
      const mesh = new THREE.Mesh(geometry, mat); mesh.position.z = z; return add(mesh);
    };
    // Nacelle, fan case, core casing and exhaust shell.
    cyl(4.8, 4.8, 8.2, -1.2, darkMetal, 72, true);
    cyl(5.15, 4.8, 2.5, 2.7, metal, 72, true);
    cyl(3.25, 4.15, 6.6, -1.0, metal, 64, true);
    cyl(2.8, 3.3, 4.3, -6.1, darkMetal, 64, true);
    cyl(3.0, 3.2, .28, -8.2, brightMetal, 64, true);
    cyl(.45, .45, 13, -1.4, darkMetal, 32, false);
    // Subtle longitudinal nacelle panels and structural bands.
    for (let z of [3.3, 1.5, -.4, -2.3, -4.2, -6.1]) {
      const radius = z > 2 ? 4.98 : z < -4 ? 3.12 : 4.12;
      const band = new THREE.Mesh(new THREE.TorusGeometry(radius, .075, 8, 72), brightMetal); band.position.z = z; add(band);
    }
    for (let i=0;i<12;i++) { const a=i*Math.PI/6; const rail=new THREE.Mesh(new THREE.BoxGeometry(.055, .12, 7.3), darkMetal); rail.position.set(Math.cos(a)*4.82,Math.sin(a)*4.82,-1.15); add(rail); }
    // Compressor and turbine stages: alternating stator and rotor blade rows.
    const stage = (z: number, radius: number, count: number, parent: THREE.Group, material: THREE.Material, chord: number) => {
      const hub = new THREE.Mesh(new THREE.TorusGeometry(radius, .10, 8, 64), brightMetal); hub.position.z=z; add(hub,parent);
      for (let i=0;i<count;i++) {
        const a=i*Math.PI*2/count; const blade=new THREE.Mesh(new THREE.BoxGeometry(chord, .12, .42), material);
        blade.position.set(Math.cos(a)*radius*.82,Math.sin(a)*radius*.82,z); blade.rotation.z=a+.18; blade.rotation.y=.22; add(blade,parent);
      }
    };
    for(let i=0;i<5;i++){const g=new THREE.Group();add(g,rotor);stage(1.4-i*1.05,3.55-i*.34,24-i*2,g,i%2?metal:brightMetal,.85);}
    for(let i=0;i<3;i++){const g=new THREE.Group();add(g,rotor);stage(-4.6-i*.85,2.55-i*.28,20-i*2,g,i%2?metal:brightMetal,.72);}
    // Large swept fan blades at the inlet, built from tapered curved segments.
    const fanRing = new THREE.Mesh(new THREE.TorusGeometry(4.82,.22,16,96),brightMetal); fanRing.position.z=4.05; add(fanRing);
    for(let i=0;i<24;i++){
      const a=i*Math.PI*2/24; const blade=new THREE.Group(); blade.position.set(0,0,4.02); blade.rotation.z=a; add(blade,rotor);
      const root=new THREE.Mesh(new THREE.BoxGeometry(.52,.34,.48),metal); root.position.set(2.35,0,0); add(root,blade);
      const foil=new THREE.Mesh(new THREE.BoxGeometry(2.2,.29,.36),brightMetal); foil.position.set(3.45,.12,.02); foil.rotation.z=.25; foil.rotation.y=.20; add(foil,blade);
      const tip=new THREE.Mesh(new THREE.BoxGeometry(.58,.24,.3),metal); tip.position.set(4.37,.34,0); tip.rotation.z=.34; add(tip,blade);
    }
    const spinnerGeo=new THREE.ConeGeometry(1.2,2.7,48); spinnerGeo.rotateX(-Math.PI/2); const spinner=new THREE.Mesh(spinnerGeo,brightMetal); spinner.position.z=5.05; add(spinner,rotor);
    // Cyan engineering rings around the inlet and body.
    const hud = new THREE.Group(); add(hud);
    for(const [radius,opacity] of [[5.55,.5],[6.05,.23],[4.95,.18]] as const){const r=new THREE.Mesh(new THREE.TorusGeometry(radius,.025,6,128),new THREE.MeshBasicMaterial({color:scoreColor,transparent:true,opacity}));r.position.z=4.15;add(r,hud);}
    for(let i=0;i<8;i++){const a=i*Math.PI/4;const tick=new THREE.Mesh(new THREE.BoxGeometry(.09,.62,.06),ringMat);tick.position.set(Math.cos(a)*5.8,Math.sin(a)*5.8,4.15);tick.rotation.z=a;add(tick,hud);}
    // Center the engine content about the independent rotation pivot. The
    // inlet HUD is excluded from the bounds so it cannot bias the engine's
    // true casing/fan/exhaust center.
    model.remove(hud);
    model.updateMatrixWorld(true);
    const modelBounds = new THREE.Box3().setFromObject(model);
    const modelCenter = modelBounds.getCenter(new THREE.Vector3());
    model.position.sub(modelCenter);
    model.add(hud);
    // Keep the inlet nearly face-on so the long engine axis stays in depth,
    // rather than projecting the fuselage outside the stationary ring.
    engine.rotation.set(.16,-.42,-.03);
    engine.updateMatrixWorld(true);
    // Cache the engine's mesh bounds in pivot-local coordinates. The inlet
    // HUD is excluded so it cannot pull the pivot or camera target forward.
    const savedRotation = engine.rotation.clone();
    engine.rotation.set(0,0,0);
    engine.updateMatrixWorld(true);
    const modelPoints: THREE.Vector3[] = [];
    model.remove(hud);
    model.updateMatrixWorld(true);
    model.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      const positions = node.geometry.getAttribute('position');
      for (let i=0;i<positions.count;i++) {
        modelPoints.push(new THREE.Vector3(positions.getX(i),positions.getY(i),positions.getZ(i)).applyMatrix4(node.matrixWorld));
      }
    });
    model.add(hud);
    engine.rotation.copy(savedRotation);
    const grid = new THREE.GridHelper(26,26,0x0b6680,0x0b3e56); grid.position.y=-6.2; grid.rotation.x=Math.PI/2; (grid.material as THREE.Material).transparent=true; (grid.material as THREE.Material).opacity=.14; scene.add(grid);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,1.5)); renderer.setClearColor(0x000000,0); renderer.outputColorSpace=THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);
    let dragging=false, lastX=0,lastY=0, targetX=engine.rotation.x,targetY=engine.rotation.y, zoomFactor=1, fitDistance=20, circleDiameter=280, frame=0;
    const resize=()=>{
      const w=Math.max(1,container.clientWidth),h=Math.max(1,container.clientHeight);
      renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
      // Matches the fixed overlay circle's existing responsive CSS diameter.
      circleDiameter=Math.min(h*.88,360);
      engine.position.set(0,0,0);
      fitDistance=calculateFitDistance(h);
      centerProjectedModel(fitDistance,h);
      fitDistance=calculateFitDistance(h);
      camera.position.set(0,fitDistance*.10,fitDistance);
      camera.lookAt(cameraTarget);
    };
    const calculateFitDistance=(viewportHeight:number)=>{
      // Fit actual mesh vertices, not the corners of each mesh's rectangular
      // bounds. Box corners overestimate round compressor and nacelle parts,
      // which made the engine render substantially smaller than the circle.
      const elevation=Math.atan(.10),sinElevation=Math.sin(elevation),cosElevation=Math.cos(elevation);
      const halfFov=THREE.MathUtils.degToRad(camera.fov/2);
      const pixelsPerRadian=viewportHeight/(2*Math.tan(halfFov));
      // The mesh envelope includes partially occluded rear-stage geometry.
      // A 42% radial target yields a visible silhouette near 70% of the circle
      // while leaving room for the full model and a bounded zoom-in.
      const targetRadiusPixels=circleDiameter*.42;
      const q=engine.quaternion,qx=q.x,qy=q.y,qz=q.z,qw=q.w;
      let requiredDistance=12;
      for(const point of modelPoints){
        const x=point.x,y=point.y,z=point.z;
        const tx=2*(qy*z-qz*y),ty=2*(qz*x-qx*z),tz=2*(qx*y-qy*x);
        const rx=x+qw*tx+(qy*tz-qz*ty);
        const ry=y+qw*ty+(qz*tx-qx*tz);
        const rz=z+qw*tz+(qx*ty-qy*tx);
        const screenX=rx+engine.position.x;
        const screenY=(ry+engine.position.y)*cosElevation-(rz+engine.position.z)*sinElevation;
        const depth=(ry+engine.position.y)*sinElevation+(rz+engine.position.z)*cosElevation;
        const radialExtent=Math.hypot(screenX,screenY);
        requiredDistance=Math.max(requiredDistance,depth+radialExtent*pixelsPerRadian/targetRadiusPixels*1.02);
      }
      return Math.max(12,requiredDistance);
    };
    const centerProjectedModel=(cameraZ:number,viewportHeight:number)=>{
      // Perspective makes the projected silhouette's center differ slightly
      // from the 3D AABB center. Keep that visual center on the stationary ring
      // while preserving the engine group's independent rotation pivot.
      const elevation=Math.atan(.10),sinElevation=Math.sin(elevation),cosElevation=Math.cos(elevation);
      const halfFov=THREE.MathUtils.degToRad(camera.fov/2);
      const pixelsPerRadian=viewportHeight/(2*Math.tan(halfFov));
      const cameraDistance=cameraZ*Math.sqrt(1.01);
      const q=engine.quaternion,qx=q.x,qy=q.y,qz=q.z,qw=q.w;
      for(let pass=0;pass<2;pass++){
        let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,depthSum=0;
        for(const point of modelPoints){
          const x=point.x,y=point.y,z=point.z;
          const tx=2*(qy*z-qz*y),ty=2*(qz*x-qx*z),tz=2*(qx*y-qy*x);
          const rx=x+qw*tx+(qy*tz-qz*ty)+engine.position.x;
          const ry=y+qw*ty+(qz*tx-qx*tz)+engine.position.y;
          const rz=z+qw*tz+(qx*ty-qy*tx)+engine.position.z;
          const screenY=ry*cosElevation-rz*sinElevation;
          const depth=ry*sinElevation+rz*cosElevation;
          const cameraDepth=Math.max(cameraDistance-depth,1);
          const px=pixelsPerRadian*rx/cameraDepth,py=pixelsPerRadian*screenY/cameraDepth;
          minX=Math.min(minX,px);maxX=Math.max(maxX,px);minY=Math.min(minY,py);maxY=Math.max(maxY,py);depthSum+=depth;
        }
        const centerX=(minX+maxX)/2,centerY=(minY+maxY)/2;
        const meanDepth=depthSum/Math.max(modelPoints.length,1);
        const worldPerPixel=(cameraDistance-meanDepth)/pixelsPerRadian;
        const shiftX=-centerX*worldPerPixel,shiftY=-centerY*worldPerPixel;
        engine.position.x+=shiftX;
        engine.position.y+=shiftY*cosElevation;
        engine.position.z-=shiftY*sinElevation;
      }
    };
    const pointerDown=(e:PointerEvent)=>{if(!interactive)return;dragging=true;lastX=e.clientX;lastY=e.clientY;container.setPointerCapture?.(e.pointerId);};
    const pointerMove=(e:PointerEvent)=>{if(!dragging)return;targetY+=(e.clientX-lastX)*.009;targetX=THREE.MathUtils.clamp(targetX+(e.clientY-lastY)*.007,-.95,.95);lastX=e.clientX;lastY=e.clientY;};
    const pointerUp=()=>{dragging=false;};
    const wheel=(e:WheelEvent)=>{if(interactive){e.preventDefault();zoomFactor=THREE.MathUtils.clamp(zoomFactor*Math.exp(e.deltaY*.001),.93,1.25);}};
    container.addEventListener('pointerdown',pointerDown);container.addEventListener('pointermove',pointerMove);container.addEventListener('pointerup',pointerUp);container.addEventListener('pointercancel',pointerUp);container.addEventListener('wheel',wheel,{passive:false});
    const observer=new ResizeObserver(resize);observer.observe(container);resize();
    const cameraPosition=new THREE.Vector3();
    const animate=()=>{frame=requestAnimationFrame(animate);if(!dragging){targetY+=.00055;rotor.rotation.z+=.012;}engine.rotation.y+=(targetY-engine.rotation.y)*.07;engine.rotation.x+=(targetX-engine.rotation.x)*.07;const viewportHeight=container.clientHeight||1;fitDistance=calculateFitDistance(viewportHeight);if(dragging||frame%4===0){centerProjectedModel(fitDistance*zoomFactor,viewportHeight);fitDistance=calculateFitDistance(viewportHeight);}const desiredDistance=fitDistance*zoomFactor;cameraPosition.set(0,desiredDistance*.10,desiredDistance);camera.position.lerp(cameraPosition,.08);camera.lookAt(cameraTarget);renderer.render(scene,camera);};animate();
    return ()=>{cancelAnimationFrame(frame);observer.disconnect();container.removeEventListener('pointerdown',pointerDown);container.removeEventListener('pointermove',pointerMove);container.removeEventListener('pointerup',pointerUp);container.removeEventListener('pointercancel',pointerUp);container.removeEventListener('wheel',wheel);if(container.contains(renderer.domElement))container.removeChild(renderer.domElement);scene.traverse(obj=>{if(obj instanceof THREE.Mesh){obj.geometry.dispose();const mats=Array.isArray(obj.material)?obj.material:[obj.material];mats.forEach(m=>m.dispose());}});renderer.dispose();};
  },[integrityScore,interactive]);

  return <div className="relative h-full min-h-[320px] w-full overflow-hidden touch-none">
    <div ref={mountRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />
    {webglFailed&&<EngineFallback/>}
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center"><div className="h-[min(88%,360px)] aspect-square rounded-full border border-cyan-400/20"><div className="m-5 h-[calc(100%-2.5rem)] rounded-full border border-dashed border-cyan-300/20"/></div></div>
    <div className="pointer-events-none absolute left-2 top-2 rounded border border-cyan-500/20 bg-[#071321]/75 px-2 py-1 font-mono text-[10px] text-cyan-300 sm:left-4 sm:top-3 sm:text-xs">TURBOFAN HPC-DEGRADATION // MODEL FD001</div>
    <div className="pointer-events-none absolute bottom-2 right-2 rounded border border-slate-700/60 bg-[#071321]/75 px-2 py-1 font-mono text-[10px] text-slate-300 sm:bottom-3 sm:right-4 sm:text-xs">DRAG TO ROTATE · SCROLL TO ZOOM</div>
  </div>;
};
