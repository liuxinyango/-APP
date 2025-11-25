import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, MapPin, ExternalLink, RefreshCw, AlertCircle } from 'lucide-react';
import { LandmarkData, SearchResult } from '../types';

interface ResultOverlayProps {
  landmarkData: LandmarkData;
  searchResult: SearchResult;
  audioBuffer: AudioBuffer | null;
  onReset: () => void;
  base64Image: string;
}

const ResultOverlay: React.FC<ResultOverlayProps> = ({
  landmarkData,
  searchResult,
  audioBuffer,
  onReset,
  base64Image,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const startTimeRef = useRef<number>(0);
  const pausedAtRef = useRef<number>(0);

  // Initialize audio context
  useEffect(() => {
    if (audioBuffer) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return () => {
      stopAudio();
      audioContextRef.current?.close();
    };
  }, [audioBuffer]);

  // Auto-play audio when ready
  useEffect(() => {
    if (audioBuffer && !isPlaying) {
        // Optional: Auto-play
        // toggleAudio();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioBuffer]);

  const toggleAudio = () => {
    if (!audioContextRef.current || !audioBuffer) return;

    if (isPlaying) {
      stopAudio();
    } else {
      playAudio();
    }
  };

  const playAudio = () => {
    if (!audioContextRef.current || !audioBuffer) return;
    
    // Resume context if suspended
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }

    const source = audioContextRef.current.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioContextRef.current.destination);
    
    // Simple implementation: always restart from beginning for this demo to avoid complex pause/resume state with Web Audio API
    // Implementing pause/resume properly requires tracking time.
    source.start(0, pausedAtRef.current);
    startTimeRef.current = audioContextRef.current.currentTime - pausedAtRef.current;
    
    source.onended = () => {
      setIsPlaying(false);
      pausedAtRef.current = 0;
    };

    sourceNodeRef.current = source;
    setIsPlaying(true);
  };

  const stopAudio = () => {
    if (sourceNodeRef.current) {
      sourceNodeRef.current.stop();
      sourceNodeRef.current.disconnect();
      if (audioContextRef.current) {
         pausedAtRef.current = audioContextRef.current.currentTime - startTimeRef.current;
      }
      sourceNodeRef.current = null;
    }
    setIsPlaying(false);
  };

  return (
    <div className="absolute inset-0 z-30 flex flex-col">
      {/* Background Image with Blur */}
      <div 
        className="absolute inset-0 bg-cover bg-center z-0 transition-all duration-1000 ease-out"
        style={{ 
          backgroundImage: `url(data:image/jpeg;base64,${base64Image})`,
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent z-10" />
      </div>

      {/* Content */}
      <div className="relative z-20 flex flex-col h-full p-6 pt-12 overflow-y-auto no-scrollbar">
        
        {/* Top Controls */}
        <div className="flex justify-between items-start mb-8">
          <button 
            onClick={onReset}
            className="bg-white/10 backdrop-blur-md p-3 rounded-full hover:bg-white/20 transition border border-white/10"
          >
            <RefreshCw className="text-white" size={20} />
          </button>
          
          {audioBuffer && (
            <button 
              onClick={toggleAudio}
              className={`p-3 rounded-full transition flex items-center gap-2 border ${isPlaying ? 'bg-rose-500 border-rose-400 text-white' : 'bg-white/10 backdrop-blur-md border-white/10 text-white hover:bg-white/20'}`}
            >
              {isPlaying ? <Volume2 size={20} /> : <VolumeX size={20} />}
              <span className="text-sm font-medium">{isPlaying ? 'Playing' : 'Listen'}</span>
            </button>
          )}
        </div>

        <div className="mt-auto space-y-6 pb-8">
          {/* Landmark Title */}
          <div className="space-y-2">
             <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-500/80 backdrop-blur-sm rounded-lg text-xs font-bold uppercase tracking-wider text-white mb-2">
                <MapPin size={12} />
                Detected
             </div>
             <h1 className="text-4xl font-black text-white leading-tight drop-shadow-xl">
               {landmarkData.name}
             </h1>
          </div>

          {/* Info Card */}
          <div className="glass-panel rounded-2xl p-6 text-slate-100 shadow-xl border-t border-white/20">
             <p className="text-lg leading-relaxed font-light opacity-90">
               {searchResult.description}
             </p>

             {searchResult.sources.length > 0 && (
               <div className="mt-6 pt-4 border-t border-white/10">
                 <h3 className="text-xs uppercase tracking-widest text-slate-400 mb-3">Sources</h3>
                 <div className="flex flex-wrap gap-2">
                   {searchResult.sources.map((source, idx) => (
                     <a 
                       key={idx} 
                       href={source.uri} 
                       target="_blank" 
                       rel="noreferrer"
                       className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 rounded-lg text-xs text-blue-300 transition border border-white/5"
                     >
                       <span className="truncate max-w-[150px]">{source.title}</span>
                       <ExternalLink size={10} />
                     </a>
                   ))}
                 </div>
               </div>
             )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResultOverlay;