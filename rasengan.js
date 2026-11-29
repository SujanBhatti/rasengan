// =============================================================================
// Rasengan AR - High-Fidelity Anime-Style WebGL Chakra Effects Engine
// Stage 5 Rasengan (Two-Hand Mode) + Stage 6 Rasen Shuriken (One-Hand Mode)
// Powered by Three.js (Optimized for 60fps on standard laptops)
// =============================================================================

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

/**
 * Procedural circular particle glow texture with exponential falloff.
 */
function createGlowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.18, 'rgba(210, 250, 255, 0.95)');
  g.addColorStop(0.42, 'rgba(0, 220, 255, 0.65)');
  g.addColorStop(0.72, 'rgba(0, 120, 255, 0.22)');
  g.addColorStop(1, 'rgba(0, 40, 200, 0)');

  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Procedural multi-layered chakra aura corona texture with intense bloom.
 */
function createAuraTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0, 'rgba(225, 250, 255, 0.95)');
  g.addColorStop(0.2, 'rgba(60, 225, 255, 0.7)');
  g.addColorStop(0.5, 'rgba(0, 160, 255, 0.35)');
  g.addColorStop(0.8, 'rgba(0, 80, 220, 0.1)');
  g.addColorStop(1, 'rgba(0, 20, 140, 0)');

  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Blinding white-blue core bloom texture.
 */
function createCoreFlareTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.3, 'rgba(220, 250, 255, 0.95)');
  g.addColorStop(0.6, 'rgba(100, 230, 255, 0.45)');
  g.addColorStop(1, 'rgba(0, 140, 255, 0)');

  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Procedurally generates the 3D aerodynamic four-point Rasen Shuriken blade geometry.
 * Each blade is a sweeping 3D curved scythe with thickness along Z and luminous vertex colors.
 */
