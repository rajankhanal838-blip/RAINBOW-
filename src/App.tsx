/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { VideoProject, VideoScene, SubtitleConfig, VoiceConfig, MusicConfig } from './types';
import { VideoPlayer } from './components/VideoPlayer';
import { Timeline } from './components/Timeline';
import { audioSynthEngine } from './utils/audio';
import { motion } from 'motion/react';
import { 
  Sparkles, 
  Film, 
  Volume2, 
  Type, 
  Settings, 
  Sparkle, 
  Play, 
  Sliders, 
  FileVideo, 
  RefreshCw, 
  RotateCcw, 
  Download,
  AlertTriangle,
  History,
  Trash2,
  Tv,
  Image as ImageIcon
} from 'lucide-react';

const STATIC_PRESETS = [
  {
    title: "Cosmic Nebula",
    prompt: "An epic voyage floating through a glowing purple interstellar nebula stellar clouds, realistic hubble photography, deep space ambient synth",
    aspectRatio: "16:9" as const,
    durationMode: "short" as const,
    filter: "sci_fi_cyan" as const,
    overlayEffect: "dust_particles" as const
  },
  {
    title: "Cyberpunk Alley",
    prompt: "A rainy neon-lit alleyway in futuristic Neo-Tokyo at night, high-tech flying motorcycles speeding overhead, cinematic retro lofi beats",
    aspectRatio: "9:16" as const,
    durationMode: "medium" as const,
    filter: "cyberpunk" as const,
    overlayEffect: "rain" as const
  },
  {
    title: "Vintage Cinema Peak",
    prompt: "Golden fields of Switzerland alpine valley, a retro red steam locomotive chugging along mountains under soft sunlight, vintage classic warmth",
    aspectRatio: "16:9" as const,
    durationMode: "short" as const,
    filter: "vintage" as const,
    overlayEffect: "film_grain" as const
  }
];

// Seed a highly cohesive default cinematic video project to play instantly on first boot!
const INITIAL_PROJECT_SEED: VideoProject = {
  id: "cosmic_voyage_seq_1",
  title: "Cosmic Voyage",
  prompt: "An epic voyage through high definition space portals, stars, and alien worlds",
  createdAt: new Date().toISOString(),
  aspectRatio: "16:9",
  durationMode: "short",
  filter: "vintage",
  overlayEffect: "dust_particles",
  scenes: [
    {
      id: "sc_1",
      index: 1,
      imagePrompt: "A majestic slow camera zoom hovering inside a hyperrealistic starry deep space stellar nursery nebula cloud vibrant gas clusters, dramatic lighting",
      imageUrl: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=1280&q=80",
      narration: "We embark on an interstellar journey, deep into the heart of a cosmic space stellar nursery.",
      subtitle: "We embark on an interstellar journey, deep into the heart of a cosmic space stellar nursery.",
      duration: 5,
      transition: "fade",
      effect: "ken_burns_zoom_in",
      musicMood: "cinematic_epic"
    },
    {
      id: "sc_2",
      index: 2,
      imagePrompt: "A futuristic chrome titanium visual space exploration scientific probe satellite drifting near a detailed ringed gas planet in starry backdrop",
      imageUrl: "https://images.unsplash.com/photo-1541185933-ef5d8ed016c2?auto=format&fit=crop&w=1280&q=80",
      narration: "Floating among silent giant worlds, science charts the cold unknown space coordinates.",
      subtitle: "Floating among silent giant worlds, science charts the cold unknown space coordinates.",
      duration: 5,
      transition: "zoom_in",
      effect: "pan_right",
      musicMood: "ambient_serene"
    },
    {
      id: "sc_3",
      index: 3,
      imagePrompt: "An artistic high resolution rendering of a mysterious distant habitable bioluminescent purple jungle forest alien planet landscape sunset",
      imageUrl: "https://images.unsplash.com/photo-1506318137071-a8e063b4bec0?auto=format&fit=crop&w=1280&q=80",
      narration: "A warm foreign star sets over alien shores, glowing with bioluminescent mystery.",
      subtitle: "A warm foreign star sets over alien shores, glowing with bioluminescent mystery.",
      duration: 6,
      transition: "none",
      effect: "ken_burns_zoom_out",
      musicMood: "retro_warmth"
    }
  ],
  voiceConfig: {
    voiceName: "female",
    speed: 1.0,
    pitch: 1.0,
    volume: 1.0,
    language: "en-US"
  },
  musicConfig: {
    trackId: "ambient_serene",
    volume: 0.6,
    loop: true
  },
  subtitleConfig: {
    color: "#ffffff",
    backgroundColor: "rgba(0,0,0,0.6)",
    fontSize: 18,
    style: "backdrop",
    position: "bottom"
  }
};

