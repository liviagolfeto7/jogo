// game.js - ASMR Parkour Obby 3D (Pure Vanilla JavaScript + Three.js via CDN)

/* ==========================================================================
   1. PROCEDURAL ASMR WEB AUDIO ENGINE (Zero external dependencies)
   ========================================================================== */
class ASMRGameAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.ambientNodes = [];
    this.volumes = {
      master: 0.8,
      sfx: 0.85,
      music: 0.45
    };
    this.initialized = false;
  }

  init() {
    if (this.initialized) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.ctx = new AudioContext();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.volumes.master, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.setValueAtTime(this.volumes.sfx, this.ctx.currentTime);
    this.sfxGain.connect(this.masterGain);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.setValueAtTime(this.volumes.music, this.ctx.currentTime);
    this.musicGain.connect(this.masterGain);

    this.initialized = true;
    this.startLoFiAmbient();
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setVolume(type, val) {
    this.volumes[type] = Math.max(0, Math.min(1, val));
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (type === 'master' && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.volumes.master, now, 0.05);
    } else if (type === 'sfx' && this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(this.volumes.sfx, now, 0.05);
    } else if (type === 'music' && this.musicGain) {
      this.musicGain.gain.setTargetAtTime(this.volumes.music, now, 0.05);
    }
  }

  createPanner(pan = 0) {
    if (!this.ctx || !this.ctx.createStereoPanner) return null;
    const panner = this.ctx.createStereoPanner();
    panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), this.ctx.currentTime);
    return panner;
  }

  startLoFiAmbient() {
    if (!this.ctx) return;
    this.stopLoFiAmbient();

    // Gentle soft wind noise
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = output[i];
    }

    const noiseNode = this.ctx.createBufferSource();
    noiseNode.buffer = noiseBuffer;
    noiseNode.loop = true;

    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.setValueAtTime(320, this.ctx.currentTime);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.08, this.ctx.currentTime);

    noiseNode.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.musicGain);
    noiseNode.start();

    this.ambientNodes.push(noiseNode);

    // Warm peaceful chord progression (Cmaj7 -> Am7 -> Fmaj7 -> Gsus4)
    const chords = [
      [261.63, 329.63, 392.00, 493.88],
      [220.00, 261.63, 329.63, 392.00],
      [174.61, 220.00, 261.63, 329.63],
      [196.00, 261.63, 293.66, 392.00]
    ];

    let chordIdx = 0;
    const playChordStep = () => {
      if (!this.ctx || this.ambientNodes.length === 0) return;
      const notes = chords[chordIdx % chords.length];
      chordIdx++;

      notes.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        osc.type = i % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        osc.detune.setValueAtTime((Math.random() - 0.5) * 8, this.ctx.currentTime);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(450 + (i * 60), this.ctx.currentTime);

        const startTime = this.ctx.currentTime;
        const duration = 6.0;

        gain.gain.setValueAtTime(0, startTime);
        gain.gain.linearRampToValueAtTime(0.045, startTime + 1.8);
        gain.gain.linearRampToValueAtTime(0.03, startTime + 4.0);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicGain);

        osc.start(startTime);
        osc.stop(startTime + duration);
      });

      this.ambientChordTimeout = setTimeout(playChordStep, 5200);
    };

    playChordStep();
  }

  stopLoFiAmbient() {
    if (this.ambientChordTimeout) clearTimeout(this.ambientChordTimeout);
    this.ambientNodes.forEach(node => {
      try { node.stop(); } catch (e) {}
    });
    this.ambientNodes = [];
  }

  // 1. Butter Squish
  playButterSquish(opts = {}) {
    if (!this.ctx) return;
    this.resume();
    const pan = opts.pan || 0;
    const panner = this.createPanner(pan);
    const now = this.ctx.currentTime;
    const pitch = 110 * (opts.pitch || (0.9 + Math.random() * 0.2));

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch * 1.5, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.5, now + 0.16);

    gain.gain.setValueAtTime(0.35 * (opts.volume || 1), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    const bufferSize = Math.floor(this.ctx.sampleRate * 0.18);
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
    }
    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(800, now);
    filter.frequency.linearRampToValueAtTime(320, now + 0.15);
    filter.Q.setValueAtTime(3.5, now);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.28 * (opts.volume || 1), now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    noiseSource.connect(filter);
    filter.connect(noiseGain);

    const dest = panner || this.sfxGain;
    if (panner) panner.connect(this.sfxGain);

    osc.connect(gain);
    gain.connect(dest);
    noiseGain.connect(dest);

    osc.start(now);
    osc.stop(now + 0.23);
    noiseSource.start(now);
  }

  // 2. Slime Bounce
  playSlimeBounce(opts = {}) {
    if (!this.ctx) return;
    this.resume();
    const pan = opts.pan || 0;
    const panner = this.createPanner(pan);
    const now = this.ctx.currentTime;
    const baseFreq = 160 * (opts.pitch || (0.92 + Math.random() * 0.2));

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq * 0.8, now);
    osc.frequency.linearRampToValueAtTime(baseFreq * 2.4, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.9, now + 0.35);

    gain.gain.setValueAtTime(0.38 * (opts.volume || 1), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    const popOsc = this.ctx.createOscillator();
    const popGain = this.ctx.createGain();
    popOsc.type = 'triangle';
    popOsc.frequency.setValueAtTime(baseFreq * 3.5, now);
    popOsc.frequency.exponentialRampToValueAtTime(baseFreq * 1.2, now + 0.08);

    popGain.gain.setValueAtTime(0.25 * (opts.volume || 1), now);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    const dest = panner || this.sfxGain;
    if (panner) panner.connect(this.sfxGain);

    osc.connect(gain);
    gain.connect(dest);
    popOsc.connect(popGain);
    popGain.connect(dest);

    osc.start(now);
    osc.stop(now + 0.4);
    popOsc.start(now);
    popOsc.stop(now + 0.1);
  }

  // 3. Wax Crack
  playWaxCrack(opts = {}) {
    if (!this.ctx) return;
    this.resume();
    const pan = opts.pan || 0;
    const panner = this.createPanner(pan);
    const now = this.ctx.currentTime;
    const isBig = opts.big || false;
    const burstCount = isBig ? 6 : 2;

    for (let b = 0; b < burstCount; b++) {
      const delay = b * (0.015 + Math.random() * 0.02);
      const bNow = now + delay;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      const snapFreq = (1800 + Math.random() * 1200) * (opts.pitch || 1.0);
      osc.frequency.setValueAtTime(snapFreq, bNow);
      osc.frequency.exponentialRampToValueAtTime(snapFreq * 0.3, bNow + 0.035);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(1400, bNow);

      gain.gain.setValueAtTime(0.24 * (opts.volume || 1), bNow);
      gain.gain.exponentialRampToValueAtTime(0.001, bNow + 0.04);

      const dest = panner || this.sfxGain;
      if (panner) panner.connect(this.sfxGain);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);

      osc.start(bNow);
      osc.stop(bNow + 0.045);
    }
  }

  // 4. Bubble Wrap Pop
  playBubblePop(opts = {}) {
    if (!this.ctx) return;
    this.resume();
    const pan = opts.pan || 0;
    const panner = this.createPanner(pan);
    const now = this.ctx.currentTime;
    const popPitch = (600 + Math.random() * 250) * (opts.pitch || 1.0);

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(popPitch * 1.8, now);
    osc.frequency.exponentialRampToValueAtTime(popPitch * 0.6, now + 0.045);

    gain.gain.setValueAtTime(0.42 * (opts.volume || 1), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    const puffOsc = this.ctx.createOscillator();
    const puffGain = this.ctx.createGain();
    puffOsc.type = 'triangle';
    puffOsc.frequency.setValueAtTime(popPitch * 3.0, now);
    puffGain.gain.setValueAtTime(0.18 * (opts.volume || 1), now);
    puffGain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);

    const dest = panner || this.sfxGain;
    if (panner) panner.connect(this.sfxGain);

    osc.connect(gain);
    gain.connect(dest);
    puffOsc.connect(puffGain);
    puffGain.connect(dest);

    osc.start(now);
    osc.stop(now + 0.06);
    puffOsc.start(now);
    puffOsc.stop(now + 0.03);
  }

  // 5. Kinetic Sand
  playSandCrunch(opts = {}) {
    if (!this.ctx) return;
    this.resume();
    const pan = opts.pan || 0;
    const panner = this.createPanner(pan);
    const now = this.ctx.currentTime;

    const bufferSize = Math.floor(this.ctx.sampleRate * 0.12);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.5;
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400 * (opts.pitch || 1.0), now);
    filter.Q.setValueAtTime(2.2, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.25 * (opts.volume || 1), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    const dest = panner || this.sfxGain;
    if (panner) panner.connect(this.sfxGain);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    source.start(now);
  }

  // 6. Jump Whoosh
  playJump() {
    if (!this.ctx) return;
    this.resume();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(460, now + 0.15);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  // 7. Star Collect / Crystal Chime
  playStarCollect(combo = 1) {
    if (!this.ctx) return;
    this.resume();
    const now = this.ctx.currentTime;
    const scale = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66, 1318.51];
    const baseIndex = Math.min((combo - 1) % scale.length, scale.length - 2);
    const f1 = scale[baseIndex];
    const f2 = scale[baseIndex + 1];

    [f1, f2].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.05);

      gain.gain.setValueAtTime(0.28, now + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.05 + 0.6);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.65);
    });
  }

  // 8. Checkpoint / Level Finish
  playCheckpoint() {
    if (!this.ctx) return;
    this.resume();
    const now = this.ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.08;
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.75);
    });
  }

  playFootstep(materialType, pan = 0) {
    const opts = { pan, volume: 0.45, pitch: 0.95 + Math.random() * 0.1 };
    switch (materialType) {
      case 'butter': this.playButterSquish(opts); break;
      case 'slime': this.playSlimeBounce({ ...opts, volume: 0.3 }); break;
      case 'wax': this.playWaxCrack({ ...opts, volume: 0.3, big: false }); break;
      case 'sand': this.playSandCrunch(opts); break;
      case 'bubble': this.playBubblePop(opts); break;
      default: this.playButterSquish(opts);
    }
  }
}

