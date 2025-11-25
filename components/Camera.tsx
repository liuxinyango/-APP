import React, { useRef, useState, useEffect } from 'react';
import { Camera as CameraIcon, Upload, X } from 'lucide-react';

interface CameraProps {
  onCapture: (base64Image: string) => void;
  isProcessing: boolean;
}

const Camera: React.FC<CameraProps> = ({ onCapture, isProcessing }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string>('');
  const [useFrontCamera, setUseFrontCamera] = useState(false);

  const startCamera = async () => {
    try {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: useFrontCamera ? 'user' : 'environment',
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        }
      });
      setStream(newStream);
      if (videoRef.current) {
        videoRef.current.srcObject = newStream;
      }
      setError('');
    } catch (err) {
      console.error(err);
      setError('Could not access camera. Please allow permissions or upload a file.');
    }
  };

  useEffect(() => {
    startCamera();
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useFrontCamera]);

  const takePhoto = () => {
    if (!videoRef.current || !stream) return;

    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0);
      // Remove header for API processing usually, but here we want to keep it if we display it, 
      // but the API helper might expect raw base64 or with header.
      // The API helper identifyLandmark uses `mimeType: 'image/jpeg'`, so we should strip the data URL prefix usually 
      // OR let the helper handle it. Let's send the pure Base64 string.
      const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
      const base64 = dataUrl.split(',')[1]; 
      onCapture(base64);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        const base64 = result.split(',')[1];
        onCapture(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="relative w-full h-full bg-black flex flex-col items-center justify-center overflow-hidden rounded-3xl border border-slate-800 shadow-2xl">
      {error ? (
        <div className="text-center p-6 space-y-4">
          <p className="text-red-400">{error}</p>
          <label className="btn-secondary cursor-pointer inline-flex items-center gap-2 px-6 py-3 bg-slate-800 rounded-full hover:bg-slate-700 transition">
            <Upload size={20} />
            Upload Image
            <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
          </label>
        </div>
      ) : (
        <>
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="absolute inset-0 w-full h-full object-cover"
          />
          
          <div className="absolute bottom-8 left-0 right-0 flex justify-center items-center gap-8 z-20">
            <label className="cursor-pointer p-4 bg-slate-900/50 backdrop-blur-md rounded-full text-white hover:bg-slate-800/80 transition">
              <Upload size={24} />
              <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
            </label>

            <button
              onClick={takePhoto}
              disabled={isProcessing}
              className="w-20 h-20 bg-white rounded-full border-4 border-slate-300 shadow-lg flex items-center justify-center hover:scale-105 active:scale-95 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="w-16 h-16 bg-white border-2 border-slate-900 rounded-full" />
            </button>

            <button
              onClick={() => setUseFrontCamera(!useFrontCamera)}
              className="p-4 bg-slate-900/50 backdrop-blur-md rounded-full text-white hover:bg-slate-800/80 transition"
            >
              <CameraIcon size={24} />
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default Camera;