export default function App() {
  const [projectsList, setProjectsList] = useState<VideoProject[]>([]);
  const [activeProject, setActiveProject] = useState<VideoProject>(INITIAL_PROJECT_SEED);
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);

  // Customizer prompts input sandbox state
  const [userPrompt, setUserPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16' | '1:1'>('16:9');
  const [durationMode, setDurationMode] = useState<'short' | 'medium' | 'long'>('short');
  const [activeFilter, setActiveFilter] = useState<'vintage' | 'cyberpunk' | 'warm_cinematic' | 'sci_fi_cyan' | 'monochrome' | 'none'>('none');
  const [overlayEffect, setOverlayEffect] = useState<'film_grain' | 'lens_flare' | 'rain' | 'dust_particles' | 'none'>('none');
  const [imageSource, setImageSource] = useState<'ai' | 'stock'>('ai');

  // Generator progress state
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatorStep, setGeneratorStep] = useState<string>('');
  const [isRegeneratingImage, setIsRegeneratingImage] = useState(false);
  const [regeneratingIndex, setRegeneratingIndex] = useState<number | null>(null);

  // Sync vocal voiceover configurations
  const [voiceName, setVoiceName] = useState('female');
  const [voiceSpeed, setVoiceSpeed] = useState(1.0);
  const [soundtrackVolume, setSoundtrackVolume] = useState(0.5);

  // Subtitle styling panels state
  const [subtitleColor, setSubtitleColor] = useState('#ffffff');
  const [subtitleStyle, setSubtitleStyle] = useState<'typewriter' | 'pop' | 'glow' | 'backdrop' | 'plain'>('backdrop');
  const [subtitlePosition, setSubtitlePosition] = useState<'top' | 'center' | 'bottom'>('bottom');
  const [subtitleFontSize, setSubtitleFontSize] = useState(18);

  // Load drafts gallery on startup
  useEffect(() => {
    try {
      const stored = localStorage.getItem('ai_video_projects_gallery_v1');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.length > 0) {
          setProjectsList(parsed);
          setActiveProject(parsed[0]);
        } else {
          setProjectsList([INITIAL_PROJECT_SEED]);
        }
      } else {
        setProjectsList([INITIAL_PROJECT_SEED]);
        localStorage.setItem('ai_video_projects_gallery_v1', JSON.stringify([INITIAL_PROJECT_SEED]));
      }
    } catch (e) {
      console.warn('Trouble grabbing historical directories:', e);
      setProjectsList([INITIAL_PROJECT_SEED]);
    }
  }, []);

  // Save current dynamic active draft changes
  const persistActiveProjectChanges = (updatedProject: VideoProject) => {
    setActiveProject(updatedProject);
    const updatedList = projectsList.map(p => p.id === updatedProject.id ? updatedProject : p);
    
    // Add if it doesn't already exist in the list (e.g. newly prompted visual project)
    if (!updatedList.some(p => p.id === updatedProject.id)) {
      updatedList.unshift(updatedProject);
    }
    
    setProjectsList(updatedList);
    localStorage.setItem('ai_video_projects_gallery_v1', JSON.stringify(updatedList));
  };

  // Master Prompt Video Compilation flow (1-tap setup)
  const handleCompileDraftProject = async () => {
    if (!userPrompt.trim()) return;

    setIsGenerating(true);
    audioSynthEngine.stopMusic();
    audioSynthEngine.stopVoice();

    try {
      // Step 1: Draft Storyboard Script
      setGeneratorStep("Decomposing visual metaphors and generating script narrative...");
      const scriptResponse = await fetch('/api/generate-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: userPrompt,
          durationMode,
          aspectRatio,
          voiceName
        }),
      });

      if (!scriptResponse.ok) {
        throw new Error("Unable to build direct narrative guidelines. Check server credentials.");
      }

      const scriptData = await scriptResponse.json();
      
      // Assemble initial structural project shells
      const newProjectId = `proj_${Date.now()}`;
      const placeholderScenes: VideoScene[] = scriptData.scenes.map((scene: any, index: number) => ({
        id: `sc_${newProjectId}_${index + 1}`,
        index: scene.index || index + 1,
        imagePrompt: scene.imagePrompt,
        imageUrl: "", // Filled asynchronously
        narration: scene.narration,
        subtitle: scene.subtitle || scene.narration,
        duration: scene.duration || 5,
        transition: scene.transition || 'fade',
        effect: scene.effect || 'ken_burns_zoom_in',
        musicMood: scene.musicMood || 'cinematic_epic'
      }));

      const freshProject: VideoProject = {
        id: newProjectId,
        title: scriptData.title || "AI Created Cinema",
        prompt: userPrompt,
        createdAt: new Date().toISOString(),
        aspectRatio,
        durationMode,
        filter: activeFilter,
        overlayEffect,
        scenes: placeholderScenes,
        voiceConfig: {
          voiceName,
          speed: voiceSpeed,
          pitch: 1.0,
          volume: 1.0,
          language: "en-US"
        },
        musicConfig: {
          trackId: "ambient_serene",
          volume: soundtrackVolume,
          loop: true
        },
        subtitleConfig: {
          color: subtitleColor,
          backgroundColor: "rgba(0,0,0,0.65)",
          fontSize: subtitleFontSize,
          style: subtitleStyle as any,
          position: subtitlePosition
        }
      };

      // Instantly inject scaffolding so user feels responsive interactive timelines immediately!
      setActiveProject(freshProject);
      setActiveSceneIndex(0);

      // Step 2: Sequentially generate images/scenes
      const compiledScenes: VideoScene[] = [...placeholderScenes];
      
      for (let i = 0; i < compiledScenes.length; i++) {
        setGeneratorStep(`Synthesizing dynamic viewport image asset for scene ${i + 1} of ${compiledScenes.length}...`);
        
        try {
          const imageRes = await fetch('/api/generate-image', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt: compiledScenes[i].imagePrompt,
              aspectRatio,
              imageSource
            }),
          });

          if (imageRes.ok) {
            const imageData = await imageRes.json();
            compiledScenes[i] = {
              ...compiledScenes[i],
              imageUrl: imageData.imageUrl,
              imageMode: imageData.mode
            };
            
            // Instantly update active rendering states to allow progressive loading previews
            const progressiveProject = { ...freshProject, scenes: [...compiledScenes] };
            setActiveProject(progressiveProject);
          }
        } catch (imgErr) {
          console.warn(`Asset ${i + 1} compilation slip:`, imgErr);
        }
      }

      // Step 3: Complete active movie
      const finalProject = { ...freshProject, scenes: compiledScenes };
      persistActiveProjectChanges(finalProject);
      setGeneratorStep("Master tape compiled successfully!");
      
      // Autofill text bar to make iterating natural
      setUserPrompt('');

    } catch (err: any) {
      console.error('Error in compiler launch:', err);
      alert(`Asset mapping slip: ${err.message || 'Check terminal configs.'}`);
    } finally {
      setIsGenerating(false);
      setGeneratorStep('');
    }
  };

  // Perform surgical scene visual regenerations directly from standard timelines
  const handleRegenerateSceneVisual = async (sceneIndex: number) => {
    const targetScene = activeProject.scenes[sceneIndex];
    if (!targetScene || isRegeneratingImage) return;

    setIsRegeneratingImage(true);
    setRegeneratingIndex(sceneIndex);

    try {
      const res = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: targetScene.imagePrompt,
          aspectRatio: activeProject.aspectRatio,
          imageSource
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const updatedScenes = [...activeProject.scenes];
        updatedScenes[sceneIndex] = {
          ...targetScene,
          imageUrl: data.imageUrl,
          imageMode: data.mode
        };

        const updatedProject = {
          ...activeProject,
          scenes: updatedScenes
        };

        persistActiveProjectChanges(updatedProject);
      }
    } catch (err) {
      console.error('Core visual rewrite slip:', err);
    } finally {
      setIsRegeneratingImage(false);
      setRegeneratingIndex(null);
    }
  };

  const handleUpdateSceneParameters = (sceneIndex: number, updatedProperties: Partial<VideoScene>) => {
    const updatedScenes = [...activeProject.scenes];
    updatedScenes[sceneIndex] = {
      ...updatedScenes[sceneIndex],
      ...updatedProperties
    };

    const updatedProject = {
      ...activeProject,
      scenes: updatedScenes
    };

    persistActiveProjectChanges(updatedProject);
  };

  const handleAddNewTimelineScene = () => {
    const newScene: VideoScene = {
      id: `sc_inserted_${Date.now()}`,
      index: activeProject.scenes.length + 1,
      imagePrompt: "A high-fidelity cinematic cinematic visual transition detail, hyperrealistic atmosphere",
      imageUrl: "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1280&q=80", // standard base
      narration: "A new story chapter begins safely here.",
      subtitle: "A new story chapter begins safely here.",
      duration: 5,
      transition: "fade",
      effect: "ken_burns_zoom_in",
      musicMood: "cinematic_epic"
    };

    const updatedProject = {
      ...activeProject,
      scenes: [...activeProject.scenes, newScene]
    };

    persistActiveProjectChanges(updatedProject);
    setActiveSceneIndex(updatedProject.scenes.length - 1);
  };

  const handleDeleteTimelineScene = (index: number) => {
    if (activeProject.scenes.length <= 1) return;
    
    const updatedScenes = activeProject.scenes
      .filter((_, idx) => idx !== index)
      .map((scene, idx) => ({ ...scene, index: idx + 1 }));

    const updatedProject = {
      ...activeProject,
      scenes: updatedScenes
    };

    persistActiveProjectChanges(updatedProject);
    setActiveSceneIndex(Math.max(0, index - 1));
  };

  const handleDeleteProjectFromGallery = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updatedList = projectsList.filter(p => p.id !== id);
    setProjectsList(updatedList);
    localStorage.setItem('ai_video_projects_gallery_v1', JSON.stringify(updatedList));

    if (activeProject.id === id) {
      if (updatedList.length > 0) {
        setActiveProject(updatedList[0]);
      } else {
        setActiveProject(INITIAL_PROJECT_SEED);
      }
      setActiveSceneIndex(0);
    }
  };

  // Sync Global Accents and Captions configs instantly to active video model
  useEffect(() => {
    const syncedProject: VideoProject = {
      ...activeProject,
      filter: activeFilter,
      overlayEffect,
      voiceConfig: {
        ...activeProject.voiceConfig,
        voiceName,
        speed: voiceSpeed,
      },
      musicConfig: {
        ...activeProject.musicConfig,
        volume: soundtrackVolume,
      },
      subtitleConfig: {
        color: subtitleColor,
        style: subtitleStyle as any,
        position: subtitlePosition,
        fontSize: subtitleFontSize,
        backgroundColor: "rgba(0,0,0,0.6)"
      }
    };
    
    // Only persist if real structural parameters are altered to avoid infinite loops
    if (JSON.stringify(syncedProject) !== JSON.stringify(activeProject)) {
      persistActiveProjectChanges(syncedProject);
    }
  }, [
    activeFilter, 
    overlayEffect, 
    voiceName, 
    voiceSpeed, 
    soundtrackVolume, 
    subtitleColor, 
    subtitleStyle, 
    subtitlePosition, 
    subtitleFontSize
  ]);

  // Handle preset card templates selection clicks
  const selectPresetTemplate = (preset: typeof STATIC_PRESETS[0]) => {
    setUserPrompt(preset.prompt);
    setAspectRatio(preset.aspectRatio);
    setDurationMode(preset.durationMode);
    setActiveFilter(preset.filter);
    setOverlayEffect(preset.overlayEffect);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 selection:text-cyan-300">
      
      {/* 1. Header Banner */}
      <header className="border-b border-slate-900 bg-slate-950/80 backdrop-blur-md sticky top-0 z-40 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 via-indigo-500 to-fuchsia-500 flex items-center justify-center shadow-lg shadow-cyan-500/10">
            <Film className="w-5 h-5 text-slate-950 stroke-[2.2]" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
              AI Video Generator
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-800/30">Fully Free Engine</span>
            </h1>
            <p className="text-xs text-slate-400">Generate high-fidelity cinematic video, narration, subtitles, & soundscapes</p>
          </div>
        </div>

        {/* Action controls */}
        <div id="header_spec_stats" className="hidden sm:flex items-center gap-4 text-xs font-mono text-slate-400">
          <div className="flex items-center gap-1.5 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800">
            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-ping" />
            <span className="text-[10px] uppercase tracking-wider text-slate-300 font-semibold">Gemini 3.5 Engine Available</span>
          </div>
        </div>
      </header>

      {/* Main layout grids */}
      <main className="flex-1 max-w-7xl mx-auto w-full p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* LEFT COLUMN: Prompt Sandboxes and Global Settings Panels (5 spans) */}
        <div id="editor_left_settings" className="lg:col-span-5 flex flex-col gap-6">
          
          {/* Creative Prompt input board */}
          <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 flex flex-col gap-4 shadow-md relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-cyan-500/5 to-transparent rounded-full pointer-events-none" />
            
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-wider">Dream to Motion</h2>
            </div>

            <textarea
              id="user_prompt_input"
              value={isGenerating ? "Compiling script matrix..." : userPrompt}
              onChange={(e) => setUserPrompt(e.target.value)}
              disabled={isGenerating}
              placeholder="Describe your cinematic video vizualization... (e.g. 'Epic deep-space gateway swirling with stars, highly atmospheric, stellar music background')"
              rows={4}
              className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 text-slate-200 text-sm p-3.5 rounded-xl focus:outline-none focus:ring-1 focus:ring-cyan-500/20 transition-all leading-relaxed placeholder-slate-500"
            />

            {/* Quick configurations */}
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">Viewport Ratio</label>
                <div className="flex bg-slate-950 border border-slate-800 rounded-lg p-1 gap-1">
                  {(['16:9', '9:16', '1:1'] as const).map((ratio) => (
                    <button
                      key={ratio}
                      onClick={() => setAspectRatio(ratio)}
                      className={`flex-1 py-1.5 rounded-md font-mono text-xs transition-colors ${
                        aspectRatio === ratio
                          ? 'bg-cyan-500 text-slate-950 font-bold'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {ratio}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">Duration Preset</label>
                <div className="flex bg-slate-950 border border-slate-800 rounded-lg p-1 gap-1">
                  {(['short', 'medium', 'long'] as const).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setDurationMode(mode)}
                      className={`flex-1 py-1.5 rounded-md text-[10px] uppercase font-mono transition-colors ${
                        durationMode === mode
                          ? 'bg-cyan-500 text-slate-950 font-bold'
                          : 'text-slate-400 hover:text-white'
                      }`}
                      title={mode === 'short' ? '15 seconds' : (mode === 'medium' ? '25 seconds' : '50 seconds')}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Cinematic camera atmospheric overrides */}
            <div className="grid grid-cols-2 gap-4 border-t border-slate-850 pt-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">Color Filter</label>
                <select
                  value={activeFilter}
                  onChange={(e: any) => setActiveFilter(e.target.value)}
                  className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-lg p-2.5 outline-none focus:border-cyan-500/60"
                >
                  <option value="none">Zero Grading (Raw)</option>
                  <option value="vintage">Vintage Amber Film</option>
                  <option value="cyberpunk">Cyberpunk Neon Tint</option>
                  <option value="warm_cinematic">Classic Warm Gold</option>
                  <option value="sci_fi_cyan">Sci-Fi Cyan Glow</option>
                  <option value="monochrome">Moody Monochrome</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">Atmospheric Overlays</label>
                <select
                  value={overlayEffect}
                  onChange={(e: any) => setOverlayEffect(e.target.value)}
                  className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-lg p-2.5 outline-none focus:border-cyan-500/60"
                >
                  <option value="none">Clear (No particles)</option>
                  <option value="dust_particles">Golden Floating Dust</option>
                  <option value="film_grain">Dynamic Film Grain</option>
                  <option value="rain">Light Rain Streaks</option>
                  <option value="lens_flare">Cinematic Sun Flare</option>
                </select>
              </div>
            </div>

            {/* Image Art Source Selector */}
            <div className="flex flex-col gap-2 border-t border-slate-800/60 pt-3.5">
              <label className="text-[10px] font-mono text-slate-400 uppercase tracking-widest flex items-center justify-between">
                <span>Image Art Source</span>
                {imageSource === 'ai' && (
                  <span className="text-[9px] text-cyan-400 lowercase font-medium">Uses Gemini 2.5 Image</span>
                )}
                {imageSource === 'stock' && (
                  <span className="text-[9px] text-fuchsia-400 lowercase font-medium">Unlimited free queries</span>
                )}
              </label>
              <div className="flex bg-slate-950 border border-slate-800 rounded-xl p-1 gap-1">
                <button
                  onClick={() => setImageSource('ai')}
                  className={`flex-1 py-1.5 rounded-lg font-mono text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    imageSource === 'ai'
                      ? 'bg-gradient-to-r from-cyan-500 to-indigo-500 text-slate-950 font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Gemini AI Art
                </button>
                <button
                  onClick={() => setImageSource('stock')}
                  className={`flex-1 py-1.5 rounded-lg font-mono text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    imageSource === 'stock'
                      ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  HD Stock Photo
                </button>
              </div>
            </div>

            {/* Direct compiler triggers */}
            <button
              onClick={handleCompileDraftProject}
              disabled={isGenerating || !userPrompt.trim()}
              className={`w-full py-3.5 px-4 rounded-xl font-bold text-sm tracking-wide flex items-center justify-center gap-2 transition-all active:scale-[0.99] uppercase ${
                isGenerating 
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700/50' 
                  : (userPrompt.trim() 
                      ? 'bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-600 hover:from-cyan-300 hover:to-indigo-500 text-slate-950 shadow-lg shadow-cyan-500/10' 
                      : 'bg-slate-800 text-slate-600 border border-slate-850')
              }`}
              id="timeline_trigger_build_btn"
            >
              <Sparkles className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
              {isGenerating ? "Compiling Master Timeline..." : "Generate Direct Video"}
            </button>

            {/* Interactive Loading Panel details */}
            {isGenerating && (
              <div className="p-3.5 rounded-lg bg-cyan-950/20 border border-cyan-800/30 text-xs text-cyan-400 font-mono animate-pulse flex flex-col gap-1 max-w-full">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-ping" />
                  <strong>AI Director Progress:</strong>
                </div>
                <span>{generatorStep}</span>
              </div>
            )}
          </div>

          {/* Quick presets templates row */}
          <div className="flex flex-col gap-3">
            <h3 className="text-xs font-mono text-slate-400 uppercase tracking-widest">Visual Theme Templates</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {STATIC_PRESETS.map((preset, idx) => (
                <div
                  key={idx}
                  onClick={() => selectPresetTemplate(preset)}
                  className="bg-slate-900 border border-slate-800/80 hover:border-slate-700 hover:bg-slate-850 p-3 rounded-lg cursor-pointer transition-all flex flex-col justify-between text-left group"
                >
                  <span className="text-xs font-bold text-slate-200 group-hover:text-cyan-400 line-clamp-1">{preset.title}</span>
                  <span className="text-[10px] text-slate-500 line-clamp-2 mt-1 italic font-serif">"{preset.prompt}"</span>
                </div>
              ))}
            </div>
          </div>

          {/* Extra Customizer: Narrator & Subtitle Options */}
          <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 flex flex-col gap-4">
            <div className="flex items-center gap-2 border-b border-slate-850 pb-2">
              <Sliders className="w-4 h-4 text-cyan-400" />
              <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-widest w-full">Narrator & Subtitle Customizer</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Vocal Accents voice selection */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-mono text-slate-400 uppercase">AI Vocalist Profile</label>
                <select
                  value={voiceName}
                  onChange={(e) => setVoiceName(e.target.value)}
                  className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-lg p-2 focus:outline-none"
                >
                  <option value="female">Warm English Female Accent</option>
                  <option value="male">Deep Resonance Male Accent</option>
                  <option value="hindi">Warm Hindi Narrator (हिन्दी)</option>
                  <option value="nepali">Clear Nepali Narrator (नेपाली)</option>
                  <option value="natural">Dynamic Modern Speaker</option>
                  <option value="robotic">Futuristic Synthetic Voice</option>
                </select>
              </div>

              {/* Speech vocal rate speed controls */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-mono text-slate-400 uppercase flex justify-between">
                  <span>Narration Pace</span>
                  <span className="text-cyan-400 font-mono">{voiceSpeed}x</span>
                </label>
                <input
                  type="range"
                  min={0.7}
                  max={1.5}
                  step={0.1}
                  value={voiceSpeed}
                  onChange={(e) => setVoiceSpeed(parseFloat(e.target.value))}
                  className="w-full accent-cyan-400 h-1 bg-slate-950 rounded-lg appearance-none cursor-pointer"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-850 pt-3">
              {/* Soundtrack volume mixer layout */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-mono text-slate-400 uppercase flex justify-between">
                  <span>Ambient Music Volume</span>
                  <span className="text-cyan-400 font-mono">{Math.floor(soundtrackVolume * 100)}%</span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={soundtrackVolume}
                  onChange={(e) => setSoundtrackVolume(parseFloat(e.target.value))}
                  className="w-full accent-cyan-400 h-1 bg-slate-950 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              {/* Subtitle positions option dropdown */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-mono text-slate-400 uppercase">Subtitle Frame Position</label>
                <select
                  value={subtitlePosition}
                  onChange={(e: any) => setSubtitlePosition(e.target.value)}
                  className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-lg p-2 focus:outline-none"
                >
                  <option value="bottom">Bottom Caption Overlay</option>
                  <option value="top">Header Captions Overlay</option>
                  <option value="center">Impact Center Focus</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-850 pt-3">
              <div className="flex flex-col gap-1.5 select-none">
                <label className="text-[10px] font-mono text-slate-400 uppercase">Caption style</label>
                <select
                  value={subtitleStyle}
                  onChange={(e: any) => setSubtitleStyle(e.target.value)}
                  className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-lg p-2 focus:outline-none"
                >
                  <option value="backdrop">Dark Box Backdrop</option>
                  <option value="glow">Neon Glow Outline</option>
                  <option value="plain">Classic Minimalist Caption</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-mono text-slate-400 uppercase">Text Tint</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={subtitleColor}
                    onChange={(e) => setSubtitleColor(e.target.value)}
                    className="w-8 h-8 rounded border border-slate-800 bg-slate-950 cursor-pointer"
                  />
                  <span className="text-xs font-mono text-slate-300 uppercase">{subtitleColor}</span>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-mono text-slate-400 uppercase flex justify-between">
                  <span>Font Scale</span>
                  <span className="text-cyan-400">{subtitleFontSize}px</span>
                </label>
                <input
                  type="range"
                  min={12}
                  max={32}
                  step={1}
                  value={subtitleFontSize}
                  onChange={(e) => setSubtitleFontSize(parseInt(e.target.value))}
                  className="w-full h-1 accent-cyan-400 bg-slate-950 rounded"
                />
              </div>
            </div>
          </div>

          {/* Draft Historical project collections gallery */}
          <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 flex flex-col gap-3">
            <div className="flex items-center gap-2 border-b border-slate-850 pb-2">
              <History className="w-4 h-4 text-cyan-400" />
              <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-widest">Historical drafts</h3>
            </div>

            <div className="flex flex-col gap-2 max-h-48 overflow-y-auto scrollbar-thin pr-1 select-none">
              {projectsList.map((p) => {
                const isActive = p.id === activeProject.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => {
                      setActiveProject(p);
                      setActiveSceneIndex(0);
                    }}
                    className={`p-3 rounded-lg border text-left cursor-pointer transition-all flex items-center justify-between group ${
                      isActive 
                        ? 'bg-slate-950 border-cyan-500/50 hover:bg-slate-950' 
                        : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-850/80'
                    }`}
                  >
                    <div className="flex flex-col gap-0.5">
                      <span className={`text-xs font-medium ${isActive ? 'text-cyan-400' : 'text-slate-200'}`}>
                        {p.title || "Untitled Motion"}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">
                        {p.scenes.length} Scenes • {p.aspectRatio}
                      </span>
                    </div>

                    {projectsList.length > 1 && (
                      <button
                        onClick={(e) => handleDeleteProjectFromGallery(p.id, e)}
                        className="p-1.5 rounded text-slate-500 hover:text-red-400 hover:bg-red-950/20 opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Delete project draft"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
              {projectsList.length === 0 && (
                <span className="text-xs text-slate-500 text-center font-mono py-2">No video memory directory cached</span>
              )}
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: Interactive Theater Video Player (7 spans) */}
        <div id="player_right_screen" className="lg:col-span-7 flex flex-col gap-6">
          
          <div className="flex flex-col gap-2 border-b border-slate-900 pb-3">
            <div className="flex items-center gap-2">
              <Tv className="w-4 h-4 text-cyan-400" />
              <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-widest">Active Movie: {activeProject.title}</h2>
            </div>
            <p className="text-xs text-slate-400 font-serif italic">"{activeProject.prompt}"</p>
          </div>

          <VideoPlayer
            project={activeProject}
            activeSceneIndex={activeSceneIndex}
            onSceneChange={(idx) => setActiveSceneIndex(idx)}
          />

          {/* Guidelines notes */}
          <div className="p-4 rounded-xl border border-dashed border-slate-800/80 bg-slate-900/20 text-xs text-slate-500 leading-relaxed flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-500/80 flex-shrink-0 mt-0.5" />
            <div>
              <strong className="text-slate-400 block mb-1">Director's Production Instructions:</strong>
              Use the storyboard scrollbar below to select specific timeline indices. Tapping <span className="text-cyan-400">"Regenerate Screen Art"</span> will re-illustrate that target index using generative prompt adjustments on demand. The procedural vocal synthesizers schedule speech audio blocks in alignment with active scenes during player playback. Use <span className="text-cyan-400">1-Tap HD Export</span> to assemble, stitch, and compile high definition movie results to webm storage!
            </div>
          </div>

        </div>

      </main>

      {/* FOOTER SUITE: Visual Nonlinear Storyboard Timelines */}
      <footer className="border-t border-slate-900 bg-slate-950 p-6">
        <div className="max-w-7xl mx-auto w-full">
          <Timeline
            project={activeProject}
            activeSceneIndex={activeSceneIndex}
            onSceneSelect={(idx) => setActiveSceneIndex(idx)}
            onUpdateScene={handleUpdateSceneParameters}
            onAddScene={handleAddNewTimelineScene}
            onDeleteScene={handleDeleteTimelineScene}
            onRegenerateImage={handleRegenerateSceneVisual}
            isRegenerating={isRegeneratingImage}
            regeneratedIndex={regeneratingIndex}
          />
        </div>
      </footer>
      
    </div>
  );
}
