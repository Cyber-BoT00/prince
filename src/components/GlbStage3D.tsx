"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

interface GlbStage3DProps {
  modelUrl: string;
  className?: string;
  spinSpeed?: number;
  bobAmplitude?: number;
  scaleMultiplier?: number;
  cameraDistance?: number;
  goldenTint?: boolean;
}

export function GlbStage3D({
  modelUrl,
  className = "h-12 w-12",
  spinSpeed = 0.85,
  bobAmplitude = 0.12,
  scaleMultiplier = 1.65,
  cameraDistance = 3.1,
  goldenTint = false,
}: GlbStage3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    setFallbackMode(false);

    const width = Math.max(24, container.clientWidth);
    const height = Math.max(24, container.clientHeight);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0.1, cameraDistance);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setFallbackMode(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 1.25;

    container.innerHTML = "";
    const canvas = renderer.domElement;
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    container.appendChild(canvas);

    const ambient = new THREE.AmbientLight(0xfff3c4, 1.8);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffdf73, 2.8);
    keyLight.position.set(2.5, 4, 4);
    scene.add(keyLight);

    const warmFill = new THREE.DirectionalLight(0xffb703, 1.6);
    warmFill.position.set(-3, -1, 3);
    scene.add(warmFill);

    const pivot = new THREE.Group();
    scene.add(pivot);

    let mixer: THREE.AnimationMixer | null = null;

    const loader = new GLTFLoader();
    loader.load(
      modelUrl,
      (gltf: GLTF) => {
        if (disposed) return;
        const root = gltf.scene;

        if (goldenTint) {
          root.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const mesh = child as THREE.Mesh;
              const materials = Array.isArray(mesh.material)
                ? mesh.material
                : [mesh.material];

              for (const mat of materials) {
                if (!mat) continue;
                const stdMat = mat as THREE.MeshStandardMaterial;
                if (stdMat.color) {
                  stdMat.color.setHex(0xffc82c);
                }
                if ("metalness" in stdMat) {
                  stdMat.metalness = 0.72;
                }
                if ("roughness" in stdMat) {
                  stdMat.roughness = 0.24;
                }
                stdMat.needsUpdate = true;
              }
            }
          });
        }

        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const normalizedScale = scaleMultiplier / maxDim;
        root.scale.setScalar(normalizedScale);
        root.position.set(
          -center.x * normalizedScale,
          -center.y * normalizedScale,
          -center.z * normalizedScale
        );

        pivot.add(root);

        if (gltf.animations && gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(root);
          const action = mixer.clipAction(gltf.animations[0]);
          action.play();
        }
      },
      undefined,
      () => {
        if (!disposed) {
          setFallbackMode(true);
        }
      }
    );

    const handleResize = () => {
      if (!container || disposed) return;
      const nextW = Math.max(24, container.clientWidth);
      const nextH = Math.max(24, container.clientHeight);
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let frameId = 0;

    const animate = () => {
      if (disposed) return;
      frameId = requestAnimationFrame(animate);

      const delta = clock.getDelta();
      const elapsed = clock.getElapsedTime();

      if (mixer) {
        mixer.update(delta);
      }

      pivot.rotation.y += delta * spinSpeed;
      pivot.position.y = Math.sin(elapsed * 2.4) * bobAmplitude;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      envTex.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
    };
  }, [
    modelUrl,
    spinSpeed,
    bobAmplitude,
    scaleMultiplier,
    cameraDistance,
    goldenTint,
  ]);

  if (fallbackMode) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-full bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-600 font-black text-amber-950 shadow-[0_2px_0_#78350f] shrink-0 align-middle select-none ${className}`}
        aria-hidden="true"
      >
        ₹
      </span>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`inline-flex items-center justify-center shrink-0 align-middle select-none ${className}`}
    />
  );
}