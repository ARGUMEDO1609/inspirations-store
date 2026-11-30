import React, { useRef, useEffect, useMemo } from 'react';
import { Canvas, extend, useLoader } from '@react-three/fiber';
import { Environment } from '@react-three/drei';
import * as THREE from 'three';
import { AMFLoader } from 'three/addons/loaders/AMFLoader.js';
import { ColladaLoader } from 'three/addons/loaders/ColladaLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { PLYLoader } from 'three/addons/loaders/PLYLoader.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { TDSLoader } from 'three/addons/loaders/TDSLoader.js';
import { ThreeMFLoader } from 'three/addons/loaders/3MFLoader.js';
import { USDLoader } from 'three/addons/loaders/USDLoader.js';

extend({ THREE });

const MODEL_LOADERS = {
  glb: GLTFLoader,
  gltf: GLTFLoader,
  obj: OBJLoader,
  fbx: FBXLoader,
  stl: STLLoader,
  ply: PLYLoader,
  dae: ColladaLoader,
  '3ds': TDSLoader,
  '3mf': ThreeMFLoader,
  amf: AMFLoader,
  usd: USDLoader,
  usda: USDLoader,
  usdc: USDLoader,
  usdz: USDLoader
};

function getModelExtension(url) {
  const path = url.split(/[?#]/, 1)[0];
  return path.split('.').pop()?.toLowerCase();
}

function Model({ url, rotation = [0, 0, 0], scale = 1 }) {
  const group = useRef();
  const extension = getModelExtension(url);
  const Loader = MODEL_LOADERS[extension];

  if (!Loader) {
    throw new Error(`Formato 3D no compatible: .${extension || 'desconocido'}`);
  }

  const loadedModel = useLoader(Loader, url);
  const scene = loadedModel.scene || loadedModel.scenes?.[0] || loadedModel;
  const object = useMemo(() => {
    let modelObject = scene;
    if (scene.isBufferGeometry) {
      if (!scene.attributes.normal) scene.computeVertexNormals();
      modelObject = new THREE.Mesh(
        scene,
        new THREE.MeshStandardMaterial({ color: '#c8b9a4', metalness: 0.15, roughness: 0.7 })
      );
    }

    if (!['glb', 'gltf'].includes(extension) && modelObject.isObject3D) {
      modelObject.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(modelObject);
      const size = bounds.getSize(new THREE.Vector3());
      const largestDimension = Math.max(size.x, size.y, size.z);

      if (largestDimension > 0) {
        modelObject.position.sub(bounds.getCenter(new THREE.Vector3()));
        modelObject.scale.multiplyScalar(2 / largestDimension);
      }
    }

    return modelObject;
  }, [scene, extension]);

  useEffect(() => {
    if (!object.traverse) return;

    object.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.material) {
          child.material.metalness = Math.min(child.material.metalness || 0, 0.3);
          child.material.roughness = Math.max(child.material.roughness || 1, 0.7);
        }
      }
    });
  }, [object]);

  return (
    <group ref={group} rotation={rotation} scale={scale}>
      <primitive object={object} />
    </group>
  );
}

function ModelWrapper({ url, rotation, scale }) {
  return (
    <>
      <Environment preset="studio" background={false} />
      <Model url={url} rotation={rotation} scale={scale} />
    </>
  );
}

export default function Product3DViewer({ 
  modelUrl, 
  fallbackImage, 
  className = '', 
  rotation = [0, -0.3, 0], 
  scale = 1 
}) {
  const [mounted, setMounted] = React.useState(false);
  const canvasRef = useRef(null);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className={`${className} glass-panel flex items-center justify-center relative overflow-hidden rounded-[2.1rem]`}>
        {fallbackImage && (
          <img 
            src={fallbackImage} 
            alt="" 
            className="absolute inset-0 w-full h-full object-cover opacity-30"
          />
        )}
        <div className="flex items-center justify-center z-10 p-8">
          <div className="text-center text-[var(--text-muted)]">
            <div className="h-12 w-12 animate-spin border-4 border-[var(--accent)] border-t-transparent rounded-full mx-auto mb-4" />
            <p className="text-sm">Cargando modelo 3D...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`${className} glass-panel relative overflow-hidden rounded-[2.1rem]`} ref={canvasRef}>
      <Canvas
        camera={{ position: [0, 0.5, 3], fov: 40 }}
        gl={{ 
          antialias: true, 
          alpha: true,
          preserveDrawingBuffer: true 
        }}
        shadows
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
        }}
      >
        <ModelWrapper 
          url={modelUrl} 
          rotation={rotation} 
          scale={scale} 
        />
      </Canvas>
      <div className="absolute bottom-4 left-4 right-4 flex justify-center gap-2 pointer-events-none">
        <div className="glass-panel px-3 py-1 rounded-full text-xs text-[var(--text-muted)] justify-self-center pointer-events-auto">
          Arrastra para rotar • Scroll para zoom
        </div>
      </div>
    </div>
  );
}