const audio = new ASMRGameAudio();

/* ==========================================================================
   2. PARTICLE MANAGER (Sparkles, Butter, Slime, Wax Shards)
   ========================================================================== */
class ParticleManager {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.shards = [];

    this.sparkleGeo = new THREE.SphereGeometry(0.08, 6, 6);
    this.sparkleMat = new THREE.MeshBasicMaterial({ color: 0xfff6c5, transparent: true, opacity: 0.95 });

    this.butterDropGeo = new THREE.SphereGeometry(0.12, 6, 6);
    this.butterMat = new THREE.MeshStandardMaterial({ color: 0xffe277, roughness: 0.2, metalness: 0.1 });

    this.slimeDropGeo = new THREE.SphereGeometry(0.14, 8, 8);
    this.slimeMat = new THREE.MeshStandardMaterial({ color: 0x5affb4, transparent: true, opacity: 0.8, roughness: 0.1 });

    this.bubbleRingGeo = new THREE.RingGeometry(0.08, 0.22, 16);
    this.bubbleRingMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, side: THREE.DoubleSide });
  }

  spawnSparkles(pos, count = 10, colorHex = 0xfff4be) {
    for (let i = 0; i < count; i++) {
      const mat = this.sparkleMat.clone();
      mat.color.setHex(colorHex);
      const mesh = new THREE.Mesh(this.sparkleGeo, mat);
      mesh.position.copy(pos);
      mesh.position.x += (Math.random() - 0.5) * 0.8;
      mesh.position.y += 0.1 + Math.random() * 0.3;
      mesh.position.z += (Math.random() - 0.5) * 0.8;

      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 2.5,
        1.2 + Math.random() * 2.2,
        (Math.random() - 0.5) * 2.5
      );

      this.particles.push({
        mesh, vel,
        life: 0.8 + Math.random() * 0.5,
        maxLife: 1.2,
        scaleSpeed: -0.6,
        type: 'sparkle'
      });
      this.scene.add(mesh);
    }
  }

  spawnButterSplat(pos, count = 8) {
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.butterDropGeo, this.butterMat);
      mesh.position.copy(pos);
      mesh.position.y += 0.05;

      const angle = Math.random() * Math.PI * 2;
      const speed = 1.0 + Math.random() * 2.0;
      const vel = new THREE.Vector3(
        Math.cos(angle) * speed,
        0.8 + Math.random() * 1.5,
        Math.sin(angle) * speed
      );

      this.particles.push({
        mesh, vel,
        life: 0.6 + Math.random() * 0.3,
        maxLife: 0.9,
        scaleSpeed: -0.7,
        type: 'butter'
      });
      this.scene.add(mesh);
    }
  }

  spawnSlimeBubbles(pos, count = 12) {
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.slimeDropGeo, this.slimeMat);
      mesh.position.copy(pos);
      mesh.position.x += (Math.random() - 0.5) * 1.0;
      mesh.position.z += (Math.random() - 0.5) * 1.0;

      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 3.0,
        2.5 + Math.random() * 3.0,
        (Math.random() - 0.5) * 3.0
      );

      this.particles.push({
        mesh, vel,
        life: 0.9 + Math.random() * 0.4,
        maxLife: 1.3,
        scaleSpeed: 0.1,
        type: 'slime'
      });
      this.scene.add(mesh);
    }
  }

  spawnBubblePopEffect(pos) {
    const mesh = new THREE.Mesh(this.bubbleRingGeo, this.bubbleRingMat.clone());
    mesh.position.copy(pos);
    mesh.position.y += 0.05;
    mesh.rotation.x = -Math.PI / 2;

    this.particles.push({
      mesh,
      vel: new THREE.Vector3(0, 0.4, 0),
      life: 0.35,
      maxLife: 0.35,
      scaleSpeed: 3.5,
      type: 'bubble_ring'
    });
    this.scene.add(mesh);
  }

  spawnWaxShards(centerPos, size, colorHex) {
    const shardCount = 14;
    const shardGeo = new THREE.BoxGeometry(0.35, 0.25, 0.35);
    const shardMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.3,
      metalness: 0.1
    });

    for (let i = 0; i < shardCount; i++) {
      const mesh = new THREE.Mesh(shardGeo, shardMat);
      mesh.position.set(
        centerPos.x + (Math.random() - 0.5) * size.x * 0.8,
        centerPos.y + (Math.random() - 0.5) * size.y,
        centerPos.z + (Math.random() - 0.5) * size.z * 0.8
      );
      mesh.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI
      );

      const rotSpeed = new THREE.Vector3(
        (Math.random() - 0.5) * 8,
        (Math.random() - 0.5) * 8,
        (Math.random() - 0.5) * 8
      );

      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 3,
        1.5 + Math.random() * 2,
        (Math.random() - 0.5) * 3
      );

      this.shards.push({
        mesh, vel, rotSpeed,
        life: 2.2,
        maxLife: 2.2
      });
      this.scene.add(mesh);
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        if (p.mesh.material.dispose) p.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }

      p.mesh.position.addScaledVector(p.vel, dt);
      p.vel.y -= 7.0 * dt;

      const progress = p.life / p.maxLife;
      if (p.type === 'bubble_ring') {
        p.mesh.scale.addScalar(p.scaleSpeed * dt);
        p.mesh.material.opacity = progress * 0.7;
      } else {
        const s = Math.max(0.01, progress);
        p.mesh.scale.set(s, s, s);
      }
    }

    for (let i = this.shards.length - 1; i >= 0; i--) {
      const shard = this.shards[i];
      shard.life -= dt;
      if (shard.life <= 0) {
        this.scene.remove(shard.mesh);
        this.shards.splice(i, 1);
        continue;
      }

      shard.mesh.position.addScaledVector(shard.vel, dt);
      shard.vel.y -= 14.0 * dt;
      shard.mesh.rotation.x += shard.rotSpeed.x * dt;
      shard.mesh.rotation.y += shard.rotSpeed.y * dt;
      shard.mesh.rotation.z += shard.rotSpeed.z * dt;

      if (shard.life < 0.6) {
        const scale = shard.life / 0.6;
        shard.mesh.scale.set(scale, scale, scale);
      }
    }
  }

  clear() {
    this.particles.forEach(p => this.scene.remove(p.mesh));
    this.shards.forEach(s => this.scene.remove(s.mesh));
    this.particles = [];
    this.shards = [];
  }
}

/* ==========================================================================
   3. PLATFORMS SYSTEM (Base, Butter, Slime, Wax, BubbleWrap, Sand)
   ========================================================================== */
class BasePlatform {
  constructor(opts = {}) {
    this.type = opts.type || 'base';
    this.position = opts.position ? opts.position.clone() : new THREE.Vector3();
    this.size = opts.size ? opts.size.clone() : new THREE.Vector3(3, 0.8, 3);
    this.friction = 0.85;
    this.bounciness = 0.0;
    this.isSolid = true;
    this.active = true;

    this.group = new THREE.Group();
    this.group.position.copy(this.position);

    this.box = new THREE.Box3();
    this.updateBox();
  }

  updateBox() {
    const halfX = this.size.x / 2;
    const halfY = this.size.y / 2;
    const halfZ = this.size.z / 2;
    this.box.min.set(this.position.x - halfX, this.position.y - halfY, this.position.z - halfZ);
    this.box.max.set(this.position.x + halfX, this.position.y + halfY, this.position.z + halfZ);
  }

  onLand(player, hitPos) {}
  onStay(player, dt) {}
  onLeave(player) {}
  update(dt) {}

  getTopY() {
    return this.position.y + this.size.y / 2;
  }

  getCenter() {
    return this.position.clone();
  }

  dispose(scene) {
    scene.remove(this.group);
    this.group.traverse(child => {
      if (child.isMesh) {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
          else child.material.dispose();
        }
      }
    });
  }
}

// Procedural Butter Wrapper Texture
function createButterTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#fff0a6';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#ffe57a';
  for (let i = 0; i < 20; i++) {
    ctx.fillRect(Math.random() * 512, Math.random() * 256, 40 + Math.random() * 60, 2);
  }

  const bandY = 40;
  const bandH = 176;
  ctx.fillStyle = '#1e5da6';
  ctx.fillRect(30, bandY, 452, bandH);

  ctx.strokeStyle = '#f1c40f';
  ctx.lineWidth = 4;
  ctx.strokeRect(36, bandY + 6, 440, bandH - 12);

  ctx.fillStyle = '#f8f6e8';
  ctx.fillRect(46, bandY + 16, 420, bandH - 32);

  ctx.fillStyle = '#c0392b';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('★ PURE CREAM ★', 256, bandY + 44);

  ctx.fillStyle = '#1a447a';
  ctx.font = '900 32px "Trebuchet MS", sans-serif';
  ctx.fillText('SALTED BUTTER', 256, bandY + 84);

  ctx.fillStyle = '#1a447a';
  ctx.fillRect(90, bandY + 96, 332, 3);

  ctx.fillStyle = '#555';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('NET WT 4 OZ (113g) • FIRST QUALITY', 256, bandY + 120);

  ctx.fillStyle = '#888';
  ctx.font = '10px monospace';
  for (let t = 1; t <= 8; t++) {
    const x = 60 + t * 44;
    ctx.fillText(`${t} TBSP`, x, bandY + 148);
  }

  return new THREE.CanvasTexture(canvas);
}

const sharedButterTexture = createButterTexture();

