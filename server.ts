/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

// Increase request size limits for handling rich assets
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Lazy initializer for Google GenAI client configuration to safeguard against crashes
let aiClient: GoogleGenAI | null = null;

function getAIClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      console.warn('Warning: GEMINI_API_KEY environment variable is not configured correctly. Relying on API fallbacks where applicable.');
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey || '',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// REST API endpoint to generate structural storyboard scripts
app.post('/api/generate-script', async (req, res) => {
  try {
    const { prompt, durationMode, aspectRatio, voiceName } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: 'A text prompt is required to generate a video script.' });
    }

    const ai = getAIClient();

    // Configure scene parameters depending on the selected duration category
    let sceneCountRange = "3 scenes (total length around 15 seconds)";
    let targetTotalDuration = 15;
    if (durationMode === 'medium') {
      sceneCountRange = "5 scenes (total length around 25-30 seconds)";
      targetTotalDuration = 25;
    } else if (durationMode === 'long') {
      sceneCountRange = "8 to 10 scenes (total length around 45-60 seconds)";
      targetTotalDuration = 50;
    }

    let languageNotice = "";
    if (voiceName === 'hindi') {
      languageNotice = "\nIMPORTANT: The user has selected 'hindi' voice. You MUST write both 'narration' and 'subtitle' in beautiful natural Hindi (हिन्दी - with correct grammar) using the Devanagari script. Keep the 'imagePrompt' in descriptive English so the image generator can parse it perfectly.";
    } else if (voiceName === 'nepali') {
      languageNotice = "\nIMPORTANT: The user has selected 'nepali' voice. You MUST write both 'narration' and 'subtitle' in beautiful natural Nepali (नेपाली - with correct grammar) using the Devanagari script. Keep the 'imagePrompt' in descriptive English so the image generator can parse it perfectly.";
    }

    const systemInstruction = `You are an expert AI Cinematic Director.
Given a video concept prompt, you generate a highly detailed and structured scene-by-scene script.
Each scene must have:
- index: matching logical ordering (starting at 1)
- imagePrompt: A vivid visual description suitable for creating an image. Keep the visual style consistent across all scenes (e.g. vintage cinema, synthwave cyberpunk, hyper-realistic, watercolor, deep space sci-fi) as suited to the user prompt. Mention precise lightning, perspective, depth, and atmospheric factors. Keep this in English.
- narration: Spoken narration voiceover text (keep it narrative, highly engaging, and atmospheric).
- subtitle: Standardized, clear subtitle captions matching the voiceover narration.
- duration: Duration in seconds for this scene (between 4 to 8 seconds).
- transition: Smooth transition effect to shift to the next scene. Choose from: 'fade', 'dissolve', 'slide_left', 'slide_right', 'zoom_in', 'zoom_out', 'wipe', 'none'.
- effect: Dynamic cinematic motion filter for camera panning. Choose from: 'ken_burns_zoom_in', 'ken_burns_zoom_out', 'pan_left', 'pan_right', 'pan_down_zoom', 'cinematic_slow_zoom', 'still'.
- musicMood: Backing ambient soundtrack aesthetic match. Choose from: 'cinematic_epic', 'cyberpunk_beats', 'ambient_serene', 'retro_warmth', 'horror_pulse'.
${languageNotice}

Strictly respect the duration mode requested: generate exactly ${sceneCountRange}. Total durations of scene values should roughly approach ${targetTotalDuration} seconds. No markdown block surrounds, output pure raw JSON.`;

    const modelResponse = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: `Generate a cinematic script for: "${prompt}" in ${aspectRatio} aspect ratio.`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          required: ['title', 'scenes'],
          properties: {
            title: {
              type: Type.STRING,
              description: 'The overall title or name of this video project.',
            },
            scenes: {
              type: Type.ARRAY,
              description: 'The timeline of sequential scenes making up the cinematic video.',
              items: {
                type: Type.OBJECT,
                required: ['index', 'imagePrompt', 'narration', 'subtitle', 'duration', 'transition', 'effect', 'musicMood'],
                properties: {
                  index: { type: Type.INTEGER },
                  imagePrompt: { type: Type.STRING },
                  narration: { type: Type.STRING },
                  subtitle: { type: Type.STRING },
                  duration: { type: Type.NUMBER },
                  transition: {
                    type: Type.STRING,
                    enum: ['fade', 'dissolve', 'slide_left', 'slide_right', 'zoom_in', 'zoom_out', 'wipe', 'none'],
                  },
                  effect: {
                    type: Type.STRING,
                    enum: ['ken_burns_zoom_in', 'ken_burns_zoom_out', 'pan_left', 'pan_right', 'pan_down_zoom', 'cinematic_slow_zoom', 'still'],
                  },
                  musicMood: {
                    type: Type.STRING,
                    enum: ['cinematic_epic', 'cyberpunk_beats', 'ambient_serene', 'retro_warmth', 'horror_pulse'],
                  },
                },
              },
            },
          },
        },
      },
    });

    const responseText = modelResponse.text;
    if (!responseText) {
      throw new Error('Empirical scripting parsing failure: empty content received from model.');
    }

    const scriptData = JSON.parse(responseText.trim());
    return res.json(scriptData);

  } catch (error: any) {
    console.error('Error in script generation:', error);
    return res.status(500).json({ error: error.message || 'Error occurred while generating video script.' });
  }
});

