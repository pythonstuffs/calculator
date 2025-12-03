import React, { useRef, useEffect, useState } from 'react';
import { X, Circle, FlipHorizontal } from 'lucide-react';

interface SpyCameraProps {
  onCapture: (blob: Blob) => void;
  onClose: () => void;
}

const SpyCamera: React.FC<SpyCameraProps> = ({ onCapture, onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');

  useEffect(() => {
    const startCamera = async () => {
      try {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
        }
        const newStream = await navigator.mediaDevices.getUserMedia({ 
            video: { facingMode } 
        });
        setStream(newStream);
        if (videoRef.current) {
          videoRef.current.srcObject = newStream;
        }
      } catch (err) {
        console.error("Camera access denied or not available", err);
        // Handle error (maybe close or show message)
      }
    };

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [facingMode]);

  const handleCapture = async () => {
    if (!videoRef.current) return;

    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Flip if user facing
    if (facingMode === 'user') {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
    }

    ctx.drawImage(videoRef.current, 0, 0);
    
    canvas.toBlob((blob) => {
      if (blob) {
        onCapture(blob);
        onClose();
      }
    }, 'image/jpeg', 0.8);
  };

  const toggleCamera = () => {
    setFacingMode(prev => prev === 'user' ? 'environment' : 'user');
  };

  return (
    <div className="absolute inset-0 bg-black z-50 flex flex-col select-none" onContextMenu={(e) => e.preventDefault()}>
      <div className="absolute top-4 left-4 z-10">
        <button onClick={onClose} className="text-white p-2">
            <X className="w-8 h-8" />
        </button>
      </div>

      <div className="flex-1 relative flex items-center justify-center overflow-hidden bg-black">
        <video 
            ref={videoRef} 
            autoPlay 
            playsInline 
            className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
        />
      </div>

      <div className="h-32 bg-black/50 absolute bottom-0 w-full flex items-center justify-around p-4">
         <div className="w-12"></div> {/* Spacer */}
         <button 
            onClick={handleCapture}
            className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center hover:bg-white/20 transition"
         >
            <div className="w-16 h-16 bg-white rounded-full"></div>
         </button>
         <button onClick={toggleCamera} className="w-12 text-white">
            <FlipHorizontal className="w-8 h-8" />
         </button>
      </div>
    </div>
  );
};

export default SpyCamera;