class ButterPlatform extends BasePlatform {
  constructor(opts = {}) {
    opts.type = 'butter';
    opts.size = opts.size || new THREE.Vector3(3.4, 1.0, 2.2);
    super(opts);

    this.friction = 0.22;
    this.bounciness = 0.05;

    const geo = new THREE.BoxGeometry(this.size.x, this.size.y, this.size.z);
    const butterSideMat = new THREE.MeshStandardMaterial({
      color: 0xffe98a,
      roughness: 0.18,
      metalness: 0.05
    });

    const butterTopMat = new THREE.MeshStandardMaterial({
      map: sharedButterTexture,
      roughness: 0.25,
      metalness: 0.05
    });

    this.mesh = new THREE.Mesh(geo, [
      butterSideMat, butterSideMat,
      butterTopMat, butterSideMat,
      butterSideMat, butterSideMat
    ]);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.group.add(this.mesh);

    this.squashY = 1.0;
    this.squashVel = 0.0;

    this.footprints = [];
    this.footprintGeo = new THREE.PlaneGeometry(0.35, 0.45);
    this.footprintMat = new THREE.MeshBasicMaterial({
      color: 0xdfb44a,
      transparent: true,
      opacity: 0.7,
      depthWrite: false
    });
  }

  onLand(player, hitPos) {
    this.squashVel = -3.8;
    audio.playButterSquish({ pan: (this.position.x - player.position.x) * 0.1 });

    if (player.particleManager) {
      player.particleManager.spawnButterSplat(
        new THREE.Vector3(player.position.x, this.getTopY(), player.position.z),
        10
      );
      player.particleManager.spawnSparkles(
        new THREE.Vector3(player.position.x, this.getTopY(), player.position.z),
        6,
        0xfff3a8
      );
    }

    this.addFootprint(player.position);
  }

  onStay(player, dt) {
    if (player.isMoving && Math.random() < 0.18) {
      this.addFootprint(player.position);
    }
  }

  addFootprint(playerPos) {
    if (this.footprints.length > 12) {
      const old = this.footprints.shift();
      this.group.remove(old.mesh);
    }

    const mesh = new THREE.Mesh(this.footprintGeo, this.footprintMat.clone());
    mesh.position.set(
      playerPos.x - this.position.x,
      this.size.y / 2 + 0.005,
      playerPos.z - this.position.z
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = Math.random() * Math.PI;

    this.group.add(mesh);
    this.footprints.push({ mesh, life: 3.5, maxLife: 3.5 });
  }

  update(dt) {
    const springK = 80.0;
    const damping = 7.0;
    const force = -springK * (this.squashY - 1.0) - damping * this.squashVel;
    this.squashVel += force * dt;
    this.squashY += this.squashVel * dt;

    const clampedY = Math.max(0.65, Math.min(1.3, this.squashY));
    const invScale = Math.sqrt(1.0 / clampedY);
    this.mesh.scale.set(invScale, clampedY, invScale);

    for (let i = this.footprints.length - 1; i >= 0; i--) {
      const fp = this.footprints[i];
      fp.life -= dt;
      if (fp.life <= 0) {
        this.group.remove(fp.mesh);
        fp.mesh.geometry.dispose();
        fp.mesh.material.dispose();
        this.footprints.splice(i, 1);
      } else {
        fp.mesh.material.opacity = (fp.life / fp.maxLife) * 0.7;
      }
    }
  }
}

class SlimePlatform extends BasePlatform {
  constructor(opts = {}) {
    opts.type = 'slime';
    opts.size = opts.size || new THREE.Vector3(3.2, 0.9, 3.2);
    super(opts);

    this.friction = 0.95;
    this.bounciness = 1.85;

    const color = opts.color || 0x4dfbb5;
    const geo = new THREE.BoxGeometry(this.size.x, this.size.y, this.size.z, 6, 4, 6);

    this.posAttr = geo.attributes.position;
    this.origPositions = new Float32Array(this.posAttr.array);

    this.mat = new THREE.MeshStandardMaterial({
      color: color,
      transparent: true,
      opacity: 0.88,
      roughness: 0.1,
      metalness: 0.15,
      emissive: color,
      emissiveIntensity: 0.18
    });

    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.group.add(this.mesh);

    this.wobbleIntensity = 0.0;
    this.wobbleFreq = 16.0;
    this.wobblePhase = 0.0;

    const coreGeo = new THREE.SphereGeometry(0.5, 8, 8);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 });
    this.coreMesh = new THREE.Mesh(coreGeo, coreMat);
    this.group.add(this.coreMesh);
  }

  onLand(player, hitPos) {
    this.wobbleIntensity = 1.0;
    this.wobblePhase = 0;

    player.vel.y = 15.5;
    player.isGrounded = false;

    audio.playSlimeBounce({ pan: (this.position.x - player.position.x) * 0.1 });

    if (player.particleManager) {
      player.particleManager.spawnSlimeBubbles(
        new THREE.Vector3(player.position.x, this.getTopY(), player.position.z),
        14
      );
      player.particleManager.spawnSparkles(
        new THREE.Vector3(player.position.x, this.getTopY(), player.position.z),
        8,
        0xa7ffeb
      );
    }
  }

  update(dt) {
    if (this.wobbleIntensity > 0.005) {
      this.wobbleIntensity *= Math.exp(-3.5 * dt);
      this.wobblePhase += this.wobbleFreq * dt;

      const count = this.posAttr.count;
      for (let i = 0; i < count; i++) {
        const ox = this.origPositions[i * 3];
        const oy = this.origPositions[i * 3 + 1];
        const oz = this.origPositions[i * 3 + 2];
        const dist = Math.sqrt(ox * ox + oz * oz);
        const wave = Math.sin(this.wobblePhase - dist * 3.0) * this.wobbleIntensity * 0.28;

        if (oy > 0) {
          this.posAttr.setXYZ(i, ox * (1 + wave * 0.4), oy + wave, oz * (1 + wave * 0.4));
        } else {
          this.posAttr.setXYZ(i, ox, oy, oz);
        }
      }
      this.posAttr.needsUpdate = true;
      this.mesh.geometry.computeVertexNormals();
    }

    const time = performance.now() * 0.003;
    const pulse = 1.0 + Math.sin(time) * 0.15;
    this.coreMesh.scale.set(pulse, pulse, pulse);
  }
}

class WaxPlatform extends BasePlatform {
  constructor(opts = {}) {
    opts.type = 'wax';
    opts.size = opts.size || new THREE.Vector3(3.0, 0.7, 3.0);
    super(opts);

    this.friction = 0.85;
    this.colorHex = opts.color || 0xff8fa3;
    this.state = 'solid';
    this.breakTimer = 0.0;
    this.breakDelay = 1.05;
    this.respawnTimer = 0.0;
    this.respawnDelay = 3.6;

    const geo = new THREE.BoxGeometry(this.size.x, this.size.y, this.size.z);
    this.mat = new THREE.MeshStandardMaterial({
      color: this.colorHex,
      roughness: 0.35,
      metalness: 0.05,
      emissive: this.colorHex,
      emissiveIntensity: 0.05
    });

    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.group.add(this.mesh);

    this.crackLines = this.createCrackLines();
    this.crackLines.visible = false;
    this.group.add(this.crackLines);
  }

  createCrackLines() {
    const points = [];
    for (let i = 0; i < 4; i++) {
      let x = (Math.random() - 0.5) * 0.4;
      let z = (Math.random() - 0.5) * 0.4;
      points.push(new THREE.Vector3(x, this.size.y / 2 + 0.01, z));
      for (let s = 0; s < 4; s++) {
        x += (Math.random() - 0.5) * 0.7;
        z += (Math.random() - 0.5) * 0.7;
        points.push(new THREE.Vector3(x, this.size.y / 2 + 0.01, z));
      }
    }
    const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x5a1827,
      linewidth: 3,
      transparent: true,
      opacity: 0.95
    });
    return new THREE.Line(lineGeo, lineMat);
  }

  onLand(player, hitPos) {
    if (this.state === 'solid') {
      this.state = 'cracking';
      this.breakTimer = this.breakDelay;
      this.crackLines.visible = true;
      audio.playWaxCrack({ volume: 0.6, pitch: 1.1, big: false });
    }
  }

  onStay(player, dt) {
    if (this.state === 'cracking') {
      if (Math.random() < 0.25) {
        audio.playWaxCrack({ volume: 0.35, pitch: 1.0 + Math.random() * 0.3, big: false });
      }
    }
  }

  shatter(player) {
    this.state = 'broken';
    this.isSolid = false;
    this.mesh.visible = false;
    this.crackLines.visible = false;
    this.respawnTimer = this.respawnDelay;

    audio.playWaxCrack({ volume: 1.0, pitch: 0.9, big: true });

    if (player && player.particleManager) {
      player.particleManager.spawnWaxShards(this.position, this.size, this.colorHex);
    }
  }

  respawn() {
    this.state = 'respawning';
    this.mesh.visible = true;
    this.mesh.scale.set(0.01, 0.01, 0.01);
    this.isSolid = true;
    this.crackLines.visible = false;
  }

  update(dt) {
    if (this.state === 'cracking') {
      this.breakTimer -= dt;
      const shake = (1.0 - this.breakTimer / this.breakDelay) * 0.04;
      this.mesh.position.x = (Math.random() - 0.5) * shake;
      this.mesh.position.z = (Math.random() - 0.5) * shake;

      if (this.breakTimer <= 0) {
        this.shatter(window.__gamePlayer);
      }
    } else if (this.state === 'broken') {
      this.respawnTimer -= dt;
      if (this.respawnTimer <= 0) {
        this.respawn();
      }
    } else if (this.state === 'respawning') {
      const curS = this.mesh.scale.x;
      const nextS = curS + (1.0 - curS) * Math.min(1, 8 * dt);
      this.mesh.scale.set(nextS, nextS, nextS);
      if (Math.abs(this.mesh.scale.x - 1.0) < 0.05) {
        this.mesh.scale.set(1, 1, 1);
        this.mesh.position.set(0, 0, 0);
        this.state = 'solid';
      }
    }
  }
}

