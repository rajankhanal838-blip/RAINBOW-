/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface VideoScene {
  id: string;
  index: number;
  imagePrompt: string;
  imageUrl: string;
  imageMode?: 'ai_generative' | 'curated_unsplash_search';
  narration: string;
  subtitle: string;
  duration: number; // in seconds
  transition: 'fade' | 'dissolve' | 'slide_left' | 'slide_right' | 'zoom_in' | 'zoom_out' | 'wipe' | 'none';
  effect: 'ken_burns_zoom_in' | 'ken_burns_zoom_out' | 'pan_left' | 'pan_right' | 'pan_down_zoom' | 'cinematic_slow_zoom' | 'still';
  musicMood: 'cinematic_epic' | 'cyberpunk_beats' | 'ambient_serene' | 'retro_warmth' | 'horror_pulse';
}

export interface VoiceConfig {
  voiceName: string;
  speed: number;
  pitch: number;
  volume: number;
  language: string;
}

export interface MusicConfig {
  trackId: string;
  volume: number;
  loop: boolean;
}

export interface SubtitleConfig {
  color: string;
  backgroundColor: string; // rgba or hex
  fontSize: number; // base size
  style: 'typewriter' | 'pop' | 'glow' | 'backdrop' | 'plain';
  position: 'top' | 'center' | 'bottom';
}

export interface VideoProject {
  id: string;
  prompt: string;
  title: string;
  createdAt: string;
  aspectRatio: '16:9' | '9:16' | '1:1';
  durationMode: 'short' | 'medium' | 'long';
  filter: 'vintage' | 'cyberpunk' | 'warm_cinematic' | 'sci_fi_cyan' | 'monochrome' | 'none';
  overlayEffect: 'film_grain' | 'lens_flare' | 'rain' | 'dust_particles' | 'none';
  scenes: VideoScene[];
  voiceConfig: VoiceConfig;
  musicConfig: MusicConfig;
  subtitleConfig: SubtitleConfig;
}

export interface ScriptGenerationResponse {
  title: string;
  scenes: Omit<VideoScene, 'id' | 'imageUrl'>[];
}
