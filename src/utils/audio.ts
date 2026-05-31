/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Procedural Synth Soundscape Generator using Web Audio API
class AudioSynthEngine {
  private ctx: AudioContext | null = null;
  private primaryGain: GainNode | null = null;
  private intervalId: any = null;
  private activeNoteNodes: AudioNode[] = [];
  private isSynthesizing = false;

  private initCtx() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.primaryGain = this.ctx.createGain();
      this.primaryGain.gain.setValueAtTime(0.15, this.ctx.currentTime); // Standard 15% volume baseline
      this.primaryGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public getContext(): AudioContext {
    this.initCtx();
    return this.ctx!;
  }

  public getDestination(): AudioNode {
    this.initCtx();
    return this.primaryGain!;
  }

  public setVolume(val: number) {
    this.initCtx();
    if (this.primaryGain && this.ctx) {
      this.primaryGain.gain.linearRampToValueAtTime(val * 0.3, this.ctx.currentTime + 0.1); // Scaled max 30% to be comfortable
    }
  }

  public startMusic(mood: 'cinematic_epic' | 'cyberpunk_beats' | 'ambient_serene' | 'retro_warmth' | 'horror_pulse') {
    this.initCtx();
    if (this.isSynthesizing) {
      this.stopMusic();
    }

    this.isSynthesizing = true;
    const audioCtx = this.ctx!;
    const outputNode = this.primaryGain!;

    let step = 0;

    // Pattern scheduler depending on selected mood preset
    const schedulePattern = () => {
      if (!this.isSynthesizing) return;
      const now = audioCtx.currentTime;

      try {
        if (mood === 'cinematic_epic') {
          // Epic Orchestra: Low drone combined with scheduled dramatic minor chord notes
          if (step % 8 === 0) {
            this.playChord(audioCtx, outputNode, [110, 130.81, 164.81], 3.8, 'sawtooth'); // A minor drone
          }
          if (step % 2 === 0) {
            this.playPluck(audioCtx, outputNode, 220, 0.1, 0.4, 'sine'); // High beat thump
          }
        } else if (mood === 'cyberpunk_beats') {
          // Cyberpunk synthwave: Fast pulsing 16th bassline and resonant noise ticks
          const baseFreq = step % 4 === 0 ? 55 : (step % 4 === 2 ? 65.41 : 73.42); // A1, C2, D2
          this.playPluck(audioCtx, outputNode, baseFreq, 0.01, 0.15, 'sawtooth');
          if (step % 4 === 2) {
            this.playPluck(audioCtx, outputNode, 440, 0.05, 0.1, 'triangle'); // Snare-like tick
          }
        } else if (mood === 'ambient_serene') {
          // Celestial Ambient: Bright gentle bell-like glass notes cascading in pentatonic scale
          if (step % 4 === 0) {
            const pentatonic = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25]; // C major pentatonic
            const randomFreq = pentatonic[Math.floor(Math.random() * pentatonic.length)];
            this.playPluck(audioCtx, outputNode, randomFreq * 2, 0.3, 1.5, 'sine');
          }
        } else if (mood === 'retro_warmth') {
          // Retro Synth: Warm analog filter sweeps
          if (step % 8 === 0) {
            this.playChord(audioCtx, outputNode, [130.81, 196.00, 246.94, 293.66], 3.8, 'triangle'); // Cmaj9 warmth
          }
        } else if (mood === 'horror_pulse') {
          // Dissonant low frequency pulse
          if (step % 2 === 0) {
            this.playPluck(audioCtx, outputNode, 40, 0.1, 0.8, 'sawtooth');
            this.playPluck(audioCtx, outputNode, 41.5, 0.1, 0.8, 'sine'); // Dissonant beating frequencies
          }
        }
      } catch (e) {
        console.warn('Procedural synth scheduler slip:', e);
      }

      step++;
    };