// REST API endpoint to generate high-resolution cinematic keyframe images for storyboard scenes
app.post('/api/generate-image', async (req, res) => {
  try {
    const { prompt, aspectRatio, imageSource } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: 'A visual prompt is required to generate an image scene.' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    const hasValidKey = apiKey && apiKey !== 'MY_GEMINI_API_KEY';
    const forceStock = imageSource === 'stock';

    // If API Key is set/valid and not forced to stock mode, attempt generation of image with cinematic setting
    if (hasValidKey && !forceStock) {
      try {
        const ai = getAIClient();
        console.log(`Attempting Gemini AI image generation for prompt: "${prompt}"...`);

        // We use gemini-2.5-flash-image which is the standard default for images
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash-image',
          contents: {
            parts: [{ text: `${prompt}, beautiful visual fidelity, highly cinematic atmosphere, rich detailed textures, dramatic realistic studio lighting, depth of field.` }],
          },
          config: {
            imageConfig: {
              aspectRatio: aspectRatio === '9:16' ? '9:16' : (aspectRatio === '1:1' ? '1:1' : '16:9'),
            },
          },
        });

        // Search parts for inlineData containing the image
        if (response.candidates?.[0]?.content?.parts) {
          for (const part of response.candidates[0].content.parts) {
            if (part.inlineData && part.inlineData.data) {
              const base64Data = part.inlineData.data;
              const mimeType = part.inlineData.mimeType || 'image/png';
              console.log('Gemini Image generated successfully!');
              return res.json({ imageUrl: `data:${mimeType};base64,${base64Data}`, mode: 'ai_generative' });
            }
          }
        }
      } catch (geminiError: any) {
        console.error('Gemini image generation model failed or quota exceeded. Falling back to stock lookup.', geminiError.message);
      }
    } else {
      console.log('No valid Gemini key configured for Paid Imagen. Using stunning stock media search pipeline.');
    }

    // High quality, fast, curated photographic lookup fallback
    // Extract keywords of nouns/atmospheres from visual prompts for targeted Unsplash featured search
    let searchKeywords = prompt
      .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "")
      .split(/\s+/)
      .filter((word: string) => word.length > 3 && !['with', 'their', 'some', 'from', 'this', 'that', 'they', 'stylized', 'illustration', 'vivid', 'cinematic', 'lighting', 'atmospheric', 'detailed', 'hyperrealistic', 'gorgeous'].includes(word.toLowerCase()))
      .slice(0, 3)
      .join(',');

    if (!searchKeywords) {
      searchKeywords = "cinema,landscape,abstract";
    }

    const width = aspectRatio === '9:16' ? 720 : (aspectRatio === '1:1' ? 800 : 1280);
    const height = aspectRatio === '9:16' ? 1280 : (aspectRatio === '1:1' ? 800 : 720);

    // Unsplash Featured source url is free, stunning, and guarantees beautiful visual matches instantly.
    const fallbackUrl = `https://images.unsplash.com/featured/${width}x${height}/?${encodeURIComponent(searchKeywords)}`;
    console.log(`Resolved fallback URL lookup: ${fallbackUrl}`);

    return res.json({ imageUrl: fallbackUrl, mode: 'curated_unsplash_search' });

  } catch (error: any) {
    console.error('Error in active image pipeline:', error);
    return res.status(500).json({ error: error.message || 'Failed to capture or parse scene image.' });
  }
});

// Start integration server
async function start() {
  // Integrate Vite dev middleware path in non-production mode
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log('Vite development server middleware loaded.');
  } else {
    // Serve static compiled UI files in production context
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI Video Generator Server actively listening on: http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Terminal server bootstrap error:', err);
});
