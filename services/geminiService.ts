
import { GoogleGenAI, Type, Modality } from "@google/genai";

// Initialization helper to ensure we use the latest API key for Veo
const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

// Rate limiter for API calls
const apiRateLimiter = {
  requests: 0,
  maxRequests: 10,
  windowMs: 60000,
  canMakeRequest(): boolean {
    if (this.requests >= this.maxRequests) {
      return false;
    }
    this.requests++;
    setTimeout(() => this.requests--, this.windowMs);
    return true;
  }
};

export const identifyBuilding = async (
  imageDataBase64: string,
  retryCount = 2
): Promise<any> => {
  // Check rate limit
  if (!apiRateLimiter.canMakeRequest()) {
    throw new Error('Rate limit exceeded. Please wait a moment.');
  }

  const ai = getAI();
  const model = 'gemini-3-flash-preview';
  
  const prompt = `
    You are analyzing a photo from Ho Technical University campus in Ghana.
    
    Known landmarks to identify:
    - Central Administration Building (1968) - Main administrative hub
    - G.M. Afeti Auditorium (2005) - Large event venue
    - University Library (1985) - Repository of knowledge
    - The Great Hall (1975) - Ceremonial hall
    - Faculty of Engineering (1990) - Engineering hub
    
    STRICT REQUIREMENTS:
    1. Only identify if you are 85%+ confident this is an HTU landmark
    2. Look for architectural features, signage, and surroundings
    3. If unsure, set "identified: false"
    4. Provide rich historical detail if identified
    5. Rate your confidence from 0-100
    
    Return JSON with: name, history, didYouKnow, identified, confidence (0-100), purpose
  `;

  for (let attempt = 1; attempt <= retryCount; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: {
          parts: [
            { inlineData: { data: imageDataBase64, mimeType: 'image/jpeg' } },
            { text: prompt }
          ]
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              history: { type: Type.STRING },
              didYouKnow: { type: Type.STRING },
              identified: { type: Type.BOOLEAN },
              confidence: { type: Type.NUMBER },
              purpose: { type: Type.STRING }
            },
            required: ["name", "identified", "confidence"]
          }
        }
      });

      const result = JSON.parse(response.text || "{}");
      
      // Only accept high-confidence results or final attempt
      if (result.confidence >= 85 || attempt === retryCount) {
        return result;
      }
      
      // Retry with slight delay
      await new Promise(resolve => setTimeout(resolve, 500));
      
    } catch (e) {
      console.error(`Recognition attempt ${attempt} failed:`, e);
      if (attempt === retryCount) {
        return { 
          identified: false, 
          name: "Unknown", 
          confidence: 0,
          history: "Unable to identify this landmark. Please try scanning from a different angle or ensure good lighting.",
          error: "Recognition failed" 
        };
      }
    }
  }
  
  return { identified: false, name: "Unknown", confidence: 0, history: "Recognition failed." };
};

export const generateAudioHistory = async (text: string): Promise<string | undefined> => {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `Narrate this detailed history of Ho Technical University with deep pride, warmth, and academic authority: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  } catch (error) {
    console.error("Audio generation failed:", error);
    return undefined;
  }
};

export const generateBuildingVideo = async (
  imageDataBase64: string,
  onProgress: (status: string) => void
): Promise<string | undefined> => {
  try {
    const ai = getAI();
    onProgress("Initiating neural reconstruction...");
    
    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: 'Cinematic drone shot of this historic university building, sunlight glinting off the windows, vibrant campus life in the background, high quality, architectural photography style',
      image: {
        imageBytes: imageDataBase64,
        mimeType: 'image/jpeg',
      },
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: '9:16'
      }
    });

    onProgress("Synthesizing temporal data...");

    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 5000));
      onProgress("Animating heritage frames...");
      operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) throw new Error("Video generation failed to return a URI");

    return `${downloadLink}&key=${process.env.API_KEY}`;
  } catch (error) {
    console.error("Video generation failed:", error);
    throw error;
  }
};