    // Run scheduler loop every 250ms (quasi 120BPM 16th ticks)
    schedulePattern();
    this.intervalId = setInterval(schedulePattern, 250);
  }

  public stopMusic() {
    this.isSynthesizing = false;
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    // Fade out active oscillating channels
    this.activeNoteNodes.forEach((node: any) => {
      try {
        node.stop();
      } catch (err) {}
    });
    this.activeNoteNodes = [];
  }

  // Trigger individual ambient notes
  private playPluck(ctx: AudioContext, output: AudioNode, freq: number, attack: number, decay: number, type: OscillatorType) {
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(type === 'sawtooth' ? 400 : 1200, ctx.currentTime);

    gainNode.gain.setValueAtTime(0, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.35, ctx.currentTime + attack);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + attack + decay);

    osc.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(output);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + attack + decay + 0.1);

    this.activeNoteNodes.push(osc);
    setTimeout(() => {
      this.activeNoteNodes = this.activeNoteNodes.filter(n => n !== osc);
    }, (attack + decay + 0.5) * 1000);
  }

  // Sweep full chord sets
  private playChord(ctx: AudioContext, output: AudioNode, freqs: number[], duration: number, type: OscillatorType) {
    freqs.forEach(f => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = type;
      osc.frequency.setValueAtTime(f, ctx.currentTime);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(800, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + duration);

      gainNode.gain.setValueAtTime(0, ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.5);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

      osc.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(output);

      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + duration);

      this.activeNoteNodes.push(osc);
      setTimeout(() => {
        this.activeNoteNodes = this.activeNoteNodes.filter(n => n !== osc);
      }, (duration + 0.5) * 1000);
    });
  }

  // Synthesize voice narration using Web Speech Synthesis combined with Web Audio routing if available
  public playVoiceOverlay(text: string, voiceName: string, rate: number, pitch: number, volume: number): Promise<void> {
    return new Promise((resolve) => {
      if (!('speechSynthesis' in window)) {
        console.warn('Speech synthesis unavailable');
        resolve();
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);

      // Load matching system voice
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        let matchedVoice = null;
        if (voiceName === 'hindi') {
          utterance.lang = 'hi-IN';
          matchedVoice = voices.find(v => 
            v.lang.toLowerCase().includes('hi-') || 
            v.lang.toLowerCase().includes('hi_') || 
            v.name.toLowerCase().includes('hindi') ||
            v.name.toLowerCase().includes('hi')
          );
        } else if (voiceName === 'nepali') {
          utterance.lang = 'ne-NP';
          matchedVoice = voices.find(v => 
            v.lang.toLowerCase().includes('ne-') || 
            v.lang.toLowerCase().includes('ne_') || 
            v.name.toLowerCase().includes('nepali') ||
            v.name.toLowerCase().includes('ne')
          );
          // If no native Nepali voice is found on the client device, fall back to Hindi for Devanagari phonetics
          if (!matchedVoice) {
            console.log('No native Nepali voice detected. Falling back to Hindi voice for Devanagari script pronunciation compatibility.');
            matchedVoice = voices.find(v => 
              v.lang.toLowerCase().includes('hi-') || 
              v.lang.toLowerCase().includes('hi_') || 
              v.name.toLowerCase().includes('hindi') ||
              v.name.toLowerCase().includes('hi')
            );
            if (matchedVoice) {
              utterance.lang = 'hi-IN';
            }
          }
        } else {
          matchedVoice = voices.find(v => v.name.toLowerCase().includes(voiceName.toLowerCase()));
          if (!matchedVoice && voiceName === 'female') {
            matchedVoice = voices.find(v => v.name.toLowerCase().includes('google us english') || v.name.toLowerCase().includes('zira') || v.name.toLowerCase().includes('female') || v.name.toLowerCase().includes('samantha'));
          }
          if (!matchedVoice && voiceName === 'male') {
            matchedVoice = voices.find(v => v.name.toLowerCase().includes('david') || v.name.toLowerCase().includes('natural') || v.name.toLowerCase().includes('male') || v.name.toLowerCase().includes('mark'));
          }
        }

        if (matchedVoice) {
          utterance.voice = matchedVoice;
        }
      } else {
        // Fallback lang settings if voices have not loaded yet (Safari/Chrome delay)
        if (voiceName === 'hindi') {
          utterance.lang = 'hi-IN';
        } else if (voiceName === 'nepali') {
          utterance.lang = 'ne-NP';
        }
      }

      utterance.rate = rate; // 0.8 to 1.5
      utterance.pitch = pitch; // 0.5 to 2
      utterance.volume = volume; // 0 to 1

      utterance.onend = () => {
        resolve();
      };

      utterance.onerror = (e) => {
        console.warn('Voice overlay synthesis slip', e);
        resolve();
      };

      window.speechSynthesis.speak(utterance);
    });
  }

  public stopVoice() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }
}

export const audioSynthEngine = new AudioSynthEngine();
