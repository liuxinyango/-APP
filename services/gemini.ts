import { GoogleGenAI, Modality, Type } from "@google/genai";
import { LandmarkData, SearchResult } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Step 1: Analyze the image using gemini-3-pro-preview to identify the landmark.
 */
export const identifyLandmark = async (base64Image: string): Promise<LandmarkData> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image
            }
          },
          {
            text: "Identify the main landmark or building in this image. Return a JSON object with two fields: 'name' (the specific name of the place) and 'visualSummary' (a one-sentence visual description of what is seen). Do not use markdown code blocks."
          }
        ]
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            visualSummary: { type: Type.STRING }
          },
          required: ['name', 'visualSummary']
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No text returned from image analysis");
    return JSON.parse(text) as LandmarkData;
  } catch (error) {
    console.error("Identify Landmark Error:", error);
    throw error;
  }
};

/**
 * Step 2: Fetch details using gemini-2.5-flash with Google Search Grounding.
 */
export const fetchLandmarkDetails = async (landmarkName: string, visualSummary: string): Promise<SearchResult> => {
  try {
    const prompt = `Identify details for the landmark "${landmarkName}". 
    Visual context: ${visualSummary}.
    Provide a 3-4 sentence engaging historical summary suitable for a tourist. 
    Focus on interesting facts and history.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        // Note: responseMimeType/responseSchema are NOT allowed with googleSearch
      }
    });

    const description = response.text || "No details found.";
    
    // Extract sources from grounding metadata
    const sources: { title: string; uri: string }[] = [];
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    
    if (chunks) {
      chunks.forEach((chunk: any) => {
        if (chunk.web) {
          sources.push({
            title: chunk.web.title,
            uri: chunk.web.uri
          });
        }
      });
    }

    // Filter duplicates based on URI
    const uniqueSources = sources.filter((v, i, a) => a.findIndex(t => (t.uri === v.uri)) === i);

    return {
      description,
      sources: uniqueSources
    };
  } catch (error) {
    console.error("Fetch Details Error:", error);
    throw error;
  }
};

/**
 * Step 3: Generate Audio Narration using gemini-2.5-flash-preview-tts
 */
export const generateNarration = async (text: string): Promise<AudioBuffer | null> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `Here is the story of ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    
    if (!base64Audio) return null;

    // Decode audio using the AudioContext (as per guidelines)
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    const audioBuffer = await decodeAudioData(
      decode(base64Audio),
      audioContext,
      24000,
      1
    );
    
    return audioBuffer;
  } catch (error) {
    console.error("TTS Error:", error);
    return null; // Return null gracefully if TTS fails, we can still show text
  }
};

// --- Audio Helper Functions from Guidelines ---

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}
