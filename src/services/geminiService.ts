import { GoogleGenAI, Type, Modality, VideoGenerationReferenceType } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const analyzeImage = async (base64Image: string, mimeType: string) => {
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: [
      {
        parts: [
          { inlineData: { data: base64Image, mimeType } },
          { text: "Analise esta imagem de um produto para um marketplace em Moçambique. Identifique o que é, sugira um título atraente, uma descrição detalhada e um preço estimado em Meticais (MZN)." }
        ]
      }
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          estimatedPrice: { type: Type.NUMBER },
          category: { type: Type.STRING }
        },
        required: ["title", "description", "estimatedPrice"]
      }
    }
  });
  return JSON.parse(response.text || "{}");
};

export const generateProductImage = async (prompt: string, aspectRatio: string = "1:1") => {
  const response = await ai.models.generateContent({
    model: "gemini-3-pro-image-preview",
    contents: [{ parts: [{ text: `Uma foto profissional de produto para marketplace: ${prompt}` }] }],
    config: {
      imageConfig: {
        aspectRatio: aspectRatio as any,
        imageSize: "1K"
      }
    }
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("Falha ao gerar imagem");
};

export const editProductImage = async (base64Image: string, mimeType: string, prompt: string) => {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-image",
    contents: {
      parts: [
        { inlineData: { data: base64Image, mimeType } },
        { text: prompt }
      ]
    }
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("Falha ao editar imagem");
};

export const searchNearbySellers = async (query: string, lat: number, lng: number) => {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: query,
    config: {
      tools: [{ googleMaps: {} }],
      toolConfig: {
        retrievalConfig: {
          latLng: { latitude: lat, longitude: lng }
        }
      }
    }
  });
  
  return {
    text: response.text,
    places: response.candidates?.[0]?.groundingMetadata?.groundingChunks || []
  };
};
