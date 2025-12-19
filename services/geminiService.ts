
import { GoogleGenAI, Type, Modality } from "@google/genai";

// Initialization helper to ensure we use the latest API key for Veo
const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

export const identifyBuilding = async (imageDataBase64: string): Promise<any> => {
  const ai = getAI();
  const model = 'gemini-3-flash-preview';
  
  const prompt = `
    You are a master historian of Ho Technical University (HTU) in Ho, Ghana.
    Identify the building or landmark in this photo.
    If it is an HTU landmark, provide:
    1. Its full official name.
    2. A detailed, rich narrative history (at least 3 paragraphs) covering its construction, its significance to the university, and the key figures associated with it.
    3. An interesting 'Did you know?' fact.
    4. Its primary purpose or function.
    
    If you cannot identify it specifically as an HTU landmark, provide deep technical university architecture insights and guess based on visual cues.
    Return the response in a strict JSON format.
  `;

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
          purpose: { type: Type.STRING }
        },
        required: ["name", "history", "identified"]
      }
    }
  });

  try {
    const text = response.text || "{}";
    return JSON.parse(text);
  } catch (e) {
    return { identified: false, name: "Unknown Landmark", history: "The campus holds many secrets yet to be uncovered. Try scanning from a different angle." };
  }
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
