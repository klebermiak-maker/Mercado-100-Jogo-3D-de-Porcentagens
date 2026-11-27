const MUTE_STORAGE_KEY = 'mercado100_sfx_muted';

class SoundEffectsManager {
  private ctx: AudioContext | null = null;
  private _muted = false;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        this._muted = localStorage.getItem(MUTE_STORAGE_KEY) === 'true';
      } catch {
        this._muted = false;
      }
    }
  }

  public get muted(): boolean {
    return this._muted;
  }

  public set muted(value: boolean) {
    this._muted = value;
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(MUTE_STORAGE_KEY, String(value));
      } catch {
        // ignore storage errors
      }
    }
  }

  private ensureContext(): AudioContext | null {
    if (this._muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    ctx: AudioContext,
    options: {
      type: OscillatorType;
      startFreq: number;
      endFreq?: number;
      startTime: number;
      duration: number;
      peakGain: number;
    }
  ): void {
    const { type, startFreq, endFreq, startTime, duration, peakGain } = options;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.012, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  /** Som curto e lúdico ao clicar diretamente em uma opção de resposta */
  public playChoiceClick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(ctx, {
      type: 'triangle',
      startFreq: 480,
      endFreq: 720,
      startTime: now,
      duration: 0.075,
      peakGain: 0.13,
    });
    this.playTone(ctx, {
      type: 'sine',
      startFreq: 960,
      endFreq: 1120,
      startTime: now + 0.018,
      duration: 0.06,
      peakGain: 0.06,
    });
  }

  /** Som leve ao tocar/segurar uma etiqueta antes de arrastar */
  public playPickup(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(ctx, {
      type: 'triangle',
      startFreq: 350,
      endFreq: 510,
      startTime: now,
      duration: 0.07,
      peakGain: 0.1,
    });
  }

  /** Som lúdico de elevação quando o item começa a ser arrastado na interface 3D */
  public playDragStart(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(ctx, {
      type: 'sine',
      startFreq: 380,
      endFreq: 690,
      startTime: now,
      duration: 0.11,
      peakGain: 0.11,
    });
    this.playTone(ctx, {
      type: 'triangle',
      startFreq: 570,
      endFreq: 860,
      startTime: now + 0.03,
      duration: 0.08,
      peakGain: 0.06,
    });
  }

  /** Som alegre de leitor de caixa ao passar o item sobre a zona de soltura / Caixa 3D */
  public playDropZoneEnter(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(ctx, {
      type: 'sine',
      startFreq: 784,
      startTime: now,
      duration: 0.055,
      peakGain: 0.09,
    });
    this.playTone(ctx, {
      type: 'sine',
      startFreq: 1046.5,
      startTime: now + 0.048,
      duration: 0.08,
      peakGain: 0.1,
    });
  }

  /** Som suave quando o item arrastado volta ao lugar sem ser solto no caixa */
  public playDragCancel(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(ctx, {
      type: 'triangle',
      startFreq: 360,
      endFreq: 240,
      startTime: now,
      duration: 0.09,
      peakGain: 0.08,
    });
  }

  /** Toque sutil de madeira ao girar/interagir diretamente com a cena 3D */
  public playSceneInteract(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(ctx, {
      type: 'sine',
      startFreq: 290,
      endFreq: 390,
      startTime: now,
      duration: 0.06,
      peakGain: 0.06,
    });
  }

  /** Clique leve para controles deslizantes e abas */
  public playTick(pitchFactor = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(ctx, {
      type: 'sine',
      startFreq: 330 + pitchFactor * 250,
      startTime: now,
      duration: 0.045,
      peakGain: 0.065,
    });
  }

  /** Batida curta de cronômetro nos últimos segundos do Duelo de Velocidade */
  public playCountdownTick(urgent = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(ctx, {
      type: urgent ? 'triangle' : 'sine',
      startFreq: urgent ? 880 : 620,
      endFreq: urgent ? 740 : 560,
      startTime: now,
      duration: 0.065,
      peakGain: urgent ? 0.1 : 0.065,
    });
  }

  /** Fanfarra curta de largada ao iniciar um Duelo de Velocidade */
  public playDuelStart(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, idx) => {
      this.playTone(ctx, {
        type: 'triangle',
        startFreq: freq,
        startTime: now + idx * 0.06,
        duration: idx === 3 ? 0.24 : 0.12,
        peakGain: 0.12,
      });
    });
  }

  /** Comemoração lúdica completa ao acertar: sino de caixa registradora + arpejo + moedas */
  public playCelebration(streak = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Pequeno aumento de brilho conforme a sequência de acertos sobe
    const pitchBoost = Math.pow(1.03, Math.min(streak - 1, 5));

    // 1. Arpejo alegre estilo xilofone/marimba (Dó - Mi - Sol - Dó agudo)
    const melody = [523.25, 659.25, 783.99, 1046.5];
    melody.forEach((freq, idx) => {
      this.playTone(ctx, {
        type: idx === 3 ? 'sine' : 'triangle',
        startFreq: freq * pitchBoost,
        startTime: now + idx * 0.062,
        duration: idx === 3 ? 0.34 : 0.22,
        peakGain: 0.14,
      });
    });

    // 2. Sino "tchim!" de caixa registradora sincronizado com a gaveta 3D abrindo
    const bellStart = now + 0.19;
    this.playTone(ctx, {
      type: 'sine',
      startFreq: 2093 * pitchBoost,
      startTime: bellStart,
      duration: 0.42,
      peakGain: 0.085,
    });
    this.playTone(ctx, {
      type: 'sine',
      startFreq: 2637 * pitchBoost,
      startTime: bellStart + 0.015,
      duration: 0.36,
      peakGain: 0.055,
    });

    // 3. Tilintar curto de moedas 3D voando
    [0.28, 0.35, 0.43].forEach((offset, idx) => {
      this.playTone(ctx, {
        type: 'sine',
        startFreq: (1567.98 + idx * 220) * pitchBoost,
        startTime: now + offset,
        duration: 0.11,
        peakGain: 0.045,
      });
    });
  }

  public playDropCorrect(): void {
    this.playCelebration(1);
  }

  public playDropWrong(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(ctx, {
      type: 'sine',
      startFreq: 250,
      endFreq: 165,
      startTime: now,
      duration: 0.22,
      peakGain: 0.13,
    });
  }

  public playLevelUp(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5];
    notes.forEach((freq, idx) => {
      this.playTone(ctx, {
        type: idx >= 4 ? 'sine' : 'triangle',
        startFreq: freq,
        startTime: now + idx * 0.072,
        duration: idx === notes.length - 1 ? 0.46 : 0.3,
        peakGain: 0.14,
      });
    });
    // Brilho metálico final
    this.playTone(ctx, {
      type: 'sine',
      startFreq: 2637,
      startTime: now + 0.38,
      duration: 0.45,
      peakGain: 0.075,
    });
  }
}

export const sfx = new SoundEffectsManager();
