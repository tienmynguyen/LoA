import * as THREE from 'three';

/**
 * SoundGenerator
 * Procedural audio synthesis system using the Web Audio API.
 * Synthesizes combat slashes, magical spells, and explosive boom sounds
 * with real-time distance-based attenuation, air absorption (filtering), and stereo panning.
 */
// Note frequencies mapping for musical pitch synthesis
const NOTE_FREQS = {
    'A2': 110.00, 'B2': 123.47, 'C2': 65.41, 'D2': 73.42, 'E2': 82.41, 'F2': 87.31, 'G2': 98.00,
    'A3': 220.00, 'B3': 246.94, 'C3': 130.81, 'D3': 146.83, 'E3': 164.81, 'F3': 174.61, 'G3': 196.00,
    'C4': 261.63, 'D4': 293.66, 'E4': 329.63, 'F4': 349.23, 'G4': 392.00, 'A4': 440.00, 'B4': 493.88
};

export class SoundGenerator {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.noiseBuffer = null;
        
        // BGM variables
        this.bgmPlaying = false;
        this.bgmStep = 0;
        this.bgmTimeout = null;
        this.activeBgmNodes = [];

        // Flag to check if initialization has occurred
        this.initialized = false;
    }

    /**
     * Lazy initialize the AudioContext upon first user interaction
     */
    init() {
        if (this.initialized) return;

        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioCtx();
            
            // Master gain to prevent clipping
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.setValueAtTime(0.4, this.ctx.currentTime); // 40% master volume
            this.masterGain.connect(this.ctx.destination);

            // Generate White Noise Buffer for explosions/wind
            this._createNoiseBuffer();

            this.initialized = true;
            console.log("🔊 [SoundGenerator] Web Audio API context initialized.");
        } catch (e) {
            console.warn("⚠️ [SoundGenerator] Web Audio API not supported:", e);
        }
    }

    /**
     * Resume AudioContext if suspended (browser security policy)
     */
    resume() {
        if (!this.initialized) {
            this.init();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().then(() => {
                console.log("🔊 [SoundGenerator] AudioContext resumed successfully.");
            });
        }
    }

    /**
     * Create a pre-rendered 2-second mono White Noise buffer
     */
    _createNoiseBuffer() {
        if (!this.ctx) return;
        const bufferSize = 2 * this.ctx.sampleRate; // 2 seconds
        this.noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
    }

    /**
     * Calculates spatial audio feedback (volume, stereo pan, lowpass air absorption)
     * based on distance and direction from emitter to camera.
     * 
     * @param {THREE.Vector3|object} sourcePos - Position of emitter
     * @returns {object} spatial settings: { volume, pan, cutoff }
     */
    _getSpatialSettings(sourcePos) {
        if (!this.ctx || !sourcePos) {
            return { volume: 1.0, pan: 0.0, cutoff: 20000 };
        }

        const camera = window.camera;
        if (!camera) {
            return { volume: 1.0, pan: 0.0, cutoff: 20000 };
        }

        // Compute 3D distance
        const sx = sourcePos.x ?? 0;
        const sy = sourcePos.y ?? 0;
        const sz = sourcePos.z ?? 0;
        const emitterVec = new THREE.Vector3(sx, sy, sz);
        const dist = emitterVec.distanceTo(camera.position);

        // Distance attenuation: linear/quadratic falloff
        const maxDistance = 48.0;
        const distanceRatio = Math.max(0, Math.min(1, dist / maxDistance));
        
        // Volume: quadratic falloff (quieter at range)
        const volume = Math.pow(1 - distanceRatio, 2.0);

        // Air Absorption: Low-pass filter rolls off higher frequencies with distance
        // Distant sounds are muffled, close sounds are bright
        const cutoff = 18000 * Math.pow(1 - distanceRatio, 1.5) + 300;

        // Stereo Panning: relative to camera follow focus anchor
        let pan = 0.0;
        if (window.cameraFollow && window.cameraFollow._lookAt) {
            const dx = sx - window.cameraFollow._lookAt.x;
            // Map dx (e.g. -20 to +20) to pan (-0.75 to +0.75) for pleasant spatial separation
            pan = Math.max(-0.75, Math.min(0.75, dx / 22.0));
        }

        return { volume, pan, cutoff };
    }

    /**
     * Create standard node chain: Source -> Filter -> Gain -> Panner -> Master
     */
    _createChain(spatial) {
        const time = this.ctx.currentTime;
        
        // 1. Filter Node (Air Absorption & Cutoff tuning)
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(spatial.cutoff, time);

        // 2. Gain Node (ADSR Envelope)
        const gainNode = this.ctx.createGain();
        gainNode.gain.setValueAtTime(0.0, time);

        // 3. Stereo Panner Node
        const panner = this.ctx.createStereoPanner();
        panner.pan.setValueAtTime(spatial.pan, time);

        // Connections
        filter.connect(gainNode);
        gainNode.connect(panner);
        panner.connect(this.masterGain);

        return { filter, gainNode, panner };
    }

    /**
     * Generate procedural basic attack slash/shot sound.
     * 
     * @param {object} sourcePos - Position vector {x,y,z}
     * @param {string} weaponType - "heavy" (Garen), "sharp" (Yasuo), "ranged" (Ashe/Minions)
     */
    generateAttackSound(sourcePos, weaponType = 'ranged') {
        this.resume();
        if (!this.ctx) return;

        const spatial = this._getSpatialSettings(sourcePos);
        if (spatial.volume <= 0.01) return; // Silent, skip synthesis

        const time = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const { filter, gainNode } = this._createChain(spatial);
        osc.connect(filter);

        let duration = 0.1;

        if (weaponType === 'heavy') {
            // Garen: Heavy, sweeping sword slash
            osc.type = 'sawtooth';
            // Sweep frequency downwards from 160Hz to 40Hz
            osc.frequency.setValueAtTime(160, time);
            osc.frequency.exponentialRampToValueAtTime(40, time + 0.16);

            // ADSR Envelope
            duration = 0.18;
            gainNode.gain.setValueAtTime(0.0, time);
            gainNode.gain.linearRampToValueAtTime(0.65 * spatial.volume, time + 0.02); // fast attack
            gainNode.gain.exponentialRampToValueAtTime(0.0001, time + duration); // decay
            
        } else if (weaponType === 'sharp') {
            // Yasuo: Swift, high-pitched steel sword slash
            osc.type = 'sawtooth';
            // Sweep frequency downwards from 600Hz to 150Hz
            osc.frequency.setValueAtTime(600, time);
            osc.frequency.exponentialRampToValueAtTime(150, time + 0.07);

            // ADSR Envelope
            duration = 0.08;
            gainNode.gain.setValueAtTime(0.0, time);
            gainNode.gain.linearRampToValueAtTime(0.45 * spatial.volume, time + 0.01); // ultra fast attack
            gainNode.gain.exponentialRampToValueAtTime(0.0001, time + duration);
            
        } else {
            // Ranged / standard shot: Soft whistle/thud
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(380, time);
            osc.frequency.exponentialRampToValueAtTime(120, time + 0.09);

            duration = 0.1;
            gainNode.gain.setValueAtTime(0.0, time);
            gainNode.gain.linearRampToValueAtTime(0.4 * spatial.volume, time + 0.015);
            gainNode.gain.exponentialRampToValueAtTime(0.0001, time + duration);
        }

        osc.start(time);
        osc.stop(time + duration);
    }

    /**
     * Generate a low-frequency procedural explosion for towers, Nexus, or boss deaths.
     * 
     * @param {object} sourcePos - Position vector {x,y,z}
     * @param {number} intensity - Scaling multiplier (1.0 default)
     */
    generateExplosion(sourcePos, intensity = 1.0) {
        this.resume();
        if (!this.ctx || !this.noiseBuffer) return;

        const spatial = this._getSpatialSettings(sourcePos);
        if (spatial.volume <= 0.01) return;

        const time = this.ctx.currentTime;
        const noiseSource = this.ctx.createBufferSource();
        noiseSource.buffer = this.noiseBuffer;

        const { filter, gainNode } = this._createChain(spatial);
        noiseSource.connect(filter);

        // Customize filter for a deep, booming explosion
        filter.type = 'lowpass';
        // Ramp down cutoff to create a muffling boom
        filter.frequency.setValueAtTime(600 * intensity, time);
        filter.frequency.exponentialRampToValueAtTime(30, time + 0.8 * intensity);
        
        // Optionally boost low end using a low shelf
        const lowShelf = this.ctx.createBiquadFilter();
        lowShelf.type = 'lowshelf';
        lowShelf.frequency.setValueAtTime(120, time);
        lowShelf.gain.setValueAtTime(8.0, time); // boost bass
        
        // Re-route chain: Noise -> lowpass filter -> lowShelf -> Gain
        noiseSource.disconnect(filter);
        noiseSource.connect(filter);
        filter.disconnect(gainNode);
        filter.connect(lowShelf);
        lowShelf.connect(gainNode);

        const duration = 0.95 * intensity;

        gainNode.gain.setValueAtTime(0.0, time);
        gainNode.gain.linearRampToValueAtTime(0.85 * spatial.volume, time + 0.04); // explosive rise
        gainNode.gain.exponentialRampToValueAtTime(0.0001, time + duration); // slow rumble decay

        noiseSource.start(time);
        noiseSource.stop(time + duration);
    }

    /**
     * Generate procedural skill spell effects
     * 
     * @param {object} sourcePos - Position vector {x,y,z}
     * @param {number} startFreq - Starting frequency
     * @param {number} endFreq - Ending frequency
     * @param {string} waveType - 'sine', 'triangle', 'square', 'sawtooth'
     * @param {number} duration - Time in seconds
     * @param {number} volumeMultiplier - Vol scaling
     */
    generateSkillSound(sourcePos, startFreq, endFreq, waveType = 'sine', duration = 0.3, volumeMultiplier = 0.6) {
        this.resume();
        if (!this.ctx) return;

        const spatial = this._getSpatialSettings(sourcePos);
        if (spatial.volume <= 0.01) return;

        const time = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        osc.type = waveType;

        const { filter, gainNode } = this._createChain(spatial);
        osc.connect(filter);

        osc.frequency.setValueAtTime(startFreq, time);
        if (endFreq !== startFreq) {
            osc.frequency.exponentialRampToValueAtTime(endFreq, time + duration);
        }

        gainNode.gain.setValueAtTime(0.0, time);
        gainNode.gain.linearRampToValueAtTime(volumeMultiplier * spatial.volume, time + 0.03); // fast attack
        gainNode.gain.exponentialRampToValueAtTime(0.0001, time + duration); // decay

        osc.start(time);
        osc.stop(time + duration);
    }

    /**
     * Generate wind swoosh sound for dash/windwall
     */
    generateWindSwoosh(sourcePos, duration = 0.4, volumeMultiplier = 0.5) {
        this.resume();
        if (!this.ctx || !this.noiseBuffer) return;

        const spatial = this._getSpatialSettings(sourcePos);
        if (spatial.volume <= 0.01) return;

        const time = this.ctx.currentTime;
        const noiseSource = this.ctx.createBufferSource();
        noiseSource.buffer = this.noiseBuffer;

        const { filter, gainNode } = this._createChain(spatial);
        noiseSource.connect(filter);

        // Bandpass filter to isolate wind frequency band
        filter.type = 'bandpass';
        filter.Q.setValueAtTime(2.0, time);
        filter.frequency.setValueAtTime(1000, time);
        filter.frequency.exponentialRampToValueAtTime(400, time + duration);

        gainNode.gain.setValueAtTime(0.0, time);
        gainNode.gain.linearRampToValueAtTime(volumeMultiplier * spatial.volume, time + 0.06);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, time + duration);

        noiseSource.start(time);
        noiseSource.stop(time + duration);
    }

    /**
     * Start the energetic procedural background music loop (Kick, Hats, Bassline, and Chord Stabs)
     */
    startBGM() {
        this.resume();
        if (!this.ctx || this.bgmPlaying) return;
        this.bgmPlaying = true;
        this.bgmStep = 0;
        
        console.log("🎵 [SoundGenerator] Starting energetic procedural BGM loop (128 BPM).");

        const bpm = 128;
        const beatDuration = 60 / bpm; // ~0.46875s (quarter note)
        const stepDuration = beatDuration / 2; // ~0.234375s (8th note)
        
        const chords = [
            { name: 'Am', chord: ['A3', 'C4', 'E4'], bassRoot: 'A2', bassFifth: 'E2' },
            { name: 'F',  chord: ['F3', 'A3', 'C4'], bassRoot: 'F2', bassFifth: 'C2' },
            { name: 'C',  chord: ['C3', 'E3', 'G3'], bassRoot: 'C2', bassFifth: 'G2' },
            { name: 'G',  chord: ['G3', 'B3', 'D4'], bassRoot: 'G2', bassFifth: 'D2' }
        ];

        const playTick = () => {
            if (!this.bgmPlaying || !this.ctx) return;

            const time = this.ctx.currentTime;
            const step = this.bgmStep;
            
            // Chord changes every 8 steps (4 beats / 1 measure)
            const chordIdx = Math.floor(step / 8) % chords.length;
            const current = chords[chordIdx];

            // 1. DRUMS: Kick Drum (4-on-the-floor, play on even steps, which are beats)
            if (step % 2 === 0) {
                const kickOsc = this.ctx.createOscillator();
                const kickGain = this.ctx.createGain();
                kickOsc.type = 'sine';
                
                // Fast pitch sweep down (150Hz -> 35Hz) for punchy attack
                kickOsc.frequency.setValueAtTime(150, time);
                kickOsc.frequency.exponentialRampToValueAtTime(35, time + 0.08);

                kickGain.gain.setValueAtTime(0.0, time);
                kickGain.gain.linearRampToValueAtTime(0.18, time + 0.005);
                kickGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);

                kickOsc.connect(kickGain);
                kickGain.connect(this.masterGain);

                kickOsc.start(time);
                kickOsc.stop(time + 0.13);

                this.activeBgmNodes.push(kickOsc, kickGain);
            }

            // 2. DRUMS: Hi-Hat (Off-beats, play on odd steps)
            if (step % 2 === 1 && this.noiseBuffer) {
                const hatSource = this.ctx.createBufferSource();
                hatSource.buffer = this.noiseBuffer;

                const hatFilter = this.ctx.createBiquadFilter();
                hatFilter.type = 'highpass';
                hatFilter.frequency.setValueAtTime(8000, time);

                const hatGain = this.ctx.createGain();
                hatGain.gain.setValueAtTime(0.0, time);
                hatGain.gain.linearRampToValueAtTime(0.032, time + 0.002);
                hatGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);

                hatSource.connect(hatFilter);
                hatFilter.connect(hatGain);
                hatGain.connect(this.masterGain);

                hatSource.start(time);
                hatSource.stop(time + 0.06);

                this.activeBgmNodes.push(hatSource, hatFilter, hatGain);
            }

            // 3. BASSLINE: Pulsing synth bass on every 8th note
            // Alternates between Root (even steps) and Fifth (odd steps)
            const bassNote = (step % 2 === 0) ? current.bassRoot : current.bassFifth;
            const bassFreq = NOTE_FREQS[bassNote] || 110.0;

            const bassOsc = this.ctx.createOscillator();
            bassOsc.type = 'sawtooth';
            bassOsc.frequency.setValueAtTime(bassFreq, time);

            // Snappy lowpass filter sweep on the bass note
            const bassFilter = this.ctx.createBiquadFilter();
            bassFilter.type = 'lowpass';
            bassFilter.frequency.setValueAtTime(650, time);
            bassFilter.frequency.exponentialRampToValueAtTime(140, time + 0.16);

            const bassGain = this.ctx.createGain();
            bassGain.gain.setValueAtTime(0.0, time);
            bassGain.gain.linearRampToValueAtTime(0.055, time + 0.01);
            bassGain.gain.exponentialRampToValueAtTime(0.0001, time + stepDuration * 0.95);

            bassOsc.connect(bassFilter);
            bassFilter.connect(bassGain);
            bassGain.connect(this.masterGain);

            bassOsc.start(time);
            bassOsc.stop(time + stepDuration * 0.95);

            this.activeBgmNodes.push(bassOsc, bassFilter, bassGain);

            // 4. SYNTH CHORD STABS: Syncopated accents
            // Play on steps: 0, 3, 6, 8, 11, 14
            const isStabStep = [0, 3, 6, 8, 11, 14].includes(step % 16);
            if (isStabStep) {
                current.chord.forEach((note, idx) => {
                    const freq = NOTE_FREQS[note];
                    if (!freq) return;

                    const stabOsc = this.ctx.createOscillator();
                    stabOsc.type = 'triangle';
                    stabOsc.frequency.setValueAtTime(freq * 2.0, time); // higher octave
                    stabOsc.detune.setValueAtTime((idx - 1) * 12, time); // chorused detuning

                    const stabFilter = this.ctx.createBiquadFilter();
                    stabFilter.type = 'bandpass';
                    stabFilter.frequency.setValueAtTime(1200, time);
                    stabFilter.Q.setValueAtTime(1.5, time);

                    const stabGain = this.ctx.createGain();
                    stabGain.gain.setValueAtTime(0.0, time);
                    stabGain.gain.linearRampToValueAtTime(0.035, time + 0.015);
                    stabGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);

                    stabOsc.connect(stabFilter);
                    stabFilter.connect(stabGain);
                    stabGain.connect(this.masterGain);

                    stabOsc.start(time);
                    stabOsc.stop(time + 0.2);

                    this.activeBgmNodes.push(stabOsc, stabFilter, stabGain);
                });
            }

            // Prune old nodes to prevent array accumulation
            if (this.activeBgmNodes.length > 150) {
                this.activeBgmNodes = this.activeBgmNodes.slice(-40);
            }

            // Advance step (16-step loop, representing 2 bars)
            this.bgmStep = (step + 1) % 16;

            // Schedule next 8th note tick
            this.bgmTimeout = setTimeout(playTick, stepDuration * 1000);
        };

        playTick();
    }

    /**
     * Stop background music, fading out active synth nodes to avoid clicks
     */
    stopBGM() {
        this.bgmPlaying = false;
        if (this.bgmTimeout) {
            clearTimeout(this.bgmTimeout);
            this.bgmTimeout = null;
        }

        if (this.activeBgmNodes.length > 0) {
            console.log("🎵 [SoundGenerator] Stopping BGM and fading out synth nodes.");
            const time = this.ctx ? this.ctx.currentTime : 0;
            this.activeBgmNodes.forEach(node => {
                if (node instanceof GainNode && this.ctx) {
                    try {
                        node.gain.cancelScheduledValues(time);
                        node.gain.setValueAtTime(node.gain.gain ? node.gain.gain.value : 0.05, time);
                        node.gain.exponentialRampToValueAtTime(0.0001, time + 0.5);
                    } catch (e) {}
                }
            });

            setTimeout(() => {
                this.activeBgmNodes.forEach(node => {
                    try {
                        if (typeof node.stop === 'function') node.stop();
                        if (typeof node.disconnect === 'function') node.disconnect();
                    } catch (e) {}
                });
                this.activeBgmNodes = [];
            }, 600);
        }
    }
}
