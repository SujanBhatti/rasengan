// =============================================================================
// Chakra Audio Engine - Original Procedural Synthesizer for Rasengan AR
// Web Audio API based: 100% original anime-inspired sound effects.
// Zero copyrighted audio files or extracted Naruto samples.
// =============================================================================

export class ChakraAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.isMuted = false;
    this.isInitialized = false;

    // Current operating mode: 'none' | 'rasengan' | 'rasenshuriken'
    this.currentMode = 'none';

    // ---------------------------------------------------------------------------
    // Rasengan Audio Nodes (Deep rotating chakra hum & vortex resonance)
    // ---------------------------------------------------------------------------
    this.rasengan = {
      gainNode: null,
      subOsc: null,         // Deep fundamental sub-bass
      bodyOsc: null,        // Mid sawtooth resonance
      harmonicOsc: null,    // Detuned chakra overtone
      filter: null,         // Lowpass / bandpass filter
      lfo: null,            // Rotating vortex modulator
      lfoGain: null,
      burstGain: null,
      wasFull: false
    };

    // ---------------------------------------------------------------------------
    // Rasen Shuriken Audio Nodes (High-pitch spinning blade & slicing wind texture)
    // ---------------------------------------------------------------------------
    this.shuriken = {
      gainNode: null,
      whistleOsc1: null,    // High turbine whistle 1
      whistleOsc2: null,    // High turbine whistle 2 (detuned)
      filter: null,         // Resonant bandpass
      windNoise: null,      // Procedural wind/blade-slicing noise generator
      windFilter: null,     // Bandpass tracking blade pass frequency
      windGain: null,
      bladeLfo: null,       // 4-blade aerodynamic chopping modulator
      bladeLfoGain: null,
      wasFull: false
    };

    // Custom asset registry (allows user to drop in optional sound files)
    this.customSounds = {};
  }

  /**
   * Initializes AudioContext upon user gesture (ensures browser autoplay compliance)
   */
  async init() {
    if (this.isInitialized) return;

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) {
        console.warn('Web Audio API is not supported in this browser.');
        return;
      }

      this.ctx = new AudioCtx();

      // Master output with dynamics limiter
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.85, this.ctx.currentTime);

      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-18, this.ctx.currentTime);
      compressor.knee.setValueAtTime(12, this.ctx.currentTime);
      compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
      compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
      compressor.release.setValueAtTime(0.15, this.ctx.currentTime);

      this.masterGain.connect(compressor);
      compressor.connect(this.ctx.destination);

      this.setupRasenganNodes();
      this.setupShurikenNodes();

      this.isInitialized = true;
      console.log('Chakra Audio Engine initialized.');
    } catch (e) {
      console.error('Failed to initialize Chakra Audio Engine:', e);
    }
  }

  /**
   * Resume audio context on user interaction
   */
  async resume() {
    if (!this.isInitialized) {
      await this.init();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
  }

  /**
   * Builds the Rasengan procedural synthesizer graph
   */
  setupRasenganNodes() {
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Rasengan Master Gain (defaults to 0 volume)
    const rGain = ctx.createGain();
    rGain.gain.setValueAtTime(0, now);
    rGain.connect(this.masterGain);
    this.rasengan.gainNode = rGain;

    // Resonant Filter
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, now);
    filter.Q.setValueAtTime(4.5, now);
    filter.connect(rGain);
    this.rasengan.filter = filter;

    // Sub-bass oscillator (65 Hz)
    const sub = ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(68, now);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.7, now);
    sub.connect(subGain);
    subGain.connect(filter);
    sub.start();
    this.rasengan.subOsc = sub;

    // Mid body oscillator (136 Hz sawtooth)
    const body = ctx.createOscillator();
    body.type = 'sawtooth';
    body.frequency.setValueAtTime(136, now);
    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.35, now);
    body.connect(bodyGain);
    bodyGain.connect(filter);
    body.start();
    this.rasengan.bodyOsc = body;

    // Chakra overtone oscillator (204 Hz)
    const harm = ctx.createOscillator();
    harm.type = 'sine';
    harm.frequency.setValueAtTime(204, now);
    harm.detune.setValueAtTime(8, now);
    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.4, now);
    harm.connect(harmGain);
    harmGain.connect(filter);
    harm.start();
    this.rasengan.harmonicOsc = harm;

    // Vortex LFO (simulates rapid rotational spinning)
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(8, now);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(80, now);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();
    this.rasengan.lfo = lfo;
    this.rasengan.lfoGain = lfoGain;
  }

  /**
   * Builds the Rasen Shuriken procedural synthesizer graph
   */
  setupShurikenNodes() {
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Shuriken Master Gain (defaults to 0 volume)
    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(0, now);
    sGain.connect(this.masterGain);
    this.shuriken.gainNode = sGain;

    // High Whistle 1 (high turbine whine)
    const w1 = ctx.createOscillator();
    w1.type = 'sawtooth';
    w1.frequency.setValueAtTime(380, now);
    const w1Gain = ctx.createGain();
    w1Gain.gain.setValueAtTime(0.25, now);
    w1.connect(w1Gain);
    w1.start();
    this.shuriken.whistleOsc1 = w1;

    // High Whistle 2 (detuned harmonic)
    const w2 = ctx.createOscillator();
    w2.type = 'triangle';
    w2.frequency.setValueAtTime(760, now);
    w2.detune.setValueAtTime(14, now);
    const w2Gain = ctx.createGain();
    w2Gain.gain.setValueAtTime(0.3, now);
    w2.connect(w2Gain);
    w2.start();
    this.shuriken.whistleOsc2 = w2;

    // Whistle Filter
    const wFilter = ctx.createBiquadFilter();
    wFilter.type = 'bandpass';
    wFilter.frequency.setValueAtTime(650, now);
    wFilter.Q.setValueAtTime(3.5, now);
    w1Gain.connect(wFilter);
    w2Gain.connect(wFilter);
    wFilter.connect(sGain);
    this.shuriken.filter = wFilter;

    // Wind Noise Generator (procedural white noise for wind/blade slicing texture)
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.setValueAtTime(1600, now);
    windFilter.Q.setValueAtTime(4.0, now);

    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0.22, now);

    whiteNoise.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(sGain);
    whiteNoise.start();

    this.shuriken.windNoise = whiteNoise;
    this.shuriken.windFilter = windFilter;
    this.shuriken.windGain = windGain;

    // 4-blade Aerodynamic Chopping LFO
    const bladeLfo = ctx.createOscillator();
    bladeLfo.type = 'sine';
    bladeLfo.frequency.setValueAtTime(12, now);
    const bladeLfoGain = ctx.createGain();
    bladeLfoGain.gain.setValueAtTime(350, now);
    bladeLfo.connect(bladeLfoGain);
    bladeLfoGain.connect(windFilter.frequency);
    bladeLfo.start();

    this.shuriken.bladeLfo = bladeLfo;
    this.shuriken.bladeLfoGain = bladeLfoGain;
  }

  /**
   * Main audio update loop called per animation frame
   * Modulates frequency, volume, and filter characteristics without recreating nodes
   *
   * @param {string} mode 'rasengan' | 'rasenshuriken' | 'none'
   * @param {number} charge [0..1]
   * @param {boolean} isFullyCharged
   * @param {number} opacity [0..1]
   */
  update(mode, charge, isFullyCharged, opacity) {
    if (!this.isInitialized || !this.ctx || this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const timeConstant = 0.08;

    // 1. Rasengan Sound Processing
    if (mode === 'rasengan' && opacity > 0.02) {
      // Volume: low hum at start (0.12), increasing intensity up to ~0.65
      const targetGain = opacity * (0.12 + 0.53 * charge);
      this.rasengan.gainNode.gain.setTargetAtTime(targetGain, now, timeConstant);

      // Pitch: rises smoothly as charge increases (fundamental 68Hz -> 105Hz)
      const subPitch = 68 + 37 * charge;
      this.rasengan.subOsc.frequency.setTargetAtTime(subPitch, now, timeConstant);
      this.rasengan.bodyOsc.frequency.setTargetAtTime(subPitch * 2, now, timeConstant);
      this.rasengan.harmonicOsc.frequency.setTargetAtTime(subPitch * 3, now, timeConstant);

      // Filter: opens up from 320 Hz to 2200 Hz
      const cutoff = 320 + 1880 * Math.pow(charge, 1.3);
      this.rasengan.filter.frequency.setTargetAtTime(cutoff, now, timeConstant);

      // Rotation LFO: spins faster (8 Hz -> 28 Hz)
      const lfoSpeed = 8 + 20 * charge;
      this.rasengan.lfo.frequency.setTargetAtTime(lfoSpeed, now, timeConstant);
      this.rasengan.lfoGain.gain.setTargetAtTime(80 + 220 * charge, now, timeConstant);

      // 100% Burst Trigger: play once on reaching full charge
      if (isFullyCharged && !this.rasengan.wasFull) {
        this.triggerRasenganBurst();
      }
      this.rasengan.wasFull = isFullyCharged;
    } else {
      // Smooth fade-out when Rasengan is inactive
      this.rasengan.gainNode.gain.setTargetAtTime(0, now, 0.12);
      this.rasengan.wasFull = false;
    }

    // 2. Rasen Shuriken Sound Processing
    if (mode === 'rasenshuriken' && opacity > 0.02) {
      // Volume: rises with charge
      const targetGain = opacity * (0.14 + 0.55 * charge);
      this.shuriken.gainNode.gain.setTargetAtTime(targetGain, now, timeConstant);

      // High whistle pitch: rises from 380 Hz to 680 Hz
      const whistlePitch = 380 + 300 * charge;
      this.shuriken.whistleOsc1.frequency.setTargetAtTime(whistlePitch, now, timeConstant);
      this.shuriken.whistleOsc2.frequency.setTargetAtTime(whistlePitch * 2, now, timeConstant);

      // Whistle filter
      const wCutoff = 650 + 1200 * charge;
      this.shuriken.filter.frequency.setTargetAtTime(wCutoff, now, timeConstant);

      // Wind slicing noise: intensity and frequency increase with charge
      const windCutoff = 1600 + 2400 * charge;
      this.shuriken.windFilter.frequency.setTargetAtTime(windCutoff, now, timeConstant);
      this.shuriken.windGain.gain.setTargetAtTime(0.18 + 0.32 * charge, now, timeConstant);

      // 4-blade chopping speed: accelerates from 12 Hz to 42 Hz
      const bladeSpeed = 12 + 30 * charge;
      this.shuriken.bladeLfo.frequency.setTargetAtTime(bladeSpeed, now, timeConstant);
      this.shuriken.bladeLfoGain.gain.setTargetAtTime(350 + 750 * charge, now, timeConstant);

      // 100% Burst Trigger: play once on reaching full charge
      if (isFullyCharged && !this.shuriken.wasFull) {
        this.triggerShurikenBurst();
      }
      this.shuriken.wasFull = isFullyCharged;
    } else {
      // Smooth fade-out when Rasen Shuriken is inactive
      this.shuriken.gainNode.gain.setTargetAtTime(0, now, 0.12);
      this.shuriken.wasFull = false;
    }
  }

  /**
   * Rasengan 100% Critical Mass Energy Burst Sound (Deep bass explosion & resonant chakra flare)
   */
  triggerRasenganBurst() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Sub drop pulse
    const burstOsc = this.ctx.createOscillator();
    burstOsc.type = 'sine';
    burstOsc.frequency.setValueAtTime(140, now);
    burstOsc.frequency.exponentialRampToValueAtTime(38, now + 0.38);

    const burstGain = this.ctx.createGain();
    burstGain.gain.setValueAtTime(0.75, now);
    burstGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    burstOsc.connect(burstGain);
    burstGain.connect(this.masterGain);

    burstOsc.start(now);
    burstOsc.stop(now + 0.45);

    // Resonant sweep
    const sweep = this.ctx.createOscillator();
    sweep.type = 'sawtooth';
    sweep.frequency.setValueAtTime(300, now);
    sweep.frequency.exponentialRampToValueAtTime(1200, now + 0.2);

    const sweepFilter = this.ctx.createBiquadFilter();
    sweepFilter.type = 'bandpass';
    sweepFilter.frequency.setValueAtTime(800, now);
    sweepFilter.Q.setValueAtTime(6.0, now);

    const sweepGain = this.ctx.createGain();
    sweepGain.gain.setValueAtTime(0.4, now);
    sweepGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    sweep.connect(sweepFilter);
    sweepFilter.connect(sweepGain);
    sweepGain.connect(this.masterGain);

    sweep.start(now);
    sweep.stop(now + 0.32);
  }

  /**
   * Rasen Shuriken 100% Critical Mass Energy Burst Sound (Sharp sonic wind crack & blade shockwave)
   */
  triggerShurikenBurst() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // High sonic blade crack (filtered noise transient)
    const crackBuffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.25, this.ctx.sampleRate);
    const data = crackBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.04));
    }

    const crackSource = this.ctx.createBufferSource();
    crackSource.buffer = crackBuffer;

    const crackFilter = this.ctx.createBiquadFilter();
    crackFilter.type = 'highpass';
    crackFilter.frequency.setValueAtTime(1400, now);

    const crackGain = this.ctx.createGain();
    crackGain.gain.setValueAtTime(0.85, now);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    crackSource.connect(crackFilter);
    crackFilter.connect(crackGain);
    crackGain.connect(this.masterGain);

    crackSource.start(now);

    // High resonant whistle chime flare
    const chime = this.ctx.createOscillator();
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(1400, now);
    chime.frequency.exponentialRampToValueAtTime(500, now + 0.35);

    const chimeGain = this.ctx.createGain();
    chimeGain.gain.setValueAtTime(0.6, now);
    chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    chime.connect(chimeGain);
    chimeGain.connect(this.masterGain);

    chime.start(now);
    chime.stop(now + 0.38);
  }

  /**
   * Optional custom sound file loader
   * Drop any local .wav or .mp3 files into the project and load them here:
   * e.g., audio.loadCustomSound('burst', './assets/burst.mp3')
   */
  async loadCustomSound(name, url) {
    if (!this.ctx) await this.init();
    try {
      const response = await fetch(url);
      const arrayBuffer = await response.arrayBuffer();
      const audioBuffer = await this.ctx.decodeAudioData(arrayBuffer);
      this.customSounds[name] = audioBuffer;
      console.log(`Custom sound loaded: ${name}`);
    } catch (err) {
      console.warn(`Could not load custom sound ${name} from ${url}:`, err);
    }
  }

  /**
   * Play an optionally loaded custom sound
   */
  playCustomSound(name, volume = 1.0) {
    if (!this.customSounds[name] || !this.ctx) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.customSounds[name];
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    src.connect(gain);
    gain.connect(this.masterGain);
    src.start();
  }

  /**
   * Full reset / stop on camera halt
   */
  reset() {
    if (this.rasengan.gainNode && this.ctx) {
      this.rasengan.gainNode.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
    if (this.shuriken.gainNode && this.ctx) {
      this.shuriken.gainNode.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
    this.rasengan.wasFull = false;
    this.shuriken.wasFull = false;
    this.currentMode = 'none';
  }
}
