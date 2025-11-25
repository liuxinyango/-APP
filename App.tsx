import React, { useState } from 'react';
import Camera from './components/Camera';
import ResultOverlay from './components/ResultOverlay';
import LoadingScan from './components/LoadingScan';
import { identifyLandmark, fetchLandmarkDetails, generateNarration } from './services/gemini';
import { AppState, LandmarkData, SearchResult } from './types';
import { Compass } from 'lucide-react';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [capturedImage, setCapturedImage] = useState<string>('');
  const [landmarkData, setLandmarkData] = useState<LandmarkData | null>(null);
  const [searchResult, setSearchResult] = useState<SearchResult | null>(null);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const handleCapture = async (base64: string) => {
    setCapturedImage(base64);
    setAppState(AppState.ANALYZING_IMAGE);
    setErrorMessage('');

    try {
      // Step 1: Vision
      const data = await identifyLandmark(base64);
      setLandmarkData(data);
      console.log("Identified:", data);

      // Step 2: Search Grounding
      setAppState(AppState.SEARCHING_INFO);
      const details = await fetchLandmarkDetails(data.name, data.visualSummary);
      setSearchResult(details);
      console.log("Details:", details);

      // Step 3: TTS
      setAppState(AppState.GENERATING_AUDIO);
      // We generate audio from the description found in search
      if (details.description) {
         // Create a slightly shortened version for TTS if it's too long, or use full.
         // Let's use the first 500 chars roughly to avoid overly long generation wait
         const ttsText = details.description.length > 600 
            ? details.description.substring(0, 600) + "..." 
            : details.description;
            
         const audio = await generateNarration(ttsText);
         setAudioBuffer(audio);
      }

      setAppState(AppState.SHOWING_RESULT);

    } catch (error) {
      console.error("Workflow failed", error);
      setErrorMessage("Failed to analyze the location. Please try again.");
      setAppState(AppState.ERROR);
    }
  };

  const handleReset = () => {
    setAppState(AppState.IDLE);
    setCapturedImage('');
    setLandmarkData(null);
    setSearchResult(null);
    setAudioBuffer(null);
    setErrorMessage('');
  };

  return (
    <div className="w-full h-screen bg-slate-950 flex justify-center items-center p-4">
      <div className="w-full max-w-md h-full max-h-[900px] relative rounded-3xl overflow-hidden shadow-2xl border border-slate-800 bg-black">
        
        {/* Header (Only visible on Idle usually, or overlays) */}
        {appState === AppState.IDLE && (
          <div className="absolute top-0 left-0 right-0 z-20 p-6 flex justify-between items-center bg-gradient-to-b from-black/80 to-transparent">
            <div className="flex items-center gap-2 text-white">
              <Compass className="text-blue-400" />
              <span className="font-bold text-lg tracking-wide">LensScout AR</span>
            </div>
            <div className="text-xs font-mono text-slate-400 border border-slate-700 px-2 py-1 rounded bg-black/50">
                v1.0
            </div>
          </div>
        )}

        {/* Main Content Area */}
        {appState === AppState.IDLE && (
           <Camera onCapture={handleCapture} isProcessing={false} />
        )}

        {appState === AppState.ERROR && (
           <div className="absolute inset-0 bg-slate-900 flex flex-col items-center justify-center p-8 text-center">
              <p className="text-red-400 text-lg mb-6">{errorMessage}</p>
              <button onClick={handleReset} className="px-6 py-3 bg-white text-black font-bold rounded-full hover:bg-slate-200 transition">
                Try Again
              </button>
           </div>
        )}

        {(appState === AppState.ANALYZING_IMAGE || 
          appState === AppState.SEARCHING_INFO || 
          appState === AppState.GENERATING_AUDIO) && (
            <LoadingScan state={appState} base64Image={capturedImage} />
        )}

        {appState === AppState.SHOWING_RESULT && landmarkData && searchResult && (
            <ResultOverlay 
              landmarkData={landmarkData}
              searchResult={searchResult}
              audioBuffer={audioBuffer}
              onReset={handleReset}
              base64Image={capturedImage}
            />
        )}

      </div>
    </div>
  );
};

export default App;