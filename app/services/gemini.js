import { GoogleGenAI } from "@google/genai";
import { Config } from "../config/config.js";

// Client uses GEMINI_API_KEY from config/env
const ai = new GoogleGenAI({ apiKey: Config.GEMINI_API_KEY });

const POSES = [
  "front-facing standing pose, looking directly at camera",
  "three-quarter turn pose, slightly angled to the side",
  "casual relaxed stance with natural posture",
  "walking pose, mid-stride, dynamic movement",
];

async function fetchAsDataURL(url) {
  if (!url || typeof url !== 'string') return '';
  if (url.startsWith('data:')) return url;
  try {
    const response = await fetch(url);
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    return `data:${response.headers.get('content-type')};base64,${buffer.toString('base64')}`;
  } catch (error) {
    console.error(`Failed to fetch image from URL ${url}:`, error);
    throw error;
  }
}

function extractBase64Data(dataUrl) {
  if (typeof dataUrl !== 'string') return '';
  if (dataUrl.startsWith("data:")) {
    return dataUrl.split(",")[1];
  }
  return dataUrl;
}

function getMimeType(dataUrl) {
  if (typeof dataUrl !== 'string') return "image/jpeg";
  if (dataUrl.startsWith("data:")) {
    const match = dataUrl.match(/data:([^;]+);/);
    return match ? match[1] : "image/jpeg";
  }
  return "image/jpeg";
}

export async function generateOutfitVariations(personImage, clothingImages) {
  console.log(`  Fetching input images and converting to Data URLs...`);
  // Resolve all images once at the start to avoid redundant fetches
  const personDataURL = await fetchAsDataURL(personImage);
  const clothingDataURLs = await Promise.all(clothingImages.map(url => fetchAsDataURL(url)));

  console.log(`  Starting parallel generation for ${POSES.length} poses...`);

  // Trigger all generations in parallel
  const generationPromises = POSES.map(async (pose) => {
    const poseName = pose.split(",")[0];
    try {
      const result = await generateSingleOutfit(personDataURL, clothingDataURLs, pose);
      console.log(`  Success: ${poseName}`);
      return result;
    } catch (error) {
      console.error(`  Error "${poseName}":`, error.message);
      return {
        pose: poseName,
        error: error.message,
        data: null,
      };
    }
  });

  return await Promise.all(generationPromises);
}

async function generateSingleOutfit(personDataURL, clothingDataURLs, pose) {
  const prompt = `Based on these uploaded photos, generate an image of the person wearing the provided clothing items, shown in a ${pose}. Do NOT apply any beautification, skin smoothing, or enhancements to the person. Keep the person's appearance natural and consistent with the original photo. Maintain the exact same background as the original person's image.`;

  // images are already pre-resolved as Data URLs

  // Build contents array: prompt text + person image + clothing images
  const contents = [
    { text: prompt },
    {
      inlineData: {
        mimeType: getMimeType(personDataURL),
        data: extractBase64Data(personDataURL),
      },
    },
  ];

  // Add clothing images
  for (const clothing of clothingDataURLs) {
    contents.push({
      inlineData: {
        mimeType: getMimeType(clothing),
        data: extractBase64Data(clothing),
      },
    });
  }

  const response = await ai.models.generateContent({
    model: "gemini-3-pro-image-preview",
    contents: contents,
  });

  // Extract the generated image from response
  const candidate = response.candidates?.[0];
  if (!candidate?.content?.parts) {
    throw new Error("No response from Gemini API");
  }

  let imageData = null;
  let textResponse = "";

  for (const part of candidate.content.parts) {
    if (part.text) {
      textResponse = part.text;
    } else if (part.inlineData) {
      imageData = part.inlineData.data;
    }
  }

  if (!imageData) {
    throw new Error("No image generated: " + textResponse);
  }

  return {
    pose: pose.split(",")[0],
    data: imageData,
    mimeType: "image/png",
  };
}

export default { generateOutfitVariations };
