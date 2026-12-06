import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import type { CourseTrack, DeviceSoundProfile, SoundStyle } from '../types/index.ts';

/**
 * Low-latency Web Audio API sound synthesizer & audio resource manager.
 * - Reuses a single AudioContext and a pre-allocated white-noise AudioBuffer.
 * - Enforces minimum cooldown between rapid keystrokes to avoid audio distortion.
 * - Cuts off immediately when master or category toggles are disabled.
 */
class TypingSoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private masterGain: GainNode | null = null;
  private lastKeySoundAt = 0;
  private lastErrorSoundAt = 0;
  private readonly keyCooldownMs = 24;
  private readonly errorCooldownMs = 70;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this.buildNoiseBuffer(this.ctx);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // Browser may block resume before direct gesture; next keystroke unlocks cleanly
      });
    }
    return this.ctx;
  }

  private buildNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.08);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleRate * 0.012));
    }
    return buffer;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public isMuted(profile: DeviceSoundProfile): boolean {
    return !profile.masterEnabled || profile.volume <= 0.01;
  }

  public playKeystroke(
    profile: DeviceSoundProfile,
    options: { correct: boolean; isSpace?: boolean; track?: CourseTrack }
  ): void {
    if (this.isMuted(profile)) return;

    const nowMs = performance.now();
    if (!options.correct) {
      if (nowMs - this.lastErrorSoundAt < this.errorCooldownMs) return;
      this.lastErrorSoundAt = nowMs;
      if (profile.errorCueEnabled) {
        this.synthesizeError(profile.volume);
      }
      void this.triggerHaptic(profile, 'error', options.track);
      return;
    }

    if (nowMs - this.lastKeySoundAt < this.keyCooldownMs) return;
    this.lastKeySoundAt = nowMs;

    if (profile.typingEnabled) {
      this.synthesizeKey(profile.soundStyle, profile.volume, Boolean(options.isSpace));
    }

    if (profile.correctCueEnabled && options.isSpace) {
      this.synthesizeSoftConfirm(profile.volume * 0.55);
    }

    void this.triggerHaptic(profile, 'light', options.track);
  }

  public playPreviewStyle(style: SoundStyle, volume: number): void {
    if (volume <= 0.01) return;
    this.synthesizeKey(style, volume, false);
  }

  public playLessonComplete(profile: DeviceSoundProfile): void {
    if (this.isMuted(profile) || !profile.achievementCueEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.14 * profile.volume, now + idx * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.28);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.3);
    });

    void this.triggerHaptic(profile, 'success');
  }

  public playAchievementUnlock(profile: DeviceSoundProfile): void {
    if (this.isMuted(profile) || !profile.achievementCueEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const notes = [587.33, 739.99, 880, 1174.66];
    const now = ctx.currentTime;
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.16 * profile.volume, now + idx * 0.07 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.07 + 0.35);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.36);
    });
  }

  private synthesizeKey(style: SoundStyle, volume: number, isSpace: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const vol = Math.min(1, Math.max(0, volume));

    if (style === 'mechanical') {
      // Tactile switch click + bottom-out thock
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(isSpace ? 1150 : 2100 + Math.random() * 250, now);
      filter.Q.setValueAtTime(1.8, now);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.24 * vol, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.masterGain);
      noise.start(now);

      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isSpace ? 135 : 190 + Math.random() * 22, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.035);
      const oGain = ctx.createGain();
      oGain.gain.setValueAtTime(0.16 * vol, now);
      oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

      osc.connect(oGain);
      oGain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.045);
      return;
    }

    if (style === 'soft') {
      // Cushioned soft membrane / mobile tap
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isSpace ? 220 : 320 + Math.random() * 35, now);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.028);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.14 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.035);
      return;
    }

    // Classic crisp snap
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(isSpace ? 1400 : 2800, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.18 * vol, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);
  }

  private synthesizeSoftConfirm(volume: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.05 * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  private synthesizeError(volume: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(98, now + 0.09);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.16 * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  private async triggerHaptic(
    profile: DeviceSoundProfile,
    kind: 'light' | 'error' | 'success',
    track?: CourseTrack
  ): Promise<void> {
    if (!profile.hapticsEnabled) return;
    try {
      if (Capacitor.isNativePlatform()) {
        if (kind === 'light') {
          await Haptics.impact({ style: ImpactStyle.Light });
        } else if (kind === 'error') {
          await Haptics.notification({ type: NotificationType.Warning });
        } else {
          await Haptics.notification({ type: NotificationType.Success });
        }
      } else if (track === 'mobile' && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(kind === 'error' ? [18, 24, 18] : 8);
      }
    } catch {
      // Haptics unavailable on current browser/hardware
    }
  }

  public dispose(): void {
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close().catch(() => {});
    }
    this.ctx = null;
    this.masterGain = null;
    this.noiseBuffer = null;
  }
}

export const soundEngine = new TypingSoundEngine();