function createShurikenBladeGeometry() {
  const blades = 4;
  const radialSegments = 24;
  const widthSegments = 8;
  const positions = [];
  const colors = [];
  const indices = [];

  const cCore = new THREE.Color(0xffffff);
  const cCyan = new THREE.Color(0x38bdf8);
  const cDeep = new THREE.Color(0x0284c7);

  let vertexOffset = 0;

  for (let b = 0; b < blades; b++) {
    const baseTheta = b * (Math.PI / 2);
    const bladeStartIdx = vertexOffset;

    for (let r = 0; r <= radialSegments; r++) {
      const u = r / radialSegments; // 0.0 (base) -> 1.0 (tip)
      const radius = 0.55 + 2.35 * u;
      const sweepAngle = baseTheta + 1.12 * Math.pow(u, 1.25);

      // Aerodynamic chord width: broad belly, sharp tapering tip
      const chordWidth = Math.sin(u * Math.PI) * 0.54 * (1 - u * 0.18) + (1 - u) * 0.16;

      const spineX = radius * Math.cos(sweepAngle);
      const spineY = radius * Math.sin(sweepAngle);

      // Tangent & Normal to spine curve
      const tangX = -Math.sin(sweepAngle) * radius - 1.4 * Math.sin(sweepAngle);
      const tangY = Math.cos(sweepAngle) * radius + 1.4 * Math.cos(sweepAngle);
      const tangLen = Math.hypot(tangX, tangY) || 1;
      const normX = -tangY / tangLen;
      const normY = tangX / tangLen;

      for (let w = 0; w <= widthSegments; w++) {
        const v = (w / widthSegments) * 2 - 1; // -1 to +1
        const offset = v * chordWidth;
        const px = spineX + normX * offset;
        const py = spineY + normY * offset;
        // 3D Airfoil curvature thickness along Z
        const pz = 0.12 * (1 - Math.pow(u, 0.75)) * Math.cos(v * Math.PI * 0.5);

        positions.push(px, py, pz);

        // Vertex color: pure white at spine, cyan on body, electric blue at cutting edges
        const edgeDist = Math.abs(v);
        const col = new THREE.Color();
        if (edgeDist < 0.28) {
          col.copy(cCore).lerp(cCyan, edgeDist / 0.28 * 0.35);
        } else {
          col.copy(cCyan).lerp(cDeep, (edgeDist - 0.28) / 0.72);
        }
        colors.push(col.r, col.g, col.b);
        vertexOffset++;
      }
    }

    // Connect faces
    const rowStride = widthSegments + 1;
    for (let r = 0; r < radialSegments; r++) {
      for (let w = 0; w < widthSegments; w++) {
        const i0 = bladeStartIdx + r * rowStride + w;
        const i1 = i0 + 1;
        const i2 = i0 + rowStride;
        const i3 = i2 + 1;

        indices.push(i0, i2, i1);
        indices.push(i1, i2, i3);
      }
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

export class RasenganEffect {
  constructor(canvasElement) {
    this.canvas = canvasElement;
    this.scene = null;
    this.camera = null;
    this.renderer = null;

    // Operating mode state: 'none' | 'rasengan' | 'rasenshuriken'
    this.activeMode = 'none';

    // Procedural Textures
    this.glowTexture = null;
    this.auraTexture = null;
    this.coreFlareTexture = null;

    // =========================================================================
    // 1. TWO-HAND RASENGAN VISUAL SYSTEM (Stage 5 intact)
    // =========================================================================
    this.rootGroup = null; // Two-hand Rasengan container
    this.coreMesh = null;
    this.coreFlare = null;
    this.innerShell = null;
    this.midShell = null;
    this.outerShell = null;
    this.rings = [];
    this.innerAuraSprite = null;
    this.outerAuraSprite = null;

    this.vortexParticles = null;
    this.vortexData = [];
    this.vortexCount = 500;

    this.orbitParticles = null;
    this.orbitData = [];
    this.orbitCount = 600;

    this.sparkParticles = null;
    this.sparkData = [];
    this.sparkCount = 300;

    this.streamLines = null;
    this.streamCount = 75;
    this.streamData = [];

    this.lightningLines = null;
    this.arcCount = 7;
    this.ptsPerArc = 8;
    this.lightningData = [];

    this.burstRing = null;

    // Rasengan tracking & charging state
    this.rasenganOpacity = 0;
    this.rasenganTargetOpacity = 0;
    this.rasenganPos = { x: 0, y: 0 };
    this.rasenganRadius = 50;
    this.rasenganCharge = 0;
    this.rasenganChargeDuration = 3.5;
    this.rasenganFullyCharged = false;
    this.rasenganBurstTimer = 0;
    this.rasenganBurstDuration = 0.45;
    this.rasenganHasBurstTriggered = false;
    this.rasenganWasHeld = false;

    // =========================================================================
    // 2. ONE-HAND RASEN SHURIKEN VISUAL SYSTEM (Stage 6)
    // =========================================================================
    this.shurikenGroup = null; // One-hand Rasen Shuriken container
    this.shurikenCoreMesh = null;
    this.shurikenCoreFlare = null;
    this.shurikenCoreShell = null;

    this.shurikenBladeMesh = null;
    this.shurikenBladeLattice = null;
    this.shurikenSecondaryTurbine = null;
    this.shurikenTurbineRings = [];

    this.shurikenBladeTrails = null;
    this.shurikenTrailCount = 64;

    this.shurikenParticles = null;
    this.shurikenParticleCount = 750;
    this.shurikenParticleData = [];

    this.shurikenInnerAura = null;
    this.shurikenOuterAura = null;
    this.shurikenBurstRing = null;

    // Rasen Shuriken tracking & charging state
    this.shurikenOpacity = 0;
    this.shurikenTargetOpacity = 0;
    this.shurikenPos = { x: 0, y: 0 };
    this.shurikenRadius = 60;
    this.shurikenCharge = 0;
    this.shurikenChargeDuration = 3.5;
    this.shurikenFullyCharged = false;
    this.shurikenBurstTimer = 0;
    this.shurikenBurstDuration = 0.45;
    this.shurikenHasBurstTriggered = false;
    this.shurikenWasHeld = false;

    // Global properties for backward compatibility
    this.opacity = 0;
    this.charge = 0;
    this.isFullyCharged = false;

    this.isInitialized = false;
  }

  /**
   * Initialize Three.js scene, camera, renderer, and both visual hierarchies
   */
  init(width, height) {
    if (this.isInitialized) return;

    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(0, width, 0, height, -1000, 1000);
    this.camera.position.z = 100;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(width, height, false);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setClearColor(0x000000, 0);

    // Procedural Textures
    this.glowTexture = createGlowTexture();
    this.auraTexture = createAuraTexture();
    this.coreFlareTexture = createCoreFlareTexture();

    // 1. Build Two-Hand Rasengan System (Stage 5 intact)
    this.rootGroup = new THREE.Group();
    this.rootGroup.visible = false;
    this.scene.add(this.rootGroup);

    this.buildCore();
    this.buildEnergyShells();
    this.buildVortexRings();
    this.buildAuras();
    this.buildInwardVortexParticles();
    this.buildOrbitalBodyParticles();
    this.buildSparkParticles();
    this.buildStreamMotionLines();
    this.buildLightningTendrils();
    this.buildBurstRing();

    // 2. Build One-Hand Rasen Shuriken System (Stage 6)
    this.shurikenGroup = new THREE.Group();
    this.shurikenGroup.visible = false;
    this.scene.add(this.shurikenGroup);

    this.buildShurikenVisualHierarchy();

    this.isInitialized = true;
    console.log('Chakra AR Effects Engine initialized (Rasengan + Rasen Shuriken).');
  }

  // ===========================================================================
  // STAGE 5: TWO-HAND RASENGAN BUILDERS (Kept 100% intact)
  // ===========================================================================
  buildBurstRing() {
    const geom = new THREE.RingGeometry(0.85, 1.4, 48);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    this.burstRing = new THREE.Mesh(geom, mat);
    this.burstRing.visible = false;
    this.rootGroup.add(this.burstRing);
  }

  buildCore() {
    const geom = new THREE.SphereGeometry(1, 32, 32);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending
    });
    this.coreMesh = new THREE.Mesh(geom, mat);
    this.coreMesh.scale.set(0.38, 0.38, 0.38);
    this.rootGroup.add(this.coreMesh);

    const flareMat = new THREE.SpriteMaterial({
      map: this.coreFlareTexture,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending
    });
    this.coreFlare = new THREE.Sprite(flareMat);
    this.coreFlare.scale.set(1.15, 1.15, 1);
    this.rootGroup.add(this.coreFlare);
  }

  buildEnergyShells() {
    const geom1 = new THREE.IcosahedronGeometry(1, 3);
    const mat1 = new THREE.MeshBasicMaterial({
      color: 0xa5f3fc,
      wireframe: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending
    });
    this.innerShell = new THREE.Mesh(geom1, mat1);
    this.innerShell.scale.set(0.68, 0.68, 0.68);
    this.rootGroup.add(this.innerShell);

    const geom2 = new THREE.SphereGeometry(1, 24, 24);
    const mat2 = new THREE.MeshBasicMaterial({
      color: 0x00d2ff,
      wireframe: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending
    });
    this.midShell = new THREE.Mesh(geom2, mat2);
    this.midShell.scale.set(0.88, 0.88, 0.88);
    this.rootGroup.add(this.midShell);

    const geom3 = new THREE.SphereGeometry(1, 28, 28);
    const mat3 = new THREE.MeshBasicMaterial({
      color: 0x0284c7,
      wireframe: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending
    });
    this.outerShell = new THREE.Mesh(geom3, mat3);
    this.outerShell.scale.set(1.02, 1.02, 1.02);
    this.rootGroup.add(this.outerShell);
  }

  buildVortexRings() {
    const ringConfigs = [
      { radius: 1.05, tube: 0.026, color: 0x38bdf8, tilt: [0.8, 0.4, 0.2], speed: [16, 18, 14] },
      { radius: 0.94, tube: 0.022, color: 0x00f5ff, tilt: [-0.6, 0.9, 0.5], speed: [-18, 14, 16] },
      { radius: 1.14, tube: 0.02, color: 0x0ea5e9, tilt: [0.3, -0.7, 1.2], speed: [14, -16, 18] },
      { radius: 0.82, tube: 0.025, color: 0xe0f2fe, tilt: [1.1, -0.3, -0.8], speed: [-20, -18, 12] }
    ];

    ringConfigs.forEach((cfg) => {
      const geom = new THREE.TorusGeometry(cfg.radius, cfg.tube, 12, 48);
      const mat = new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending
      });
      const ring = new THREE.Mesh(geom, mat);
      ring.rotation.set(...cfg.tilt);
      ring.userData = { speedX: cfg.speed[0], speedY: cfg.speed[1], speedZ: cfg.speed[2] };
      this.rings.push(ring);
      this.rootGroup.add(ring);
    });
  }

  buildAuras() {
    const matInner = new THREE.SpriteMaterial({
      map: this.auraTexture,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending
    });
    this.innerAuraSprite = new THREE.Sprite(matInner);
    this.innerAuraSprite.scale.set(2.4, 2.4, 1);
    this.rootGroup.add(this.innerAuraSprite);

    const matOuter = new THREE.SpriteMaterial({
      map: this.auraTexture,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending
    });
    this.outerAuraSprite = new THREE.Sprite(matOuter);
    this.outerAuraSprite.scale.set(3.4, 3.4, 1);
    this.rootGroup.add(this.outerAuraSprite);
  }

  buildInwardVortexParticles() {
    const count = this.vortexCount;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const cWhite = new THREE.Color(0xffffff);
    const cCyan = new THREE.Color(0x38bdf8);
    const cDeep = new THREE.Color(0x0284c7);

    this.vortexData = [];

    for (let i = 0; i < count; i++) {
      const currentRadius = 0.2 + Math.random() * 0.95;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.5) * Math.PI * 0.85;
      const inwardSpeed = 0.35 + Math.random() * 0.7;
      const baseRotSpeed = 16.0 + Math.random() * 18.0;

      this.vortexData.push({
        radius: currentRadius,
        theta,
        phi,
        inwardSpeed,
        baseRotSpeed,
        minRadius: 0.14,
        maxRadius: 1.15,
        wobblePhase: Math.random() * Math.PI * 2
      });

      positions[i * 3] = currentRadius * Math.cos(phi) * Math.cos(theta);
      positions[i * 3 + 1] = currentRadius * Math.sin(phi);
      positions[i * 3 + 2] = currentRadius * Math.cos(phi) * Math.sin(theta);

      const col = currentRadius < 0.45 ? cWhite : Math.random() > 0.5 ? cCyan : cDeep;
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 16,
      map: this.glowTexture,
      transparent: true,
      opacity: 0,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.vortexParticles = new THREE.Points(geom, mat);
    this.rootGroup.add(this.vortexParticles);
  }

  buildOrbitalBodyParticles() {
    const count = this.orbitCount;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const cWhite = new THREE.Color(0xffffff);
    const cCyan = new THREE.Color(0x00f0ff);
    const cBlue = new THREE.Color(0x0284c7);

    this.orbitData = [];

    for (let i = 0; i < count; i++) {
      const radius = 0.45 + Math.random() * 0.65;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.5) * Math.PI;
      const speed = 14.0 + Math.random() * 22.0;

      const tiltX = (Math.random() - 0.5) * 0.8;
      const tiltZ = (Math.random() - 0.5) * 0.8;

      this.orbitData.push({
        radius,
        theta,
        phi,
        speed,
        tiltX,
        tiltZ,
        jitterFreq: 5 + Math.random() * 10,
        jitterAmp: 0.04 + Math.random() * 0.08
      });

      positions[i * 3] = radius * Math.cos(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi);
      positions[i * 3 + 2] = radius * Math.cos(phi) * Math.sin(theta);

      const col = Math.random() > 0.6 ? cWhite : Math.random() > 0.3 ? cCyan : cBlue;
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 15,
      map: this.glowTexture,
      transparent: true,
      opacity: 0,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.orbitParticles = new THREE.Points(geom, mat);
    this.rootGroup.add(this.orbitParticles);
  }

  buildSparkParticles() {
    const count = this.sparkCount;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const cSparkCyan = new THREE.Color(0x38bdf8);
    const cSparkWhite = new THREE.Color(0xffffff);

    this.sparkData = [];

    for (let i = 0; i < count; i++) {
      const radius = 1.0 + Math.random() * 0.55;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.5) * Math.PI;
      const speed = 10.0 + Math.random() * 16.0;

      this.sparkData.push({
        radius,
        baseRadius: radius,
        theta,
        phi,
        speed,
        life: Math.random(),
        lifeSpeed: 1.2 + Math.random() * 2.5
      });

      positions[i * 3] = radius * Math.cos(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi);
      positions[i * 3 + 2] = radius * Math.cos(phi) * Math.sin(theta);

      const col = Math.random() > 0.5 ? cSparkWhite : cSparkCyan;
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 11,
      map: this.glowTexture,
      transparent: true,
      opacity: 0,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.sparkParticles = new THREE.Points(geom, mat);
    this.rootGroup.add(this.sparkParticles);
  }

  buildStreamMotionLines() {
    const count = this.streamCount;
    const positions = new Float32Array(count * 6);
    const colors = new Float32Array(count * 6);

    const colHead = new THREE.Color(0xffffff);
    const colTail = new THREE.Color(0x0284c7);

    this.streamData = [];

    for (let i = 0; i < count; i++) {
      const radius = 0.55 + Math.random() * 0.5;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.5) * Math.PI * 0.9;
      const speed = 20.0 + Math.random() * 24.0;
      const trailLength = 0.18 + Math.random() * 0.24;

      this.streamData.push({ radius, theta, phi, speed, trailLength });

      positions[i * 6] = radius * Math.cos(phi) * Math.cos(theta - trailLength);
      positions[i * 6 + 1] = radius * Math.sin(phi);
      positions[i * 6 + 2] = radius * Math.cos(phi) * Math.sin(theta - trailLength);

      positions[i * 6 + 3] = radius * Math.cos(phi) * Math.cos(theta);
      positions[i * 6 + 4] = radius * Math.sin(phi);
      positions[i * 6 + 5] = radius * Math.cos(phi) * Math.sin(theta);

      colors[i * 6] = colTail.r;
      colors[i * 6 + 1] = colTail.g;
      colors[i * 6 + 2] = colTail.b;

      colors[i * 6 + 3] = colHead.r;
      colors[i * 6 + 4] = colHead.g;
      colors[i * 6 + 5] = colHead.b;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      linewidth: 2
    });

    this.streamLines = new THREE.LineSegments(geom, mat);
    this.rootGroup.add(this.streamLines);
  }

  buildLightningTendrils() {
    const totalSegments = this.arcCount * (this.ptsPerArc - 1);
    const positions = new Float32Array(totalSegments * 6);
    const colors = new Float32Array(totalSegments * 6);

    const cWhite = new THREE.Color(0xffffff);
    const cCyan = new THREE.Color(0x38bdf8);

    this.lightningData = [];

    for (let a = 0; a < this.arcCount; a++) {
      this.lightningData.push({
        seedAngle: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() > 0.5 ? 1 : -1) * (18 + Math.random() * 20),
        tilt: new THREE.Euler(Math.random() * Math.PI, Math.random() * Math.PI, 0),
        arcSpan: 0.8 + Math.random() * 0.9,
        radius: 1.02 + Math.random() * 0.12,
        nextRefresh: Math.random() * 0.08
      });
    }

    for (let i = 0; i < totalSegments * 2; i++) {
      const col = i % 2 === 0 ? cCyan : cWhite;
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      linewidth: 2.5
    });

    this.lightningLines = new THREE.LineSegments(geom, mat);
    this.rootGroup.add(this.lightningLines);
  }

  updateLightningArcs(delta, now) {
    const posAttr = this.lightningLines.geometry.attributes.position;
    const positions = posAttr.array;
    let segIdx = 0;

    for (let a = 0; a < this.arcCount; a++) {
      const arc = this.lightningData[a];
      arc.seedAngle += delta * arc.rotSpeed;
      arc.nextRefresh -= delta;

      const pts = [];
      const span = arc.arcSpan;
      const r = arc.radius;

      for (let p = 0; p < this.ptsPerArc; p++) {
        const t = p / (this.ptsPerArc - 1);
        const ang = arc.seedAngle + t * span;
        const jitter = (Math.sin(now * 35 + a * 10 + p * 4) * 0.07) +
                       ((Math.random() - 0.5) * 0.04);
        const currentR = r + jitter;
        const phi = Math.sin(t * Math.PI) * 0.45 + ((Math.random() - 0.5) * 0.08);

        const v = new THREE.Vector3(
          currentR * Math.cos(phi) * Math.cos(ang),
          currentR * Math.sin(phi),
          currentR * Math.cos(phi) * Math.sin(ang)
        );
        v.applyEuler(arc.tilt);
        pts.push(v);
      }

      for (let p = 0; p < this.ptsPerArc - 1; p++) {
        const p1 = pts[p];
        const p2 = pts[p + 1];

        positions[segIdx * 6] = p1.x;
        positions[segIdx * 6 + 1] = p1.y;
        positions[segIdx * 6 + 2] = p1.z;

        positions[segIdx * 6 + 3] = p2.x;
        positions[segIdx * 6 + 4] = p2.y;
        positions[segIdx * 6 + 5] = p2.z;

        segIdx++;
      }
    }

    posAttr.needsUpdate = true;
  }

  // ===========================================================================
  // STAGE 6: ONE-HAND RASEN SHURIKEN BUILDERS
  // ===========================================================================
  buildShurikenVisualHierarchy() {
    // 1. Central Core Sphere & Core Bloom Flare
    const coreGeom = new THREE.SphereGeometry(0.55, 32, 32);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending
    });
    this.shurikenCoreMesh = new THREE.Mesh(coreGeom, coreMat);
    this.shurikenGroup.add(this.shurikenCoreMesh);

    const flareMat = new THREE.SpriteMaterial({
      map: this.coreFlareTexture,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending
    });
    this.shurikenCoreFlare = new THREE.Sprite(flareMat);
    this.shurikenCoreFlare.scale.set(1.6, 1.6, 1);
    this.shurikenGroup.add(this.shurikenCoreFlare);

    // Inner High-Speed Swirling Chakra Shell
    const shellGeom = new THREE.IcosahedronGeometry(0.72, 2);
    const shellMat = new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      wireframe: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending
    });
    this.shurikenCoreShell = new THREE.Mesh(shellGeom, shellMat);
    this.shurikenGroup.add(this.shurikenCoreShell);

    // 2. Primary 4-Point Energy Shuriken Blades (3D Aerodynamic Curved Surface)
    const bladeGeom = createShurikenBladeGeometry();
    const bladeMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    this.shurikenBladeMesh = new THREE.Mesh(bladeGeom, bladeMat);
    this.shurikenGroup.add(this.shurikenBladeMesh);

    // Dynamic Lattice Overlay (swirling wind nature matrix)
    const latticeMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending
    });
    this.shurikenBladeLattice = new THREE.Mesh(bladeGeom.clone(), latticeMat);
    this.shurikenBladeLattice.scale.set(1.02, 1.02, 1.02);
    this.shurikenGroup.add(this.shurikenBladeLattice);

    // 3. Secondary Counter-Rotating Inner Turbine (Multi-Layer Rotation)
    const secGeom = createShurikenBladeGeometry();
    const secMat = new THREE.MeshBasicMaterial({
      color: 0x00f5ff,
      wireframe: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending
    });
    this.shurikenSecondaryTurbine = new THREE.Mesh(secGeom, secMat);
    this.shurikenSecondaryTurbine.scale.set(0.62, 0.62, 0.62);
    this.shurikenGroup.add(this.shurikenSecondaryTurbine);

    // High-Speed Circular Turbine Vortex Rings around blade root
    const ringRadii = [0.85, 1.15, 1.45];
    this.shurikenTurbineRings = ringRadii.map((r, idx) => {
      const g = new THREE.TorusGeometry(r, 0.024, 10, 48);
      const m = new THREE.MeshBasicMaterial({
        color: idx === 1 ? 0xffffff : 0x38bdf8,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending
      });
      const tRing = new THREE.Mesh(g, m);
      tRing.rotation.x = Math.PI * 0.08 * (idx % 2 ? 1 : -1);
      this.shurikenGroup.add(tRing);
      return tRing;
    });

    // 4. Energy Trails Along Blades (Blue-White Contours & Tip Vortex Arcs)
    this.buildShurikenBladeTrails();

    // 5. Flowing Wind Blade Particle System (750 Particles Streaming along the 4 Blades)
    this.buildShurikenParticles();

    // 6. Strong Expansive Wind Aura Coronas
    const matInnerAura = new THREE.SpriteMaterial({
      map: this.auraTexture,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending
    });
    this.shurikenInnerAura = new THREE.Sprite(matInnerAura);
    this.shurikenInnerAura.scale.set(3.4, 3.4, 1);
    this.shurikenGroup.add(this.shurikenInnerAura);

    const matOuterAura = new THREE.SpriteMaterial({
      map: this.auraTexture,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending
    });
    this.shurikenOuterAura = new THREE.Sprite(matOuterAura);
    this.shurikenOuterAura.scale.set(5.2, 5.2, 1);
    this.shurikenGroup.add(this.shurikenOuterAura);

    // 7. 100% Critical Mass Shockwave Burst Ring
    const burstGeom = new THREE.RingGeometry(1.0, 1.6, 56);
    const burstMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    this.shurikenBurstRing = new THREE.Mesh(burstGeom, burstMat);
    this.shurikenBurstRing.visible = false;
    this.shurikenGroup.add(this.shurikenBurstRing);
  }

  /**
   * Constructs high-velocity curved blade trails that sweep along the 4 blades
   */
  buildShurikenBladeTrails() {
    const totalLines = this.shurikenTrailCount;
    const positions = new Float32Array(totalLines * 6);
    const colors = new Float32Array(totalLines * 6);

    const cWhite = new THREE.Color(0xffffff);
    const cCyan = new THREE.Color(0x00f0ff);

    for (let i = 0; i < totalLines; i++) {
      const bladeIdx = i % 4;
      const baseAng = bladeIdx * (Math.PI / 2);
      const frac = (i / totalLines);
      const r = 0.8 + 2.0 * frac;
      const ang = baseAng + 1.12 * Math.pow(frac, 1.25);

      // Tail
      positions[i * 6] = (r - 0.15) * Math.cos(ang - 0.12);
      positions[i * 6 + 1] = (r - 0.15) * Math.sin(ang - 0.12);
      positions[i * 6 + 2] = 0;

      // Head
      positions[i * 6 + 3] = r * Math.cos(ang);
      positions[i * 6 + 4] = r * Math.sin(ang);
      positions[i * 6 + 5] = 0;

      colors[i * 6] = cCyan.r;
      colors[i * 6 + 1] = cCyan.g;
      colors[i * 6 + 2] = cCyan.b;

      colors[i * 6 + 3] = cWhite.r;
      colors[i * 6 + 4] = cWhite.g;
      colors[i * 6 + 5] = cWhite.b;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      linewidth: 2.2
    });

    this.shurikenBladeTrails = new THREE.LineSegments(geom, mat);
    this.shurikenGroup.add(this.shurikenBladeTrails);
  }

  /**
   * Particle stream rushing dynamically along the 4 curved blade contours
   */
  buildShurikenParticles() {
    const count = this.shurikenParticleCount;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const cWhite = new THREE.Color(0xffffff);
    const cCyan = new THREE.Color(0x38bdf8);
    const cDeep = new THREE.Color(0x0284c7);

    this.shurikenParticleData = [];

    for (let i = 0; i < count; i++) {
      const blade = i % 4; // Which of the 4 blades
      const u = Math.random(); // Position along blade length (0 core to 1 tip)
      const v = (Math.random() - 0.5) * 0.7; // Transverse offset across chord
      const uSpeed = 0.85 + Math.random() * 1.5;

      this.shurikenParticleData.push({
        blade,
        u,
        v,
        uSpeed,
        wobblePhase: Math.random() * Math.PI * 2
      });

      const baseTheta = blade * (Math.PI / 2);
      const r = 0.55 + 2.3 * u;
      const theta = baseTheta + 1.12 * Math.pow(u, 1.25);
      const chord = Math.sin(u * Math.PI) * 0.5;

      positions[i * 3] = r * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(theta);
      positions[i * 3 + 2] = (Math.random() - 0.5) * 0.15;

      const col = u < 0.25 ? cWhite : Math.random() > 0.45 ? cCyan : cDeep;
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 16,
      map: this.glowTexture,
      transparent: true,
      opacity: 0,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.shurikenParticles = new THREE.Points(geom, mat);
    this.shurikenGroup.add(this.shurikenParticles);
  }

  /**
   * Resizes viewport dimensions
   */
  resize(width, height) {
    if (!this.isInitialized) return;

    this.camera.right = width;
    this.camera.bottom = height;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(width, height, false);
  }

  /**
   * Main per-frame physics & visual update
   * Supports both Two-Hand Rasengan and One-Hand Rasen Shuriken modes
   *
   * @param {number} delta Seconds elapsed
   * @param {object} trackingState Hand tracking metrics & mode flag
   */
  update(delta, trackingState) {
    if (!this.isInitialized) return;

    const now = performance.now() * 0.001;

    // Determine target mode from tracking state
    let targetMode = 'none';
    let twoHandHeld = false;
    let oneHandHeld = false;

    if (trackingState.activeMode) {
      targetMode = trackingState.activeMode;
      twoHandHeld = targetMode === 'rasengan';
      oneHandHeld = targetMode === 'rasenshuriken';
    } else {
      // Legacy fallback
      twoHandHeld = Boolean(trackingState.isPoseHeld && trackingState.hasValidCenter);
      targetMode = twoHandHeld ? 'rasengan' : 'none';
    }

    this.activeMode = targetMode;

    // -------------------------------------------------------------------------
    // 1. UPDATE TWO-HAND RASENGAN (Stage 5)
    // -------------------------------------------------------------------------
    this.updateRasenganMode(delta, now, trackingState, twoHandHeld);

    // -------------------------------------------------------------------------
    // 2. UPDATE ONE-HAND RASEN SHURIKEN (Stage 6)
    // -------------------------------------------------------------------------
    this.updateShurikenMode(delta, now, trackingState, oneHandHeld);

    // Synchronize global convenience properties
    if (this.rasenganOpacity > this.shurikenOpacity) {
      this.opacity = this.rasenganOpacity;
      this.charge = this.rasenganCharge;
      this.isFullyCharged = this.rasenganFullyCharged;
    } else {
      this.opacity = this.shurikenOpacity;
      this.charge = this.shurikenCharge;
      this.isFullyCharged = this.shurikenFullyCharged;
    }

    // Render WebGL scene
    if (this.rasenganOpacity > 0.005 || this.shurikenOpacity > 0.005) {
      this.renderer.render(this.scene, this.camera);
    } else {
      this.renderer.clear();
    }
  }

  /**
   * Updates Two-Hand Rasengan physical state, particles, charge, and rendering
   */
  updateRasenganMode(delta, now, trackingState, isHeld) {
    if (isHeld && !this.rasenganWasHeld) {
      this.rasenganCharge = 0;
      this.rasenganHasBurstTriggered = false;
      this.rasenganBurstTimer = 0;
    }
    this.rasenganWasHeld = isHeld;

    if (isHeld) {
      this.rasenganTargetOpacity = 1.0;
      this.rasenganCharge = Math.min(1.0, this.rasenganCharge + delta / this.rasenganChargeDuration);

      if (this.rasenganCharge >= 1.0) {
        this.rasenganFullyCharged = true;
        if (!this.rasenganHasBurstTriggered) {
          this.rasenganHasBurstTriggered = true;
          this.rasenganBurstTimer = this.rasenganBurstDuration;
        }
      } else {
        this.rasenganFullyCharged = false;
      }
    } else {
      this.rasenganTargetOpacity = 0.0;
      this.rasenganFullyCharged = false;
      this.rasenganCharge = Math.max(0.0, this.rasenganCharge - delta * 1.4);
      this.rasenganHasBurstTriggered = false;
    }

    const fadeSpeed = this.rasenganTargetOpacity > this.rasenganOpacity ? 0.18 : 0.085;
    this.rasenganOpacity += (this.rasenganTargetOpacity - this.rasenganOpacity) * fadeSpeed;

    if (this.rasenganOpacity < 0.005) {
      this.rasenganOpacity = 0;
      this.rasenganCharge = 0;
      this.rasenganFullyCharged = false;
      this.rasenganBurstTimer = 0;
      this.rootGroup.visible = false;
      if (this.burstRing) this.burstRing.visible = false;
      return;
    }

    this.rootGroup.visible = true;

    // Burst factor
    let burstFactor = 0;
    if (this.rasenganBurstTimer > 0) {
      this.rasenganBurstTimer = Math.max(0, this.rasenganBurstTimer - delta);
      burstFactor = this.rasenganBurstTimer / this.rasenganBurstDuration;
    }

    if (this.burstRing) {
      if (burstFactor > 0.01) {
        this.burstRing.visible = true;
        const burstScale = 1.0 + (1.0 - burstFactor) * 2.2;
        this.burstRing.scale.set(burstScale, burstScale, burstScale);
        this.burstRing.material.opacity = this.rasenganOpacity * burstFactor * 0.92;
      } else {
        this.burstRing.visible = false;
      }
    }

    // Follow center between two hands smoothly
    const posSource = trackingState.rasenganCenter || trackingState.smoothedCenter;
    const radSource = trackingState.rasenganRadius || trackingState.smoothedRadius;

    if (posSource) {
      const lerpFactor = 0.28;
      this.rasenganPos.x += (posSource.x - this.rasenganPos.x) * lerpFactor;
      this.rasenganPos.y += (posSource.y - this.rasenganPos.y) * lerpFactor;
      const targetR = Math.max(Math.min(radSource || 50, 140), 38);
      this.rasenganRadius += (targetR - this.rasenganRadius) * lerpFactor;
    }

    const chargeSize = 0.72 + 0.48 * this.rasenganCharge + burstFactor * 0.22;
    const calmHarmonic = Math.sin(now * 8.0) * 0.015;
    const turbHarmonic = (
      Math.sin(now * (14.0 + 16.0 * this.rasenganCharge)) * (0.02 + 0.05 * this.rasenganCharge) +
      Math.cos(now * (22.0 + 18.0 * this.rasenganCharge)) * (0.015 + 0.035 * this.rasenganCharge)
    );
    const instability = this.rasenganCharge >= 0.88 ? (Math.random() - 0.5) * (0.03 * this.rasenganCharge) : 0;
    const energyFluct = 1.0 + (calmHarmonic * (1.0 - this.rasenganCharge) + turbHarmonic * this.rasenganCharge) + instability;

    const effRadius = this.rasenganRadius * chargeSize * energyFluct;

    this.rootGroup.position.set(this.rasenganPos.x, this.rasenganPos.y, 0);
    this.rootGroup.scale.set(effRadius, effRadius, effRadius);

    // Core pulsing
    const corePulseSpeed = 20 + 26 * this.rasenganCharge;
    const corePulse = (0.26 + 0.16 * this.rasenganCharge + burstFactor * 0.16) + Math.sin(now * corePulseSpeed) * 0.03;
    this.coreMesh.scale.set(corePulse, corePulse, corePulse);

    const flarePulse = (0.75 + 0.55 * this.rasenganCharge + burstFactor * 0.65) + Math.sin(now * 16) * 0.08;
    this.coreFlare.scale.set(flarePulse, flarePulse, 1);

    const innerAuraScale = (1.6 + 1.1 * this.rasenganCharge + burstFactor * 0.45) + Math.sin(now * 10) * 0.15;
    this.innerAuraSprite.scale.set(innerAuraScale, innerAuraScale, 1);

    const outerAuraScale = (2.1 + 1.6 * this.rasenganCharge + burstFactor * 0.85) + Math.sin(now * 7) * 0.25;
    this.outerAuraSprite.scale.set(outerAuraScale, outerAuraScale, 1);

    // Swirling shells & rings
    const rotMult = 0.42 + 0.88 * this.rasenganCharge + (this.rasenganFullyCharged ? 0.20 : 0);
    this.innerShell.rotation.x += delta * 12.0 * rotMult;
    this.innerShell.rotation.y += delta * 15.5 * rotMult;
    this.midShell.rotation.y -= delta * 13.5 * rotMult;
    this.midShell.rotation.z += delta * 14.0 * rotMult;
    this.outerShell.rotation.x -= delta * 9.0 * rotMult;
    this.outerShell.rotation.z += delta * 11.5 * rotMult;

    this.rings.forEach((ring) => {
      ring.rotation.x += delta * ring.userData.speedX * 0.25 * rotMult;
      ring.rotation.y += delta * ring.userData.speedY * 0.25 * rotMult;
      ring.rotation.z += delta * ring.userData.speedZ * 0.25 * rotMult;
    });

    // Inward vortex particles
    const vPosAttr = this.vortexParticles.geometry.attributes.position;
    const vPos = vPosAttr.array;
    for (let i = 0; i < this.vortexCount; i++) {
      const p = this.vortexData[i];
      p.radius -= delta * p.inwardSpeed * rotMult;
      if (p.radius < p.minRadius) {
        p.radius = p.maxRadius;
        p.theta = Math.random() * Math.PI * 2;
        p.phi = (Math.random() - 0.5) * Math.PI * 0.85;
      }
      const angSpeed = p.baseRotSpeed * Math.sqrt(p.maxRadius / p.radius);
      p.theta += delta * angSpeed * rotMult;
      const r = p.radius + Math.sin(now * 12 + p.wobblePhase) * 0.02;
      vPos[i * 3] = r * Math.cos(p.phi) * Math.cos(p.theta);
      vPos[i * 3 + 1] = r * Math.sin(p.phi);
      vPos[i * 3 + 2] = r * Math.cos(p.phi) * Math.sin(p.theta);
    }
    vPosAttr.needsUpdate = true;
    const activeVortex = Math.floor(THREE.MathUtils.lerp(120, this.vortexCount, this.rasenganCharge));
    this.vortexParticles.geometry.setDrawRange(0, activeVortex);

    // Orbital body particles
    const oPosAttr = this.orbitParticles.geometry.attributes.position;
    const oPos = oPosAttr.array;
    for (let i = 0; i < this.orbitCount; i++) {
      const p = this.orbitData[i];
      p.theta += delta * p.speed * rotMult;
      const curR = p.radius + Math.sin(now * p.jitterFreq + i) * p.jitterAmp;
      oPos[i * 3] = curR * Math.cos(p.phi) * Math.cos(p.theta);
      oPos[i * 3 + 1] = curR * Math.sin(p.phi) + Math.sin(p.theta) * p.tiltX;
      oPos[i * 3 + 2] = curR * Math.cos(p.phi) * Math.sin(p.theta) + Math.cos(p.theta) * p.tiltZ;
    }
    oPosAttr.needsUpdate = true;
    const activeOrbit = Math.floor(THREE.MathUtils.lerp(150, this.orbitCount, this.rasenganCharge));
    this.orbitParticles.geometry.setDrawRange(0, activeOrbit);

    // Spark particles
    const sPosAttr = this.sparkParticles.geometry.attributes.position;
    const sPos = sPosAttr.array;
    for (let i = 0; i < this.sparkCount; i++) {
      const p = this.sparkData[i];
      p.theta += delta * p.speed * rotMult;
      p.life += delta * p.lifeSpeed * (0.6 + 0.6 * this.rasenganCharge);
      if (p.life > 1.0) {
        p.life = 0;
        p.theta = Math.random() * Math.PI * 2;
        p.phi = (Math.random() - 0.5) * Math.PI;
      }
      const pR = p.baseRadius + Math.sin(p.life * Math.PI) * 0.22;
      sPos[i * 3] = pR * Math.cos(p.phi) * Math.cos(p.theta);
      sPos[i * 3 + 1] = pR * Math.sin(p.phi);
      sPos[i * 3 + 2] = pR * Math.cos(p.phi) * Math.sin(p.theta);
    }
    sPosAttr.needsUpdate = true;
    const activeSparks = Math.floor(THREE.MathUtils.lerp(35, this.sparkCount, this.rasenganCharge));
    this.sparkParticles.geometry.setDrawRange(0, activeSparks);

    // Streams & lightning
    const strPosAttr = this.streamLines.geometry.attributes.position;
    const strPos = strPosAttr.array;
    for (let i = 0; i < this.streamCount; i++) {
      const s = this.streamData[i];
      s.theta += delta * s.speed * rotMult;
      const r = s.radius;
      strPos[i * 6] = r * Math.cos(s.phi) * Math.cos(s.theta - s.trailLength);
      strPos[i * 6 + 1] = r * Math.sin(s.phi);
      strPos[i * 6 + 2] = r * Math.cos(s.phi) * Math.sin(s.theta - s.trailLength);
      strPos[i * 6 + 3] = r * Math.cos(s.phi) * Math.cos(s.theta);
      strPos[i * 6 + 4] = r * Math.sin(s.phi);
      strPos[i * 6 + 5] = r * Math.cos(s.phi) * Math.sin(s.theta);
    }
    strPosAttr.needsUpdate = true;
    const activeStreams = Math.floor(THREE.MathUtils.lerp(12, this.streamCount, this.rasenganCharge));
    this.streamLines.geometry.setDrawRange(0, activeStreams * 2);

    this.updateLightningArcs(delta * rotMult, now);
    const activeArcs = Math.max(1, Math.floor(THREE.MathUtils.lerp(1, this.arcCount, this.rasenganCharge)));
    this.lightningLines.geometry.setDrawRange(0, activeArcs * (this.ptsPerArc - 1) * 2);

    // Opacities & sizes
    const m = this.rasenganOpacity;
    const c = this.rasenganCharge;
    this.coreMesh.material.opacity = m * (0.45 + 0.53 * c);
    this.coreFlare.material.opacity = m * (0.35 + 0.60 * c + burstFactor * 0.25);
    this.innerAuraSprite.material.opacity = m * (0.35 + 0.55 * c);
    this.outerAuraSprite.material.opacity = m * (0.15 + 0.55 * c + burstFactor * 0.30);
    this.innerShell.material.opacity = m * (0.35 + 0.45 * c);
    this.midShell.material.opacity = m * (0.25 + 0.45 * c);
    this.outerShell.material.opacity = m * (0.18 + 0.37 * c);
    this.rings.forEach((r) => { r.material.opacity = m * (0.35 + 0.50 * c); });
    this.vortexParticles.material.opacity = m * (0.45 + 0.52 * c);
    this.orbitParticles.material.opacity = m * (0.40 + 0.48 * c);
    this.sparkParticles.material.opacity = m * (0.25 + 0.55 * c);
    this.streamLines.material.opacity = m * (0.25 + 0.65 * c);
    this.lightningLines.material.opacity = m * (0.25 + 0.70 * c + burstFactor * 0.25);
  }

  /**
   * Updates One-Hand Rasen Shuriken physical state, blades, particles, charge, and rendering
   */
  updateShurikenMode(delta, now, trackingState, isHeld) {
    if (isHeld && !this.shurikenWasHeld) {
      this.shurikenCharge = 0;
      this.shurikenHasBurstTriggered = false;
      this.shurikenBurstTimer = 0;
    }
    this.shurikenWasHeld = isHeld;

    if (isHeld) {
      this.shurikenTargetOpacity = 1.0;
      this.shurikenCharge = Math.min(1.0, this.shurikenCharge + delta / this.shurikenChargeDuration);

      if (this.shurikenCharge >= 1.0) {
        this.shurikenFullyCharged = true;
        if (!this.shurikenHasBurstTriggered) {
          this.shurikenHasBurstTriggered = true;
          this.shurikenBurstTimer = this.shurikenBurstDuration;
        }
      } else {
        this.shurikenFullyCharged = false;
      }
    } else {
      this.shurikenTargetOpacity = 0.0;
      this.shurikenFullyCharged = false;
      this.shurikenCharge = Math.max(0.0, this.shurikenCharge - delta * 1.4);
      this.shurikenHasBurstTriggered = false;
    }

    const fadeSpeed = this.shurikenTargetOpacity > this.shurikenOpacity ? 0.18 : 0.085;
    this.shurikenOpacity += (this.shurikenTargetOpacity - this.shurikenOpacity) * fadeSpeed;

    if (this.shurikenOpacity < 0.005) {
      this.shurikenOpacity = 0;
      this.shurikenCharge = 0;
      this.shurikenFullyCharged = false;
      this.shurikenBurstTimer = 0;
      this.shurikenGroup.visible = false;
      if (this.shurikenBurstRing) this.shurikenBurstRing.visible = false;
      return;
    }

    this.shurikenGroup.visible = true;

    // Burst shockwave factor
    let burstFactor = 0;
    if (this.shurikenBurstTimer > 0) {
      this.shurikenBurstTimer = Math.max(0, this.shurikenBurstTimer - delta);
      burstFactor = this.shurikenBurstTimer / this.shurikenBurstDuration;
    }

    if (this.shurikenBurstRing) {
      if (burstFactor > 0.01) {
        this.shurikenBurstRing.visible = true;
        const bScale = 1.0 + (1.0 - burstFactor) * 2.8;
        this.shurikenBurstRing.scale.set(bScale, bScale, bScale);
        this.shurikenBurstRing.material.opacity = this.shurikenOpacity * burstFactor * 0.95;
      } else {
        this.shurikenBurstRing.visible = false;
      }
    }

    // Spatial Tracking: Smoothly follow detected hand palm center
    const sPosSource = trackingState.shurikenCenter || trackingState.center;
    const sRadSource = trackingState.shurikenRadius || trackingState.radius;

    if (sPosSource) {
      const lerpFactor = 0.28;
      this.shurikenPos.x += (sPosSource.x - this.shurikenPos.x) * lerpFactor;
      this.shurikenPos.y += (sPosSource.y - this.shurikenPos.y) * lerpFactor;
      const targetR = Math.max(Math.min(sRadSource || 60, 160), 45);
      this.shurikenRadius += (targetR - this.shurikenRadius) * lerpFactor;
    }

    // Charge size progression (Low: 0.65x -> High / 100%: 1.45x)
    const chargeSize = 0.65 + 0.65 * this.shurikenCharge + burstFactor * 0.28;

    // 100% Unstable Energetic State: Fluttering micro-vibrations and aerodynamic flutter
    const flutterAmp = this.shurikenFullyCharged ? 0.045 : (0.015 * this.shurikenCharge);
    const flutterX = Math.sin(now * 52) * flutterAmp + ((Math.random() - 0.5) * flutterAmp * 0.8);
    const flutterY = Math.cos(now * 48) * flutterAmp + ((Math.random() - 0.5) * flutterAmp * 0.8);

    const effRadius = this.shurikenRadius * chargeSize;

    this.shurikenGroup.position.set(
      this.shurikenPos.x + flutterX * effRadius,
      this.shurikenPos.y + flutterY * effRadius,
      0
    );
    this.shurikenGroup.scale.set(effRadius, effRadius, effRadius);

    // Multi-Layer Rotation at Different Speeds:
    // Primary Blades: Rapid continuous spin accelerating with charge (12 -> 48 rad/s)
    const bladeSpeed = (12 + 36 * this.shurikenCharge + (this.shurikenFullyCharged ? 12 : 0));
    this.shurikenBladeMesh.rotation.z += delta * bladeSpeed;
    this.shurikenBladeLattice.rotation.z += delta * (bladeSpeed * 1.05);

    // Secondary Turbine: Counter-rotates at different rate (-1.3x)
    this.shurikenSecondaryTurbine.rotation.z -= delta * (bladeSpeed * 1.3);

    // Turbine Rings: Precess and spin
    this.shurikenTurbineRings.forEach((r, idx) => {
      r.rotation.z += delta * bladeSpeed * (idx % 2 ? 0.8 : -0.9);
      r.rotation.x += delta * (4 + idx * 3);
    });

    // Core sphere pulsing
    const corePulseRate = 18 + 24 * this.shurikenCharge;
    const baseCore = 0.55 + 0.35 * this.shurikenCharge + burstFactor * 0.25;
    const corePulse = baseCore + Math.sin(now * corePulseRate) * (0.03 + 0.04 * this.shurikenCharge);
    this.shurikenCoreMesh.scale.set(corePulse, corePulse, corePulse);

    const flareScale = (1.4 + 1.2 * this.shurikenCharge + burstFactor * 0.8) + Math.sin(now * 15) * 0.12;
    this.shurikenCoreFlare.scale.set(flareScale, flareScale, 1);

    this.shurikenCoreShell.rotation.x += delta * 18.0;
    this.shurikenCoreShell.rotation.y -= delta * 22.0;

    // Outer Aura & Wind Cyclone
    const innerAuraScale = (3.2 + 1.8 * this.shurikenCharge + burstFactor * 0.6) + Math.sin(now * 12) * 0.2;
    this.shurikenInnerAura.scale.set(innerAuraScale, innerAuraScale, 1);

    const outerAuraScale = (4.8 + 2.4 * this.shurikenCharge + burstFactor * 1.0) + Math.sin(now * 8) * 0.35;
    this.shurikenOuterAura.scale.set(outerAuraScale, outerAuraScale, 1);

    // Flowing Blade Particles
    const pPosAttr = this.shurikenParticles.geometry.attributes.position;
    const pPos = pPosAttr.array;
    const rotZ = this.shurikenBladeMesh.rotation.z;

    for (let i = 0; i < this.shurikenParticleCount; i++) {
      const p = this.shurikenParticleData[i];
      p.u += delta * p.uSpeed * (1.0 + 1.8 * this.shurikenCharge);
      if (p.u > 1.0) {
        p.u = 0.05;
        p.v = (Math.random() - 0.5) * 0.7;
      }

      const baseTheta = p.blade * (Math.PI / 2) + rotZ;
      const r = 0.55 + 2.3 * p.u;
      const theta = baseTheta + 1.12 * Math.pow(p.u, 1.25);
      const chord = Math.sin(p.u * Math.PI) * 0.5;
      const perpTheta = theta + Math.PI / 2;

      const px = r * Math.cos(theta) + chord * p.v * Math.cos(perpTheta);
      const py = r * Math.sin(theta) + chord * p.v * Math.sin(perpTheta);
      const pz = Math.sin(now * 20 + p.wobblePhase) * 0.08 * (1 - p.u);

      pPos[i * 3] = px;
      pPos[i * 3 + 1] = py;
      pPos[i * 3 + 2] = pz;
    }
    pPosAttr.needsUpdate = true;
    const activeShurikenParticles = Math.floor(THREE.MathUtils.lerp(180, this.shurikenParticleCount, this.shurikenCharge));
    this.shurikenParticles.geometry.setDrawRange(0, activeShurikenParticles);

    // Blade trails
    this.shurikenBladeTrails.rotation.z = rotZ;

    // Apply opacities
    const sm = this.shurikenOpacity;
    const sc = this.shurikenCharge;

    this.shurikenCoreMesh.material.opacity = sm * (0.65 + 0.35 * sc);
    this.shurikenCoreFlare.material.opacity = sm * (0.45 + 0.55 * sc + burstFactor * 0.35);
    this.shurikenCoreShell.material.opacity = sm * (0.35 + 0.45 * sc);

    this.shurikenBladeMesh.material.opacity = sm * (0.45 + 0.55 * sc);
    this.shurikenBladeLattice.material.opacity = sm * (0.35 + 0.50 * sc);
    this.shurikenSecondaryTurbine.material.opacity = sm * (0.30 + 0.50 * sc);

    this.shurikenTurbineRings.forEach((r) => {
      r.material.opacity = sm * (0.35 + 0.50 * sc);
    });

    this.shurikenBladeTrails.material.opacity = sm * (0.40 + 0.60 * sc);
    this.shurikenParticles.material.opacity = sm * (0.45 + 0.55 * sc);
    this.shurikenParticles.material.size = Math.max(effRadius * (0.24 + 0.12 * sc), 11);

    this.shurikenInnerAura.material.opacity = sm * (0.35 + 0.55 * sc);
    this.shurikenOuterAura.material.opacity = sm * (0.15 + 0.60 * sc + burstFactor * 0.35);
  }

  /**
   * Complete reset on camera stop or full reset
   */
  reset() {
    this.rasenganTargetOpacity = 0;
    this.rasenganOpacity = 0;
    this.rasenganCharge = 0;
    this.rasenganFullyCharged = false;
    this.rasenganBurstTimer = 0;
    this.rasenganHasBurstTriggered = false;
    this.rasenganWasHeld = false;

    this.shurikenTargetOpacity = 0;
    this.shurikenOpacity = 0;
    this.shurikenCharge = 0;
    this.shurikenFullyCharged = false;
    this.shurikenBurstTimer = 0;
    this.shurikenHasBurstTriggered = false;
    this.shurikenWasHeld = false;

    this.opacity = 0;
    this.charge = 0;
    this.isFullyCharged = false;
    this.activeMode = 'none';

    if (this.burstRing) this.burstRing.visible = false;
    if (this.shurikenBurstRing) this.shurikenBurstRing.visible = false;
    if (this.rootGroup) this.rootGroup.visible = false;
    if (this.shurikenGroup) this.shurikenGroup.visible = false;
    if (this.renderer) this.renderer.clear();
  }

  /**
   * Clean up WebGL resources
   */
  destroy() {
    this.reset();
    if (this.glowTexture) this.glowTexture.dispose();
    if (this.auraTexture) this.auraTexture.dispose();
    if (this.coreFlareTexture) this.coreFlareTexture.dispose();
    if (this.renderer) this.renderer.dispose();
    this.isInitialized = false;
  }
}
