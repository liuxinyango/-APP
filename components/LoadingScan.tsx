import React from 'react';
import { Loader2, Search, BrainCircuit, Mic } from 'lucide-react';
import { AppState } from '../types';

interface LoadingScanProps {
  state: AppState;
  base64Image: string;
}

const LoadingScan: React.FC<LoadingScanProps> = ({ state, base64Image }) => {
  const getMessage = () => {
    switch (state) {
      case AppState.ANALYZING_IMAGE:
        return { text: 'Identifying Landmark...', icon: BrainCircuit };
      case AppState.SEARCHING_INFO:
        return { text: 'Searching History...', icon: Search };
      case AppState.GENERATING_AUDIO:
        return { text: 'Creating Narration...', icon: Mic };
      default:
        return { text: 'Processing...', icon: Loader2 };
    }
  };

  const { text, icon: Icon } = getMessage();

  return (
    <div className="absolute inset-0 z-40 bg-slate-950 flex flex-col items-center justify-center">
        {/* Background blurred image */}
        <div 
        className="absolute inset-0 bg-cover bg-center z-0 opacity-20 blur-xl scale-110"
        style={{ 
          backgroundImage: `url(data:image/jpeg;base64,${base64Image})`,
        }}
      />
      
      <div className="relative z-10 flex flex-col items-center gap-6">
        <div className="relative">
            <div className="absolute inset-0 bg-blue-500 blur-xl opacity-20 animate-pulse rounded-full"></div>
            <div className="w-20 h-20 bg-slate-900 border border-slate-700 rounded-2xl flex items-center justify-center shadow-2xl relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-tr from-blue-500/10 to-purple-500/10"></div>
                <Icon size={40} className="text-blue-400 animate-pulse" />
            </div>
        </div>
        
        <div className="space-y-2 text-center">
            <h2 className="text-2xl font-bold text-white tracking-tight">{text}</h2>
            <div className="flex gap-1 justify-center">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default LoadingScan;