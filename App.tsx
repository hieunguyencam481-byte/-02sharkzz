import * as THREE from 'three';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, OrbitControls, Stars } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { LuxuryTree } from './components/Tree';
import { TreeState } from './types';
import { getChristmasBlessing, analyzeHandGesture } from './services/geminiService';

// --- UI Components ---

const BlessingCard = ({ blessing, onClose }: { blessing: string; onClose: () => void }) => (
  <div className="absolute inset-0 flex items-center justify-center bg-black/60 z-50 animate-fade-in px-4">
    <div className="relative bg-[#ffe4e1] text-black p-8 rounded-[2rem] max-w-md w-full shadow-[0_0_50px_rgba(255,228,225,0.4)] transform transition-all scale-100 border border-white/50 text-center">
      <h2 className="serif text-3xl mb-4 italic text-[#d4af37]">Season's Greetings</h2>
      <p className="font-serif text-xl leading-relaxed mb-8">{blessing}</p>
      <button 
        onClick={onClose}
        className="px-6 py-2 rounded-full border border-black/20 hover:bg-black/5 transition-colors uppercase tracking-widest text-xs"
      >
        Close
      </button>
    </div>
  </div>
);

const ControlsUI = ({ onGetBlessing, gestureStatus }: { onGetBlessing: () => void, gestureStatus: string }) => (
  <div className="absolute bottom-8 left-0 right-0 flex flex-col items-center justify-center gap-4 z-40 pointer-events-none">
    <div className="pointer-events-auto flex flex-col items-center gap-2">
       <button 
        onClick={onGetBlessing}
        className="group relative px-8 py-3 bg-[#ffe4e1] text-black rounded-full font-serif italic text-lg shadow-lg hover:shadow-[0_0_20px_rgba(255,228,225,0.6)] transition-all active:scale-95"
      >
        <span className="relative z-10">Receive Blessing</span>
        <div className="absolute inset-0 rounded-full bg-white opacity-0 group-hover:opacity-30 transition-opacity"></div>
      </button>
      <div className="text-white/30 text-xs uppercase tracking-widest bg-black/20 px-3 py-1 rounded-full backdrop-blur-sm">
         Gesture: {gestureStatus}
      </div>
    </div>
  </div>
);

// --- Main App ---

export default function App() {
  const [treeState, setTreeState] = useState<TreeState>(TreeState.FORMED);
  const [blessing, setBlessing] = useState<string | null>(null);
  const [loadingBlessing, setLoadingBlessing] = useState(false);
  const [gestureStatus, setGestureStatus] = useState<string>("Waiting...");
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // --- Webcam & Gesture Logic ---
  useEffect(() => {
    // Setup Webcam
    const setupCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { width: 320, height: 240, facingMode: "user" } 
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
      } catch (err) {
        console.error("Camera access denied or missing:", err);
        setGestureStatus("Camera Disabled");
      }
    };
    setupCamera();
  }, []);

  useEffect(() => {
    // Analyze Loop
    const interval = setInterval(async () => {
      if (!videoRef.current || !canvasRef.current) return;
      if (videoRef.current.readyState !== 4) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Draw video frame to canvas
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const base64 = canvas.toDataURL('image/jpeg', 0.5);

      setGestureStatus("Analyzing...");
      const result = await analyzeHandGesture(base64);
      
      if (result.state === 'OPEN') {
        setTreeState(TreeState.CHAOS);
        setGestureStatus("OPEN (Unleash)");
      } else if (result.state === 'CLOSED') {
        setTreeState(TreeState.FORMED);
        setGestureStatus("CLOSED (Form)");
      } else {
        setGestureStatus("...");
      }

    }, 1500); // Check every 1.5s to avoid rate limits and flickering

    return () => clearInterval(interval);
  }, []);


  const handleGetBlessing = async () => {
    setLoadingBlessing(true);
    const text = await getChristmasBlessing();
    setBlessing(text);
    setLoadingBlessing(false);
  };

  return (
    <div className="relative w-full h-screen bg-[#050505]">
      {/* Hidden processing elements */}
      <video ref={videoRef} className="hidden" playsInline muted width="320" height="240" />
      <canvas ref={canvasRef} className="hidden" width="320" height="240" />

      {/* 3D Scene */}
      <Canvas 
        camera={{ position: [0, 4, 20], fov: 45 }}
        gl={{ antialias: false, toneMapping: THREE.ReinhardToneMapping, toneMappingExposure: 1.5 }}
        dpr={[1, 2]} // Optimization
      >
        <color attach="background" args={['#020505']} />
        
        {/* Cinematic Lighting */}
        <ambientLight intensity={0.2} color="#001a0f" />
        <spotLight position={[10, 20, 10]} angle={0.3} penumbra={1} intensity={2} color="#e0f0ff" castShadow />
        <pointLight position={[-5, 5, 5]} intensity={1} color="#ff3333" distance={10} />
        
        <Environment preset="lobby" backgroundBlurriness={1} />
        <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />

        <LuxuryTree treeState={treeState} />

        {/* Post Processing */}
        <EffectComposer enableNormalPass={false}>
          <Bloom 
            luminanceThreshold={0.8} 
            mipmapBlur 
            intensity={1.2} 
            radius={0.4}
          />
          <Vignette eskil={false} offset={0.1} darkness={0.5} />
        </EffectComposer>

        {/* View Control */}
        <OrbitControls 
          enablePan={false} 
          enableZoom={true} 
          minDistance={10} 
          maxDistance={40} 
          maxPolarAngle={Math.PI / 1.6}
          autoRotate={treeState === TreeState.FORMED} // Rotate slowly when formed
          autoRotateSpeed={0.5}
        />
      </Canvas>

      {/* UI Overlay */}
      <ControlsUI onGetBlessing={handleGetBlessing} gestureStatus={gestureStatus} />
      
      {/* Dialogs */}
      {blessing && (
        <BlessingCard blessing={blessing} onClose={() => setBlessing(null)} />
      )}
      
      {loadingBlessing && (
         <div className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none">
            <div className="animate-pulse text-[#ffe4e1] font-serif italic text-2xl tracking-widest">
              Consulting the stars...
            </div>
         </div>
      )}
    </div>
  );
}