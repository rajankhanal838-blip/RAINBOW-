/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { VideoProject, VideoScene } from '../types';
import { Plus, Trash2, ArrowLeftRight, Check, Film, Tv, Play, Image as ImageIcon, Music, RefreshCw, Sparkles, ChevronRight } from 'lucide-react';

interface TimelineProps {
  project: VideoProject;
  activeSceneIndex: number;
  onSceneSelect: (index: number) => void;
  onUpdateScene: (index: number, updated: Partial<VideoScene>) => void;
  onAddScene: () => void;
  onDeleteScene: (index: number) => void;
  onRegenerateImage: (index: number) => Promise<void>;
  isRegenerating: boolean;
  regeneratedIndex: number | null;
}

export const Timeline: React.FC<TimelineProps> = ({
  project,
  activeSceneIndex,
  onSceneSelect,
  onUpdateScene,
  onAddScene,
  onDeleteScene,
  onRegenerateImage,
  isRegenerating,
  regeneratedIndex,
}) => {
  const activeScene = project.scenes[activeSceneIndex];
  const [localPrompt, setLocalPrompt] = useState(activeScene?.imagePrompt || '');
  const [localNarration, setLocalNarration] = useState(activeScene?.narration || '');
  const [localSubtitle, setLocalSubtitle] = useState(activeScene?.subtitle || '');

  // Sync state whenever active selection changes
  React.useEffect(() => {
    if (activeScene) {
      setLocalPrompt(activeScene.imagePrompt);
      setLocalNarration(activeScene.narration);
      setLocalSubtitle(activeScene.subtitle);
    }
  }, [activeSceneIndex, activeScene]);

  const handlePromptBlur = () => {
    onUpdateScene(activeSceneIndex, { imagePrompt: localPrompt });
  };

  const handleNarrationBlur = () => {
    // Keep subtitles synced automatically to improve workflow efficiency
    onUpdateScene(activeSceneIndex, { 
      narration: localNarration,
      subtitle: localSubtitle || localNarration 
    });
  };

  const handleSubtitleBlur = () => {
    onUpdateScene(activeSceneIndex, { subtitle: localSubtitle });
  };

  return (
    <div id="timeline_editor_container" className="flex flex-col gap-6 bg-slate-900/60 border border-slate-800/80 rounded-2xl p-6 shadow-xl backdrop-blur-md">
      
      {/* 1. Track Panel Layout */}
      <div className="flex flex-col gap-3">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Film className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider">Video Storyboard Timeline</h3>
          </div>
          <button
            onClick={onAddScene}
            className="px-3.5 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-cyan-400 hover:text-cyan-300 transition-all font-medium text-xs flex items-center gap-1.5 border border-slate-700 active:scale-95"
            id="timeline_add_scene_btn"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Scene
          </button>
        </div>

        {/* Storyboard track list */}
        <div 
          className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent select-none pt-2"
          id="timeline_scroller"
        >
          {project.scenes.map((scene, idx) => {
            const isSelected = idx === activeSceneIndex;
            const isCompiling = isRegenerating && regeneratedIndex === idx;

            return (
              <div
                key={scene.id}
                onClick={() => onSceneSelect(idx)}
                className={`flex-none w-44 group cursor-pointer transition-all relative rounded-xl border flex flex-col overflow-hidden ${
                  isSelected 
                    ? 'bg-slate-950 border-cyan-500/80 shadow-md shadow-cyan-500/5 ring-1 ring-cyan-500/30' 
                    : 'bg-slate-900/80 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                }`}
                id={`timeline_card_scene_${idx}`}
              >
                {/* Visual Thumbnail Frame */}
                <div className="aspect-[16/10] bg-slate-950 relative overflow-hidden flex items-center justify-center border-b border-slate-900">
                  {scene.imageUrl ? (
                    <img 
                      src={scene.imageUrl} 
                      alt={`Scene ${scene.index}`}
                      className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                        isCompiling ? 'opacity-30 blur-sm' : 'opacity-85'
                      }`}
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-1 text-slate-600">
                      <ImageIcon className="w-5 h-5 animate-pulse" />
                      <span className="text-[10px] font-mono uppercase">Constructing</span>
                    </div>
                  )}

                  {/* Rendering indicators overlay */}
                  {isCompiling && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-2 text-center bg-slate-900/50">
                      <RefreshCw className="w-5 h-5 text-cyan-400 animate-spin mb-1" />
                      <span className="text-[8px] font-mono text-cyan-400 uppercase tracking-widest">Generative AI</span>
                    </div>
                  )}

                  {/* Scene Number Index label card */}
                  <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-slate-950/80 border border-slate-800/80 text-[10px] font-mono text-cyan-400 shadow backdrop-blur-sm">
                    #{idx + 1}
                  </span>

                  {/* Simple Delete floating handle */}
                  {project.scenes.length > 1 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteScene(idx);
                      }}
                      className="absolute top-2 right-2 p-1 hover:p-1 rounded-md bg-slate-950/80 border border-slate-800/80 text-slate-500 hover:text-red-400 hover:border-red-950 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                      title="Surgical delete from storyboard"
                      id={`timeline_btn_del_${idx}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}

                  {/* Quick details bottom overlay badge */}
                  <div className="absolute bottom-1.5 right-1.5 flex gap-1 items-center">
                    {scene.imageMode && (
                      <span className={`px-1.5 py-0.5 rounded text-[8px] font-mono uppercase tracking-wide border ${
                        scene.imageMode === 'ai_generative'
                          ? 'bg-cyan-950/90 text-cyan-400 border-cyan-800/40 font-bold'
                          : 'bg-indigo-950/90 text-indigo-300 border-indigo-800/40'
                      }`}>
                        {scene.imageMode === 'ai_generative' ? 'AI' : 'Stock'}
                      </span>
                    )}
                    <span className="px-1 py-0.5 rounded bg-slate-950/75 border border-slate-800/60 text-[9px] font-mono text-slate-300">
                      {scene.duration}s
                    </span>
                  </div>
                </div>

                {/* Info and subtitles summary snippet */}
                <div className="p-3 flex flex-col gap-1 select-none">
                  <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">
                    {scene.transition.replace(/_/g, ' ')}
                  </span>
                  <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed tracking-wide">
                    {scene.narration || "Empty narration block."}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {activeScene && (
        <div 
          id="scene_detail_editor"
          className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-5 rounded-xl border border-slate-800 bg-slate-950/50 animate-fade-in"
        >
          {/* LEFT: Generative Visual Prompter Column */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">AI Scene Illustrator</h4>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-[11px] font-mono text-slate-400 uppercase">Image Prompt / Visual Script</label>
              <textarea
                value={localPrompt}
                onChange={(e) => setLocalPrompt(e.target.value)}
                onBlur={handlePromptBlur}
                placeholder="Vivid cinematic landscape scene..."
                rows={3}
                className="w-full bg-slate-900 border border-slate-800 hover:border-slate-700/80 focus:border-cyan-500/80 text-slate-200 text-sm p-3 rounded-lg focus:outline-none transition-colors leading-relaxed uppercase shadow-inner"
              />
              <p className="text-[10px] text-slate-500 leading-normal">Describe lighting (rim, flare, glow), dynamic setting elements, and cinematic style (cyberpunk neon, oil painting, hyperrealistic lens 8k).</p>
            </div>

            <button
              onClick={() => onRegenerateImage(activeSceneIndex)}
              disabled={isRegenerating}
              className={`w-full py-2.5 px-4 rounded-lg font-medium text-xs flex items-center justify-center gap-1.5 border tracking-wider transition-all uppercase ${
                isRegenerating 
                  ? 'bg-slate-800 border-slate-700 text-slate-500' 
                  : 'bg-gradient-to-r from-cyan-600/30 to-blue-600/30 text-cyan-300 hover:from-cyan-600/40 hover:to-blue-600/40 border-cyan-500/20 hover:border-cyan-500/40 shadow shadow-cyan-500/5 active:scale-98'
              }`}
              id="timeline_btn_regenerate"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRegenerating ? 'animate-spin' : ''}`} />
              Regenerate Screen Art
            </button>
          </div>

          {/* RIGHT: Voice & Subtitle Story Director Column */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-1.5">
              <Tv className="w-4 h-4 text-cyan-400" />
              <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Soundtrack & Script Director</h4>
            </div>

            {/* Narration voice script */}
            <div className="flex flex-col gap-2">
              <label className="text-[11px] font-mono text-slate-400 uppercase">Spoken Voiceover Narration</label>
              <input
                type="text"
                value={localNarration}
                onChange={(e) => {
                  setLocalNarration(e.target.value);
                  setLocalSubtitle(e.target.value); // Keep synced by default
                }}
                onBlur={handleNarrationBlur}
                placeholder="The robotic voice speaks..."
                className="w-full bg-slate-900 border border-slate-800 focus:border-cyan-500/80 text-slate-200 text-sm py-2.5 px-3 rounded-lg focus:outline-none transition-colors"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Duration adjust timer */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-mono text-slate-400 uppercase">Duration (Seconds)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={2}
                    max={12}
                    step={1}
                    value={activeScene.duration}
                    onChange={(e) => onUpdateScene(activeSceneIndex, { duration: parseInt(e.target.value) })}
                    className="w-full accent-cyan-400 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer"
                  />
                  <span className="text-xs font-mono text-cyan-400">{activeScene.duration}s</span>
                </div>
              </div>

              {/* Camera zoom dynamic animation preset select */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-mono text-slate-400 uppercase">Camera Pan/Zoom</label>
                <select
                  value={activeScene.effect}
                  onChange={(e) => onUpdateScene(activeSceneIndex, { effect: e.target.value as any })}
                  className="bg-slate-900 border border-slate-800 text-slate-300 text-xs rounded-lg p-2 focus:outline-none focus:border-cyan-500/60"
                >
                  <option value="ken_burns_zoom_in">Slow Zoom In</option>
                  <option value="ken_burns_zoom_out">Slow Zoom Out</option>
                  <option value="pan_left">Pan Left</option>
                  <option value="pan_right">Pan Right</option>
                  <option value="pan_down_zoom">Pan Down & Zoom</option>
                  <option value="cinematic_slow_zoom">Cinematic Focus</option>
                  <option value="still">No Motion</option>
                </select>
              </div>

              {/* Seamless screen transition dropdown */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-mono text-slate-400 uppercase">Screen Transition</label>
                <select
                  value={activeScene.transition}
                  onChange={(e) => onUpdateScene(activeSceneIndex, { transition: e.target.value as any })}
                  className="bg-slate-900 border border-slate-800 text-slate-300 text-xs rounded-lg p-2 focus:outline-none focus:border-cyan-500/60"
                >
                  <option value="fade">Cross-Fade Dissolve</option>
                  <option value="slide_left">Slide Wipe Left</option>
                  <option value="slide_right">Slide Wipe Right</option>
                  <option value="zoom_in">Cinematic Push Zoom</option>
                  <option value="none">Sudden Hard Cut</option>
                </select>
              </div>
            </div>

            {/* Custom scene target music loop mood selection */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-mono text-slate-400 uppercase tracking-widest flex items-center gap-1">
                <Music className="w-3 h-3 text-cyan-400" />
                Target Scene Music Vibe
              </label>
              <select
                value={activeScene.musicMood}
                onChange={(e) => onUpdateScene(activeSceneIndex, { musicMood: e.target.value as any })}
                className="bg-slate-900 border border-slate-800 text-slate-300 text-xs rounded-lg p-2 focus:outline-none focus:border-cyan-500/60"
              >
                <option value="cinematic_epic">Epic Orchestra (Majestic low-drone drum pace)</option>
                <option value="cyberpunk_beats">Cyberpunk Synthwave (Fast pulsing analog pulse)</option>
                <option value="ambient_serene">Celestial Ambient (Dreamy glass notes bells)</option>
                <option value="retro_warmth">Retro Warmth (Analog synthesizer resonance wave)</option>
                <option value="horror_pulse">Dissonant Pulse (Spooky low pitch tone beating)</option>
              </select>
            </div>

          </div>
        </div>
      )}
      
    </div>
  );
};