class BubbleWrapPlatform extends BasePlatform {
  constructor(opts = {}) {
    opts.type = 'bubble';
    opts.size = opts.size || new THREE.Vector3(3.2, 0.6, 3.2);
    super(opts);

    this.friction = 0.88;

    const baseMat = new THREE.MeshStandardMaterial({
      color: 0xebf5fb,
      transparent: true,
      opacity: 0.65,
      roughness: 0.1,
      metalness: 0.2
    });

    const baseGeo = new THREE.BoxGeometry(this.size.x, this.size.y, this.size.z);
    this.baseMesh = new THREE.Mesh(baseGeo, baseMat);
    this.baseMesh.castShadow = true;
    this.baseMesh.receiveShadow = true;
    this.group.add(this.baseMesh);

    this.bubbles = [];
    const rows = 4;
    const cols = 4;
    const spacingX = (this.size.x * 0.75) / (cols - 1);
    const spacingZ = (this.size.z * 0.75) / (rows - 1);

    const bubbleGeo = new THREE.SphereGeometry(0.28, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const bubbleMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.78,
      roughness: 0.05,
      metalness: 0.3
    });

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const mesh = new THREE.Mesh(bubbleGeo, bubbleMat.clone());
        const localX = (c - (cols - 1) / 2) * spacingX;
        const localZ = (r - (rows - 1) / 2) * spacingZ;
        const localY = this.size.y / 2;

        mesh.position.set(localX, localY, localZ);
        this.group.add(mesh);

        this.bubbles.push({
          mesh, localX, localZ, localY,
          popped: false, reinflateTimer: 0
        });
      }
    }
  }

  onLand(player, hitPos) {
    this.checkBubbles(player);
  }

  onStay(player, dt) {
    this.checkBubbles(player);
  }

  checkBubbles(player) {
    const playerRelX = player.position.x - this.position.x;
    const playerRelZ = player.position.z - this.position.z;
    const popRadius = 0.55;

    for (const b of this.bubbles) {
      if (!b.popped) {
        const dx = b.localX - playerRelX;
        const dz = b.localZ - playerRelZ;
        const dist = Math.sqrt(dx * dx + dz * dz);

        if (dist < popRadius) {
          this.popBubble(b, player);
        }
      }
    }
  }

  popBubble(b, player) {
    b.popped = true;
    b.reinflateTimer = 6.0;
    b.mesh.scale.set(1.2, 0.08, 1.2);
    b.mesh.material.opacity = 0.35;

    const pan = (this.position.x + b.localX - player.position.x) * 0.2;
    audio.playBubblePop({ pan, pitch: 0.9 + Math.random() * 0.3 });

    if (player.particleManager) {
      const worldPos = new THREE.Vector3(
        this.position.x + b.localX,
        this.getTopY() + 0.1,
        this.position.z + b.localZ
      );
      player.particleManager.spawnBubblePopEffect(worldPos);
      player.particleManager.spawnSparkles(worldPos, 4, 0xd0f0fd);
    }
  }

  update(dt) {
    for (const b of this.bubbles) {
      if (b.popped) {
        b.reinflateTimer -= dt;
        if (b.reinflateTimer <= 0) {
          b.popped = false;
          b.mesh.scale.set(1, 1, 1);
          b.mesh.material.opacity = 0.78;
        }
      }
    }
  }
}

class KineticSandPlatform extends BasePlatform {
  constructor(opts = {}) {
    opts.type = 'sand';
    opts.size = opts.size || new THREE.Vector3(3.0, 0.8, 3.0);
    super(opts);

    this.friction = 0.9;
    const sandColor = opts.color || 0xf8c291;

    const geo = new THREE.BoxGeometry(this.size.x, this.size.y, this.size.z);
    this.mat = new THREE.MeshStandardMaterial({
      color: sandColor,
      roughness: 0.9,
      metalness: 0.02
    });

    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.group.add(this.mesh);
  }

  onLand(player, hitPos) {
    audio.playSandCrunch({ pan: (this.position.x - player.position.x) * 0.1 });
    if (player.particleManager) {
      player.particleManager.spawnSparkles(
        new THREE.Vector3(player.position.x, this.getTopY(), player.position.z),
        10,
        0xf6b93b
      );
    }
  }

  onStay(player, dt) {
    if (player.isMoving && Math.random() < 0.2) {
      audio.playSandCrunch({ volume: 0.25, pitch: 0.9 + Math.random() * 0.2 });
    }
  }
}

const PlatformRegistry = {
  butter: ButterPlatform,
  slime: SlimePlatform,
  wax: WaxPlatform,
  bubble: BubbleWrapPlatform,
  sand: KineticSandPlatform
};

function createPlatform(type, opts = {}) {
  const PlatformClass = PlatformRegistry[type] || ButterPlatform;
  return new PlatformClass(opts);
}

/* ==========================================================================
   4. ROBLOX BLOCKY CHARACTER CONTROLLER (Player)
   ========================================================================== */
function createFaceTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#fed330';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#2d3436';
  ctx.beginPath();
  ctx.ellipse(85, 115, 18, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(171, 115, 18, 26, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(80, 105, 7, 0, Math.PI * 2);
  ctx.arc(166, 105, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 107, 129, 0.4)';
  ctx.beginPath();
  ctx.arc(65, 145, 16, 0, Math.PI * 2);
  ctx.arc(191, 145, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#2d3436';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(128, 142, 28, 0.2 * Math.PI, 0.8 * Math.PI, false);
  ctx.stroke();

  return new THREE.CanvasTexture(canvas);
}

const sharedFaceTexture = createFaceTexture();

class Player {
  constructor(scene, particleManager) {
    this.scene = scene;
    this.particleManager = particleManager;

    this.position = new THREE.Vector3(0, 5, 0);
    this.vel = new THREE.Vector3(0, 0, 0);
    this.speed = 8.5;
    this.runSpeed = 12.0;
    this.jumpForce = 11.5;
    this.gravity = 28.0;

    this.isGrounded = false;
    this.wasGrounded = false;
    this.currentPlatform = null;
    this.isMoving = false;
    this.facingAngle = 0;

    this.coyoteTimer = 0.0;
    this.coyoteMax = 0.16;
    this.jumpBufferTimer = 0.0;
    this.jumpBufferMax = 0.16;

    this.stepTimer = 0.0;
    this.checkpoint = new THREE.Vector3(0, 3, 0);
    this.combo = 0;
    this.totalStars = 0;
    this.isRespawning = false;

    this.radius = 0.55;
    this.height = 2.2;

    this.group = new THREE.Group();
    this.buildBlockyMesh();
    this.scene.add(this.group);

    this.squashScale = new THREE.Vector3(1, 1, 1);
  }

  buildBlockyMesh() {
    this.meshContainer = new THREE.Group();
    this.group.add(this.meshContainer);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfed330, roughness: 0.35 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0x1e272e, roughness: 0.4 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x485460, roughness: 0.5 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0xfa8231, roughness: 0.3 });

    // Torso
    const torsoGeo = new THREE.BoxGeometry(0.95, 1.15, 0.55);
    this.torso = new THREE.Mesh(torsoGeo, shirtMat);
    this.torso.position.y = 1.15;
    this.torso.castShadow = true;
    this.meshContainer.add(this.torso);

    // Head
    const headMatArray = [
      skinMat, skinMat, skinMat, skinMat,
      new THREE.MeshStandardMaterial({ map: sharedFaceTexture, roughness: 0.3 }),
      skinMat
    ];
    const headGeo = new THREE.BoxGeometry(0.75, 0.75, 0.75);
    this.head = new THREE.Mesh(headGeo, headMatArray);
    this.head.position.y = 2.05;
    this.head.castShadow = true;
    this.meshContainer.add(this.head);

    // Orange Hair
    const hairGroup = new THREE.Group();
    const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.32, 0.85), hairMat);
    hairTop.position.y = 0.42;
    const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.22, 0.2), hairMat);
    bangs.position.set(0, 0.32, 0.38);
    hairGroup.add(hairTop);
    hairGroup.add(bangs);
    this.head.add(hairGroup);

    // Arms
    const armGeo = new THREE.BoxGeometry(0.38, 1.05, 0.38);
    armGeo.translate(0, -0.45, 0);

    this.leftArmPivot = new THREE.Group();
    this.leftArmPivot.position.set(-0.68, 1.6, 0);
    this.leftArm = new THREE.Mesh(armGeo, shirtMat);
    this.leftArm.castShadow = true;
    this.leftArmPivot.add(this.leftArm);
    this.meshContainer.add(this.leftArmPivot);

    this.rightArmPivot = new THREE.Group();
    this.rightArmPivot.position.set(0.68, 1.6, 0);
    this.rightArm = new THREE.Mesh(armGeo, shirtMat);
    this.rightArm.castShadow = true;
    this.rightArmPivot.add(this.rightArm);
    this.meshContainer.add(this.rightArmPivot);

    // Legs
    const legGeo = new THREE.BoxGeometry(0.42, 1.05, 0.45);
    legGeo.translate(0, -0.5, 0);

    this.leftLegPivot = new THREE.Group();
    this.leftLegPivot.position.set(-0.25, 0.95, 0);
    this.leftLeg = new THREE.Mesh(legGeo, pantsMat);
    this.leftLeg.castShadow = true;
    this.leftLegPivot.add(this.leftLeg);
    this.meshContainer.add(this.leftLegPivot);

    this.rightLegPivot = new THREE.Group();
    this.rightLegPivot.position.set(0.25, 0.95, 0);
    this.rightLeg = new THREE.Mesh(legGeo, pantsMat);
    this.rightLeg.castShadow = true;
    this.rightLegPivot.add(this.rightLeg);
    this.meshContainer.add(this.rightLegPivot);
  }

  setCheckpoint(pos) {
    this.checkpoint.copy(pos);
    this.checkpoint.y += 1.5;
  }

  respawn() {
    this.isRespawning = true;
    this.vel.set(0, 0, 0);
    this.position.copy(this.checkpoint);
    this.group.position.copy(this.position);
    this.combo = 0;

    if (window.__updateHUD) window.__updateHUD({ combo: 0 });

    this.group.position.y += 2.0;
    setTimeout(() => { this.isRespawning = false; }, 200);
  }

  jump() {
    this.jumpBufferTimer = this.jumpBufferMax;
  }

  executeJump() {
    this.vel.y = this.jumpForce;
    this.isGrounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;

    this.squashScale.set(0.8, 1.25, 0.8);
    audio.playJump();

    if (this.currentPlatform && this.currentPlatform.onLeave) {
      this.currentPlatform.onLeave(this);
    }
    this.currentPlatform = null;
  }

  update(dt, input, cameraYaw, platforms) {
    if (this.isRespawning) return;

    if (this.isGrounded) this.coyoteTimer = this.coyoteMax;
    else this.coyoteTimer -= dt;

    if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= dt;

    if (this.jumpBufferTimer > 0 && (this.isGrounded || this.coyoteTimer > 0)) {
      this.executeJump();
    }

    const moveX = input.x;
    const moveZ = input.z;
    const isRunning = input.shift;
    const curSpeed = isRunning ? this.runSpeed : this.speed;

    const inputMag = Math.sqrt(moveX * moveX + moveZ * moveZ);
    this.isMoving = inputMag > 0.1;

    let targetVelX = 0;
    let targetVelZ = 0;

    if (this.isMoving) {
      const forwardX = -Math.sin(cameraYaw);
      const forwardZ = -Math.cos(cameraYaw);
      const rightX = -forwardZ;
      const rightZ = forwardX;

      const normX = moveX / inputMag;
      const normZ = moveZ / inputMag;

      const worldDirX = rightX * normX + forwardX * normZ;
      const worldDirZ = rightZ * normX + forwardZ * normZ;

      targetVelX = worldDirX * curSpeed;
      targetVelZ = worldDirZ * curSpeed;
      this.facingAngle = Math.atan2(worldDirX, worldDirZ);
    }

    const friction = this.currentPlatform ? this.currentPlatform.friction : 0.85;
    const accelRate = this.isGrounded ? 14.0 * (1.1 - friction * 0.4) : 4.0;

    this.vel.x += (targetVelX - this.vel.x) * Math.min(1, accelRate * dt);
    this.vel.z += (targetVelZ - this.vel.z) * Math.min(1, accelRate * dt);

    this.vel.y -= this.gravity * dt;
    if (this.vel.y < -35.0) this.vel.y = -35.0;

    const nextPos = this.position.clone();
    nextPos.x += this.vel.x * dt;
    nextPos.y += this.vel.y * dt;
    nextPos.z += this.vel.z * dt;

    this.wasGrounded = this.isGrounded;
    this.isGrounded = false;
    let groundPlatform = null;

    for (const plat of platforms) {
      if (!plat.active || !plat.isSolid) continue;

      const pBox = plat.box;
      const inX = nextPos.x + this.radius > pBox.min.x && nextPos.x - this.radius < pBox.max.x;
      const inZ = nextPos.z + this.radius > pBox.min.z && nextPos.z - this.radius < pBox.max.z;

      if (inX && inZ) {
        const topY = plat.getTopY();
        const prevBottom = this.position.y;
        const nextBottom = nextPos.y;

        if (prevBottom >= topY - 0.25 && nextBottom <= topY + 0.15 && this.vel.y <= 0) {
          nextPos.y = topY;
          this.vel.y = 0;
          this.isGrounded = true;
          groundPlatform = plat;
          break;
        }
      }
    }

    this.position.copy(nextPos);
    this.group.position.copy(this.position);

    if (this.isGrounded && groundPlatform) {
      if (!this.wasGrounded) {
        this.currentPlatform = groundPlatform;
        this.squashScale.set(1.28, 0.72, 1.28);

        const platCenter = groundPlatform.getCenter();
        const distFromCenter = Math.sqrt(
          (this.position.x - platCenter.x) ** 2 + (this.position.z - platCenter.z) ** 2
        );

        if (distFromCenter < 0.65) {
          this.combo++;
          if (window.__triggerComboNotice) window.__triggerComboNotice(this.combo);
          audio.playStarCollect(this.combo);
        } else {
          this.combo = 0;
          if (window.__updateHUD) window.__updateHUD({ combo: 0 });
        }

        groundPlatform.onLand(this, this.position);
      } else {
        groundPlatform.onStay(this, dt);
      }
    } else {
      if (this.wasGrounded && this.currentPlatform) {
        this.currentPlatform.onLeave(this);
        this.currentPlatform = null;
      }
    }

    // Animation
    const animSpeed = isRunning ? 16.0 : 10.0;
    if (this.isGrounded && this.isMoving) {
      this.stepTimer += dt * animSpeed;
      const swing = Math.sin(this.stepTimer) * 0.75;

      this.leftArmPivot.rotation.x = -swing;
      this.rightArmPivot.rotation.x = swing;
      this.leftLegPivot.rotation.x = swing;
      this.rightLegPivot.rotation.x = -swing;

      if (Math.abs(swing) > 0.68 && !this.stepped) {
        this.stepped = true;
        const matType = this.currentPlatform ? this.currentPlatform.type : 'butter';
        audio.playFootstep(matType);
      } else if (Math.abs(swing) < 0.2) {
        this.stepped = false;
      }
    } else if (!this.isGrounded) {
      this.leftArmPivot.rotation.x += (-0.6 - this.leftArmPivot.rotation.x) * Math.min(1, 10 * dt);
      this.rightArmPivot.rotation.x += (-0.6 - this.rightArmPivot.rotation.x) * Math.min(1, 10 * dt);
      this.leftLegPivot.rotation.x += (0.4 - this.leftLegPivot.rotation.x) * Math.min(1, 10 * dt);
      this.rightLegPivot.rotation.x += (-0.4 - this.rightLegPivot.rotation.x) * Math.min(1, 10 * dt);
    } else {
      const breathe = Math.sin(performance.now() * 0.003) * 0.04;
      this.torso.position.y = 1.15 + breathe;
      this.head.position.y = 2.05 + breathe;
      this.leftArmPivot.rotation.x += (0 - this.leftArmPivot.rotation.x) * Math.min(1, 10 * dt);
      this.rightArmPivot.rotation.x += (0 - this.rightArmPivot.rotation.x) * Math.min(1, 10 * dt);
      this.leftLegPivot.rotation.x += (0 - this.leftLegPivot.rotation.x) * Math.min(1, 10 * dt);
      this.rightLegPivot.rotation.x += (0 - this.rightLegPivot.rotation.x) * Math.min(1, 10 * dt);
    }

    if (this.isMoving) {
      const curRot = this.meshContainer.rotation.y;
      let diff = (this.facingAngle - curRot) % (Math.PI * 2);
      if (diff < -Math.PI) diff += Math.PI * 2;
      if (diff > Math.PI) diff -= Math.PI * 2;
      this.meshContainer.rotation.y += diff * Math.min(1, 15.0 * dt);
    }

    this.squashScale.x += (1.0 - this.squashScale.x) * Math.min(1, 12.0 * dt);
    this.squashScale.y += (1.0 - this.squashScale.y) * Math.min(1, 12.0 * dt);
    this.squashScale.z += (1.0 - this.squashScale.z) * Math.min(1, 12.0 * dt);
    this.meshContainer.scale.copy(this.squashScale);

    if (this.position.y < -15.0) {
      this.respawn();
    }
  }
}

/* ==========================================================================
   5. THIRD-PERSON ASMR CAMERA
   ========================================================================== */
class FollowCamera {
  constructor(camera, domElement) {
    this.camera = camera;
    this.domElement = domElement;

    this.yaw = 0.0;
    this.pitch = 0.35;
    this.distance = 7.0;
    this.targetDistance = 7.0;

    this.currentLookAt = new THREE.Vector3();
    this.currentCamPos = new THREE.Vector3();

    this.isDragging = false;
    this.prevMouseX = 0;
    this.prevMouseY = 0;

    this.setupListeners();
  }

  setupListeners() {
    this.domElement.addEventListener('mousedown', (e) => {
      if (e.target.closest('.interactive-ui')) return;
      this.isDragging = true;
      this.prevMouseX = e.clientX;
      this.prevMouseY = e.clientY;
    });

    window.addEventListener('mouseup', () => { this.isDragging = false; });

    window.addEventListener('mousemove', (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.prevMouseX;
      const dy = e.clientY - this.prevMouseY;
      this.prevMouseX = e.clientX;
      this.prevMouseY = e.clientY;

      this.yaw -= dx * 0.005;
      this.pitch += dy * 0.005;
      this.pitch = Math.max(-0.25, Math.min(1.2, this.pitch));
    });

    let touchStartX = 0;
    let touchStartY = 0;
    this.domElement.addEventListener('touchstart', (e) => {
      if (e.target.closest('.interactive-ui') || e.target.closest('#joystick-zone')) return;
      if (e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }
    }, { passive: true });

    this.domElement.addEventListener('touchmove', (e) => {
      if (e.target.closest('.interactive-ui') || e.target.closest('#joystick-zone')) return;
      if (e.touches.length === 1) {
        const dx = e.touches[0].clientX - touchStartX;
        const dy = e.touches[0].clientY - touchStartY;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;

        this.yaw -= dx * 0.007;
        this.pitch += dy * 0.007;
        this.pitch = Math.max(-0.25, Math.min(1.2, this.pitch));
      }
    }, { passive: true });

    window.addEventListener('wheel', (e) => {
      this.targetDistance += e.deltaY * 0.005;
      this.targetDistance = Math.max(3.5, Math.min(12.0, this.targetDistance));
    }, { passive: true });
  }

  update(dt, targetPos) {
    this.distance += (this.targetDistance - this.distance) * Math.min(1, 10 * dt);

    const targetLookAt = targetPos.clone();
    targetLookAt.y += 1.6;

    this.currentLookAt.x += (targetLookAt.x - this.currentLookAt.x) * Math.min(1, 12.0 * dt);
    this.currentLookAt.y += (targetLookAt.y - this.currentLookAt.y) * Math.min(1, 12.0 * dt);
    this.currentLookAt.z += (targetLookAt.z - this.currentLookAt.z) * Math.min(1, 12.0 * dt);

    const cosPitch = Math.cos(this.pitch);
    const sinPitch = Math.sin(this.pitch);
    const sinYaw = Math.sin(this.yaw);
    const cosYaw = Math.cos(this.yaw);

    const desiredCamPos = new THREE.Vector3(
      this.currentLookAt.x + this.distance * cosPitch * sinYaw,
      this.currentLookAt.y + this.distance * sinPitch,
      this.currentLookAt.z + this.distance * cosPitch * cosYaw
    );

    this.currentCamPos.x += (desiredCamPos.x - this.currentCamPos.x) * Math.min(1, 9.0 * dt);
    this.currentCamPos.y += (desiredCamPos.y - this.currentCamPos.y) * Math.min(1, 9.0 * dt);
    this.currentCamPos.z += (desiredCamPos.z - this.currentCamPos.z) * Math.min(1, 9.0 * dt);

    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);
  }
}

/* ==========================================================================
   6. ENVIRONMENT (Night Sky, Crescent Moon, Clouds, Warm Lighting)
   ========================================================================== */
class Environment {
  constructor(scene) {
    this.scene = scene;
    this.clouds = [];

    this.setupLighting();
    this.setupSky();
    this.setupCrescentMoon();
    this.setupFloatingClouds();
  }

  setupLighting() {
    const ambient = new THREE.AmbientLight(0x2d3a66, 1.2);
    this.scene.add(ambient);

    const hemiLight = new THREE.HemisphereLight(0x485460, 0xdfe4ea, 0.7);
    this.scene.add(hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfff3cd, 1.8);
    this.dirLight.position.set(25, 45, 20);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.width = 2048;
    this.dirLight.shadow.mapSize.height = 2048;
    this.dirLight.shadow.camera.near = 0.5;
    this.dirLight.shadow.camera.far = 120;
    this.dirLight.shadow.camera.left = -30;
    this.dirLight.shadow.camera.right = 30;
    this.dirLight.shadow.camera.top = 30;
    this.dirLight.shadow.camera.bottom = -30;
    this.dirLight.shadow.bias = -0.0005;
    this.scene.add(this.dirLight);
  }

  setupSky() {
    this.scene.background = new THREE.Color(0x0a0e27);
    this.scene.fog = new THREE.FogExp2(0x0e1438, 0.008);

    const starCount = 1400;
    const starGeo = new THREE.BufferGeometry();
    const starPositions = new Float32Array(starCount * 3);

    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 0.95 + 0.05);
      const radius = 160 + Math.random() * 60;

      starPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = radius * Math.cos(phi);
      starPositions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }

    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 1.8,
      transparent: true,
      opacity: 0.9
    });

    this.starPoints = new THREE.Points(starGeo, starMat);
    this.scene.add(this.starPoints);
  }

  setupCrescentMoon() {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, 8, -Math.PI * 0.45, Math.PI * 0.45, false);
    shape.absarc(2.8, 0, 7.2, Math.PI * 0.42, -Math.PI * 0.42, true);

    const extrudeSettings = { depth: 1.2, bevelEnabled: true, bevelThickness: 0.3, bevelSize: 0.3, steps: 1 };
    const moonGeo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    moonGeo.center();

    const moonMat = new THREE.MeshStandardMaterial({
      color: 0xfffae6,
      emissive: 0xfff3b3,
      emissiveIntensity: 0.85,
      roughness: 0.2
    });

    this.moon = new THREE.Mesh(moonGeo, moonMat);
    this.moon.position.set(45, 65, -80);
    this.moon.rotation.z = 0.35;
    this.moon.rotation.y = -0.4;
    this.scene.add(this.moon);

    const haloGeo = new THREE.PlaneGeometry(36, 36);
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 5, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255, 248, 220, 0.45)');
    grad.addColorStop(0.5, 'rgba(255, 235, 160, 0.15)');
    grad.addColorStop(1, 'rgba(255, 235, 160, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    const haloTexture = new THREE.CanvasTexture(canvas);
    const haloMat = new THREE.MeshBasicMaterial({
      map: haloTexture,
      transparent: true,
      opacity: 0.85,
      depthWrite: false
    });
    this.moonHalo = new THREE.Mesh(haloGeo, haloMat);
    this.moonHalo.position.copy(this.moon.position);
    this.moonHalo.position.z -= 1.0;
    this.scene.add(this.moonHalo);
  }

  setupFloatingClouds() {
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0x2b3864,
      roughness: 0.9,
      transparent: true,
      opacity: 0.55
    });

    for (let c = 0; c < 8; c++) {
      const cloudGroup = new THREE.Group();
      const numPuffs = 4 + Math.floor(Math.random() * 4);

      for (let p = 0; p < numPuffs; p++) {
        const radius = 3.5 + Math.random() * 4.0;
        const puff = new THREE.Mesh(new THREE.SphereGeometry(radius, 8, 8), cloudMat);
        puff.position.set(
          (p - numPuffs / 2) * 4.5 + (Math.random() - 0.5) * 2,
          (Math.random() - 0.5) * 2.0,
          (Math.random() - 0.5) * 3.0
        );
        cloudGroup.add(puff);
      }

      cloudGroup.position.set(
        (Math.random() - 0.5) * 120,
        15 + Math.random() * 30,
        -40 - Math.random() * 100
      );
      cloudGroup.userData = { driftSpeed: 0.8 + Math.random() * 1.2 };

      this.scene.add(cloudGroup);
      this.clouds.push(cloudGroup);
    }
  }

  update(dt, playerPos) {
    if (playerPos) {
      this.dirLight.position.x = playerPos.x + 25;
      this.dirLight.position.z = playerPos.z + 20;
      this.dirLight.target.position.copy(playerPos);
      this.dirLight.target.updateMatrixWorld();
    }

    if (this.starPoints) this.starPoints.rotation.y += 0.005 * dt;

    for (const cloud of this.clouds) {
      cloud.position.x += cloud.userData.driftSpeed * dt;
      if (cloud.position.x > 80) cloud.position.x = -80;
    }

    if (this.moonHalo) {
      const pulse = 1.0 + Math.sin(performance.now() * 0.0015) * 0.06;
      this.moonHalo.scale.set(pulse, pulse, pulse);
    }
  }
}

/* ==========================================================================
   7. LEVEL MANAGER, ITEMS & PROCEDURAL ZEN MODE
   ========================================================================== */
class StarItem {
  constructor(scene, pos) {
    this.scene = scene;
    this.pos = pos.clone();
    this.collected = false;

    const shape = new THREE.Shape();
    const points = 5;
    const outerRadius = 0.55;
    const innerRadius = 0.28;

    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerRadius : innerRadius;
      const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();

    const extrudeSettings = { depth: 0.18, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.05, bevelThickness: 0.05 };
    const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    geo.center();

    const mat = new THREE.MeshStandardMaterial({
      color: 0xffe066,
      emissive: 0xffc048,
      emissiveIntensity: 0.5,
      roughness: 0.2,
      metalness: 0.3
    });

    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.position.copy(this.pos);
    this.scene.add(this.mesh);
  }

  update(dt, player) {
    if (this.collected) return;
    const time = performance.now() * 0.0025;
    this.mesh.rotation.y += 2.0 * dt;
    this.mesh.rotation.z = Math.sin(time) * 0.15;
    this.mesh.position.y = this.pos.y + Math.sin(time * 2.0) * 0.15;

    const dist = this.mesh.position.distanceTo(player.position.clone().add(new THREE.Vector3(0, 1.0, 0)));
    if (dist < 1.3) this.collect(player);
  }

  collect(player) {
    this.collected = true;
    player.totalStars++;
    audio.playStarCollect(player.combo + 2);

    if (player.particleManager) {
      player.particleManager.spawnSparkles(this.mesh.position, 16, 0xfff07c);
    }

    if (window.__updateHUD) window.__updateHUD({ stars: player.totalStars });

    this.scene.remove(this.mesh);
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }

  dispose() {
    this.scene.remove(this.mesh);
  }
}

class CheckpointPad {
  constructor(scene, pos, index) {
    this.scene = scene;
    this.pos = pos.clone();
    this.index = index;
    this.active = false;

    const geo = new THREE.CylinderGeometry(1.6, 1.8, 0.25, 24);
    this.mat = new THREE.MeshStandardMaterial({
      color: 0xa55eea,
      emissive: 0x8854d0,
      emissiveIntensity: 0.2,
      roughness: 0.3
    });

    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.position.copy(pos);
    this.mesh.position.y += 0.12;
    this.scene.add(this.mesh);

    const ringGeo = new THREE.TorusGeometry(1.4, 0.06, 12, 32);
    this.ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 });
    this.ring = new THREE.Mesh(ringGeo, this.ringMat);
    this.ring.rotation.x = Math.PI / 2;
    this.ring.position.y = 0.15;
    this.mesh.add(this.ring);
  }

  check(player) {
    if (this.active) return;
    const dist = this.mesh.position.distanceTo(player.position);
    if (dist < 1.8) {
      this.active = true;
      player.setCheckpoint(this.pos);
      this.mat.color.setHex(0x20bf6b);
      this.mat.emissive.setHex(0x2ed573);
      this.mat.emissiveIntensity = 0.6;
      this.ringMat.color.setHex(0x7bed9f);

      audio.playCheckpoint();
      if (player.particleManager) {
        player.particleManager.spawnSparkles(this.mesh.position, 20, 0x2ed573);
      }
    }
  }

  dispose() {
    this.scene.remove(this.mesh);
  }
}

const LEVEL_CONFIGS = [
  {
    id: 1,
    title: "Fase 1: Manteiga Suave",
    startPos: new THREE.Vector3(0, 2, 0),
    platforms: [
      { type: 'butter', pos: [0, 0, 0], size: [4.5, 0.9, 4.5] },
      { type: 'butter', pos: [0, 0.8, -4.5] },
      { type: 'butter', pos: [0, 1.8, -9.0] },
      { type: 'butter', pos: [2.5, 2.8, -13.5] },
      { type: 'butter', pos: [2.5, 3.8, -18.0] },
      { type: 'butter', pos: [0, 4.8, -22.5] },
      { type: 'butter', pos: [-2.5, 5.8, -27.0] },
      { type: 'butter', pos: [0, 6.8, -32.0], size: [5.0, 1.0, 5.0] }
    ],
    checkpoints: [[0, 3.8, -18.0]],
    stars: [[0, 2.2, -4.5], [2.5, 4.2, -18.0], [0, 6.2, -22.5]]
  },
  {
    id: 2,
    title: "Fase 2: Salto Gelatinoso",
    startPos: new THREE.Vector3(0, 2, 0),
    platforms: [
      { type: 'butter', pos: [0, 0, 0], size: [4.5, 0.9, 4.5] },
      { type: 'butter', pos: [0, 0.8, -4.5] },
      { type: 'slime', pos: [0, 1.6, -9.5], size: [3.5, 1.0, 3.5] },
      { type: 'butter', pos: [0, 6.0, -18.5] },
      { type: 'butter', pos: [3.0, 6.8, -23.0] },
      { type: 'slime', pos: [3.0, 7.5, -28.0] },
      { type: 'butter', pos: [-1.0, 12.0, -37.0], size: [5.0, 1.0, 5.0] }
    ],
    checkpoints: [[0, 6.0, -18.5]],
    stars: [[0, 4.5, -14.0], [3.0, 10.0, -32.5], [-1.0, 13.5, -37.0]]
  },
  {
    id: 3,
    title: "Fase 3: Cera Crocante",
    startPos: new THREE.Vector3(0, 2, 0),
    platforms: [
      { type: 'butter', pos: [0, 0, 0], size: [4.5, 0.9, 4.5] },
      { type: 'wax', pos: [0, 0.8, -4.5], color: 0xff7675 },
      { type: 'wax', pos: [0, 1.6, -9.0], color: 0xfd79a8 },
      { type: 'butter', pos: [0, 2.4, -13.5], size: [3.8, 0.9, 3.8] },
      { type: 'wax', pos: [2.5, 3.2, -18.0], color: 0xe84393 },
      { type: 'wax', pos: [-2.5, 4.0, -22.5], color: 0xff7675 },
      { type: 'slime', pos: [0, 4.8, -27.5] },
      { type: 'wax', pos: [0, 9.5, -35.0], color: 0xfd79a8 },
      { type: 'butter', pos: [0, 10.5, -40.0], size: [5.0, 1.0, 5.0] }
    ],
    checkpoints: [[0, 2.4, -13.5]],
    stars: [[0, 2.0, -9.0], [0, 7.5, -31.0], [0, 12.0, -40.0]]
  },
  {
    id: 4,
    title: "Fase 4: Tapete de Bolhas",
    startPos: new THREE.Vector3(0, 2, 0),
    platforms: [
      { type: 'butter', pos: [0, 0, 0], size: [4.5, 0.9, 4.5] },
      { type: 'bubble', pos: [0, 0.8, -4.5], size: [3.6, 0.7, 3.6] },
      { type: 'bubble', pos: [0, 1.6, -9.5], size: [3.6, 0.7, 3.6] },
      { type: 'sand', pos: [0, 2.4, -14.5], size: [3.5, 0.8, 3.5] },
      { type: 'bubble', pos: [3.0, 3.2, -19.5], size: [3.6, 0.7, 3.6] },
      { type: 'bubble', pos: [-3.0, 4.0, -24.5], size: [3.6, 0.7, 3.6] },
      { type: 'slime', pos: [0, 4.8, -29.5] },
      { type: 'bubble', pos: [0, 9.5, -37.5], size: [4.5, 0.8, 4.5] },
      { type: 'butter', pos: [0, 10.5, -43.0], size: [5.0, 1.0, 5.0] }
    ],
    checkpoints: [[0, 2.4, -14.5]],
    stars: [[0, 2.0, -9.5], [3.0, 3.6, -19.5], [0, 12.0, -43.0]]
  },
  {
    id: 5,
    title: "Fase 5: Sinfonia ASMR Completa",
    startPos: new THREE.Vector3(0, 2, 0),
    platforms: [
      { type: 'butter', pos: [0, 0, 0], size: [4.5, 0.9, 4.5] },
      { type: 'butter', pos: [0, 0.8, -4.5] },
      { type: 'bubble', pos: [2.5, 1.6, -9.0] },
      { type: 'wax', pos: [0, 2.4, -13.5] },
      { type: 'slime', pos: [-2.5, 3.2, -18.0] },
      { type: 'sand', pos: [0, 8.0, -26.5], size: [4.0, 0.9, 4.0] },
      { type: 'wax', pos: [3.0, 8.8, -31.5] },
      { type: 'bubble', pos: [0, 9.6, -36.5] },
      { type: 'slime', pos: [0, 10.4, -42.0] },
      { type: 'butter', pos: [0, 15.5, -51.0], size: [6.0, 1.0, 6.0] }
    ],
    checkpoints: [[0, 8.0, -26.5]],
    stars: [[2.5, 2.0, -9.0], [-2.5, 6.0, -22.0], [0, 12.5, -46.5], [0, 17.0, -51.0]]
  }
];

class LevelManager {
  constructor(scene) {
    this.scene = scene;
    this.platforms = [];
    this.checkpoints = [];
    this.stars = [];
    this.currentLevelIndex = 0;
    this.isZenMode = false;

    this.zenNextZ = -5;
    this.zenNextY = 0;
    this.zenStepCount = 0;
  }

  loadLevel(index, player) {
    this.clear();
    this.isZenMode = false;
    this.currentLevelIndex = index % LEVEL_CONFIGS.length;
    const config = LEVEL_CONFIGS[this.currentLevelIndex];

    config.platforms.forEach(pData => {
      const p = createPlatform(pData.type, {
        position: new THREE.Vector3(pData.pos[0], pData.pos[1], pData.pos[2]),
        size: pData.size ? new THREE.Vector3(pData.size[0], pData.size[1], pData.size[2]) : undefined,
        color: pData.color
      });
      this.platforms.push(p);
      this.scene.add(p.group);
    });

    if (config.checkpoints) {
      config.checkpoints.forEach((cpPos, idx) => {
        const cp = new CheckpointPad(this.scene, new THREE.Vector3(cpPos[0], cpPos[1], cpPos[2]), idx);
        this.checkpoints.push(cp);
      });
    }

    if (config.stars) {
      config.stars.forEach(sPos => {
        const star = new StarItem(this.scene, new THREE.Vector3(sPos[0], sPos[1], sPos[2]));
        this.stars.push(star);
      });
    }

    player.setCheckpoint(config.startPos);
    player.position.copy(config.startPos);
    player.vel.set(0, 0, 0);

    return config;
  }

  startZenMode(player) {
    this.clear();
    this.isZenMode = true;
    this.zenNextZ = 0;
    this.zenNextY = 0;
    this.zenStepCount = 0;

    const startPlat = createPlatform('butter', {
      position: new THREE.Vector3(0, 0, 0),
      size: new THREE.Vector3(5, 1, 5)
    });
    this.platforms.push(startPlat);
    this.scene.add(startPlat.group);

    player.setCheckpoint(new THREE.Vector3(0, 2, 0));
    player.position.set(0, 2, 0);
    player.vel.set(0, 0, 0);

    for (let i = 0; i < 15; i++) {
      this.generateZenStep();
    }
  }

  generateZenStep() {
    this.zenStepCount++;
    const types = ['butter', 'slime', 'wax', 'bubble', 'sand'];
    const chosenType = types[Math.floor(Math.random() * types.length)];

    const xOffset = (Math.random() - 0.5) * 4.5;
    const yDelta = 0.6 + Math.random() * 0.7;
    const zDelta = 4.2 + Math.random() * 1.5;

    this.zenNextZ -= zDelta;
    this.zenNextY += yDelta;

    const plat = createPlatform(chosenType, {
      position: new THREE.Vector3(xOffset, this.zenNextY, this.zenNextZ),
      size: new THREE.Vector3(3.2 + Math.random() * 0.8, 0.8, 3.2 + Math.random() * 0.8)
    });

    this.platforms.push(plat);
    this.scene.add(plat.group);

    if (Math.random() < 0.45) {
      const star = new StarItem(this.scene, new THREE.Vector3(xOffset, this.zenNextY + 1.2, this.zenNextZ));
      this.stars.push(star);
    }
  }

  update(dt, player) {
    for (const p of this.platforms) p.update(dt);
    for (const cp of this.checkpoints) cp.check(player);
    for (const star of this.stars) star.update(dt, player);

    if (this.isZenMode) {
      if (player.position.z < this.zenNextZ + 35) {
        for (let i = 0; i < 6; i++) this.generateZenStep();
      }
      if (player.isGrounded && player.position.y > player.checkpoint.y + 4.0) {
        player.setCheckpoint(player.position);
      }
      while (this.platforms.length > 30 && this.platforms[0].position.z > player.position.z + 25) {
        const old = this.platforms.shift();
        old.dispose(this.scene);
      }
    } else {
      const lastPlat = this.platforms[this.platforms.length - 1];
      if (lastPlat && player.isGrounded && player.currentPlatform === lastPlat) {
        if (!this.levelCompleted) {
          this.levelCompleted = true;
          audio.playCheckpoint();
          if (window.__onLevelComplete) window.__onLevelComplete(this.currentLevelIndex + 1);
        }
      } else {
        this.levelCompleted = false;
      }
    }
  }

  clear() {
    this.platforms.forEach(p => p.dispose(this.scene));
    this.platforms = [];
    this.checkpoints.forEach(cp => cp.dispose());
    this.checkpoints = [];
    this.stars.forEach(s => s.dispose());
    this.stars = [];
  }
}

/* ==========================================================================
   8. UI MANAGER & TOUCH CONTROLS
   ========================================================================== */
class UIManager {
  constructor(game) {
    this.game = game;
    this.inputState = { x: 0, z: 0, jump: false, shift: false };

    this.mainMenu = document.getElementById('main-menu');
    this.hud = document.getElementById('hud');
    this.pauseModal = document.getElementById('pause-modal');
    this.settingsModal = document.getElementById('settings-modal');
    this.winModal = document.getElementById('win-modal');
    this.comboNotice = document.getElementById('combo-notice');
    this.comboNumber = document.getElementById('combo-number');
    this.comboLabel = document.getElementById('combo-label');

    this.levelDisplay = document.getElementById('hud-level');
    this.starsDisplay = document.getElementById('hud-stars');
    this.comboDisplay = document.getElementById('hud-combo');

    this.joystickZone = document.getElementById('joystick-zone');
    this.joystickKnob = document.getElementById('joystick-knob');
    this.mobileJumpBtn = document.getElementById('mobile-jump-btn');

    this.setupKeyboardInput();
    this.setupMobileInput();
    this.setupButtons();
    this.setupAudioSliders();

    window.__updateHUD = (data) => this.updateHUD(data);
    window.__triggerComboNotice = (combo) => this.triggerComboNotice(combo);
    window.__onLevelComplete = (lvl) => this.onLevelComplete(lvl);
  }

  setupKeyboardInput() {
    const keys = {};

    window.addEventListener('keydown', (e) => {
      audio.init();

      if (e.code === 'KeyW' || e.code === 'ArrowUp') keys['w'] = true;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') keys['s'] = true;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') keys['a'] = true;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') keys['d'] = true;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.inputState.shift = true;

      if (e.code === 'Space') {
        if (!e.repeat) this.game.player.jump();
      }

      if (e.code === 'Escape') this.togglePause();

      this.updateMovementFromKeys(keys);
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'KeyW' || e.code === 'ArrowUp') keys['w'] = false;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') keys['s'] = false;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') keys['a'] = false;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') keys['d'] = false;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.inputState.shift = false;

      this.updateMovementFromKeys(keys);
    });
  }

  updateMovementFromKeys(keys) {
    let x = 0;
    let z = 0;
    if (keys['w']) z += 1;
    if (keys['s']) z -= 1;
    if (keys['a']) x -= 1;
    if (keys['d']) x += 1;

    const mag = Math.sqrt(x * x + z * z);
    if (mag > 0) {
      x /= mag;
      z /= mag;
    }

    if (!this.touchActive) {
      this.inputState.x = x;
      this.inputState.z = z;
    }
  }

  setupMobileInput() {
    if (!this.joystickZone || !this.joystickKnob) return;

    let touchId = null;
    let startX = 0;
    let startY = 0;
    const maxRadius = 45;

    this.joystickZone.addEventListener('touchstart', (e) => {
      audio.init();
      const touch = e.changedTouches[0];
      touchId = touch.identifier;
      const rect = this.joystickZone.getBoundingClientRect();
      startX = rect.left + rect.width / 2;
      startY = rect.top + rect.height / 2;
      this.touchActive = true;
    }, { passive: false });

    this.joystickZone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) {
        const touch = e.changedTouches[i];
        if (touch.identifier === touchId) {
          let dx = touch.clientX - startX;
          let dy = touch.clientY - startY;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist > maxRadius) {
            dx = (dx / dist) * maxRadius;
            dy = (dy / dist) * maxRadius;
          }

          this.joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
          this.inputState.x = dx / maxRadius;
          this.inputState.z = -dy / maxRadius;
        }
      }
    }, { passive: false });

    const endTouch = (e) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === touchId) {
          touchId = null;
          this.touchActive = false;
          this.joystickKnob.style.transform = `translate(0px, 0px)`;
          this.inputState.x = 0;
          this.inputState.z = 0;
        }
      }
    };

    this.joystickZone.addEventListener('touchend', endTouch);
    this.joystickZone.addEventListener('touchcancel', endTouch);

    if (this.mobileJumpBtn) {
      this.mobileJumpBtn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        audio.init();
        this.game.player.jump();
      }, { passive: false });
    }
  }

  setupButtons() {
    document.getElementById('btn-play').addEventListener('click', () => {
      audio.init();
      this.mainMenu.classList.add('hidden');
      this.hud.classList.remove('hidden');
      this.game.startMode('campaign', 0);
    });

    document.getElementById('btn-zen').addEventListener('click', () => {
      audio.init();
      this.mainMenu.classList.add('hidden');
      this.hud.classList.remove('hidden');
      this.game.startMode('zen');
    });

    document.getElementById('btn-settings').addEventListener('click', () => {
      this.settingsModal.classList.remove('hidden');
    });

    document.getElementById('btn-close-settings').addEventListener('click', () => {
      this.settingsModal.classList.add('hidden');
    });

    document.getElementById('btn-pause').addEventListener('click', () => {
      this.togglePause();
    });

    document.getElementById('btn-resume').addEventListener('click', () => {
      this.togglePause();
    });

    document.getElementById('btn-restart').addEventListener('click', () => {
      this.pauseModal.classList.add('hidden');
      this.game.restartCurrent();
    });

    document.getElementById('btn-menu').addEventListener('click', () => {
      this.pauseModal.classList.add('hidden');
      this.hud.classList.add('hidden');
      this.mainMenu.classList.remove('hidden');
      this.game.isPaused = false;
    });

    document.getElementById('btn-next-level').addEventListener('click', () => {
      this.winModal.classList.add('hidden');
      this.game.nextLevel();
    });
  }

  setupAudioSliders() {
    document.getElementById('slider-master').addEventListener('input', (e) => {
      audio.setVolume('master', parseFloat(e.target.value));
    });

    document.getElementById('slider-sfx').addEventListener('input', (e) => {
      audio.setVolume('sfx', parseFloat(e.target.value));
    });

    document.getElementById('slider-music').addEventListener('input', (e) => {
      audio.setVolume('music', parseFloat(e.target.value));
    });
  }

  togglePause() {
    this.game.isPaused = !this.game.isPaused;
    if (this.game.isPaused) this.pauseModal.classList.remove('hidden');
    else this.pauseModal.classList.add('hidden');
  }

  updateHUD(data) {
    if (data.level !== undefined) this.levelDisplay.textContent = data.level;
    if (data.stars !== undefined) this.starsDisplay.textContent = data.stars;
    if (data.combo !== undefined) this.comboDisplay.textContent = data.combo;
  }

  triggerComboNotice(combo) {
    const praises = ['PERFEITO!', 'SUAVE!', 'CREMOSO!', 'CROCANTE!', 'DELÍCIA!', 'HARMONIA!'];
    const text = praises[Math.min(combo - 1, praises.length - 1)];

    this.comboNumber.textContent = `+${combo}`;
    this.comboLabel.textContent = text;
    this.comboNotice.classList.remove('active');
    void this.comboNotice.offsetWidth;
    this.comboNotice.classList.add('active');

    if (this.comboDisplay) this.comboDisplay.textContent = combo;
  }

  onLevelComplete(levelNumber) {
    document.getElementById('win-title').textContent = `Fase ${levelNumber} Concluída!`;
    document.getElementById('win-desc').textContent = `Sensações relaxantes dominadas com sucesso ✨`;
    this.winModal.classList.remove('hidden');
  }

  getInput() {
    return this.inputState;
  }
}

/* ==========================================================================
   9. MAIN COORDINATOR & GAME LOOP
   ========================================================================== */
class ASMRGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.isPaused = false;
    this.currentMode = 'campaign';
    this.currentLevelIdx = 0;

    this.initScene();
    this.initSubsystems();
    this.setupResize();
    this.lastTime = performance.now();

    requestAnimationFrame((t) => this.loop(t));
  }

  initScene() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 350);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    if (THREE.ACESFilmicToneMapping) this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    if (THREE.PCFSoftShadowMap) this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  initSubsystems() {
    this.followCamera = new FollowCamera(this.camera, this.canvas);
    this.particleManager = new ParticleManager(this.scene);
    this.environment = new Environment(this.scene);
    this.player = new Player(this.scene, this.particleManager);
    window.__gamePlayer = this.player;

    this.levelManager = new LevelManager(this.scene);
    this.ui = new UIManager(this);

    this.startMode('campaign', 0);
  }

  startMode(mode, levelIdx = 0) {
    this.currentMode = mode;
    this.currentLevelIdx = levelIdx;

    if (mode === 'campaign') {
      const config = this.levelManager.loadLevel(this.currentLevelIdx, this.player);
      this.ui.updateHUD({
        level: config.title.split(':')[0],
        stars: this.player.totalStars,
        combo: 0
      });
    } else {
      this.levelManager.startZenMode(this.player);
      this.ui.updateHUD({
        level: 'Modo Zen 🌸',
        stars: this.player.totalStars,
        combo: 0
      });
    }
  }

  restartCurrent() {
    this.startMode(this.currentMode, this.currentLevelIdx);
  }

  nextLevel() {
    const nextIdx = this.currentLevelIdx + 1;
    if (nextIdx < LEVEL_CONFIGS.length) {
      this.startMode('campaign', nextIdx);
    } else {
      this.startMode('zen');
    }
  }

  setupResize() {
    window.addEventListener('resize', () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(width, height);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    });
  }

  loop(currentTime) {
    requestAnimationFrame((t) => this.loop(t));

    const rawDt = (currentTime - this.lastTime) * 0.001;
    this.lastTime = currentTime;
    const dt = Math.min(rawDt, 0.066);

    if (!this.isPaused) {
      const input = this.ui.getInput();

      this.player.update(dt, input, this.followCamera.yaw, this.levelManager.platforms);
      this.followCamera.update(dt, this.player.position);
      this.levelManager.update(dt, this.player);
      this.particleManager.update(dt);
      this.environment.update(dt, this.player.position);
    }

    this.renderer.render(this.scene, this.camera);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new ASMRGame();
});
