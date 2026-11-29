// =============================================================================
// Rasengan AR - Real-Time Hand Tracking, Pose Detector & Jutsu Controller
// Supports Two-Hand Rasengan & One-Hand Rasen Shuriken with Procedural Audio
// Powered by MediaPipe Tasks Vision (HandLandmarker)
// =============================================================================

import {
  FilesetResolver,
  HandLandmarker
} from 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';

import { RasenganEffect } from './rasengan.js';
import { ChakraAudioEngine } from './audio.js';

// -----------------------------------------------------------------------------
// DOM Elements
// -----------------------------------------------------------------------------
const video = document.getElementById('webcam');
const canvas = document.getElementById('outputCanvas');
const canvasCtx = canvas.getContext('2d');
const rasenganCanvas = document.getElementById('rasenganCanvas');

// Effect and Audio Engines
const rasengan = new RasenganEffect(rasenganCanvas);
const audio = new ChakraAudioEngine();

const cameraToggleBtn = document.getElementById('cameraToggleBtn');
const cameraBtnText = document.getElementById('cameraBtnText');
const placeholderOverlay = document.getElementById('placeholderOverlay');
const viewportHud = document.getElementById('viewportHud');
const resPill = document.getElementById('resPill');

const statusBadge = document.getElementById('statusBadge');
const statusText = document.getElementById('statusText');

const handsBadge = document.getElementById('handsBadge');
const handsCountEl = document.getElementById('handsCount');
const handsHudPill = document.getElementById('handsHudPill');

// Gesture Banner Elements
const gestureBanner = document.getElementById('gestureBanner');
const gestureIcon = document.getElementById('gestureIcon');
const gestureText = document.getElementById('gestureText');

// Real-Time Debug HUD Elements
const debugHud = document.getElementById('debugHud');
const debugHudTitle = document.getElementById('debugHudTitle');
const debugStatusPill = document.getElementById('debugStatusPill');
const debugKey1 = document.getElementById('debugKey1');
const debugKey2 = document.getElementById('debugKey2');
const debugKey3 = document.getElementById('debugKey3');
const debugDistVal = document.getElementById('debugDistVal');
const debugOffsetVal = document.getElementById('debugOffsetVal');
const debugConfVal = document.getElementById('debugConfVal');
const debugMeterFill = document.getElementById('debugMeterFill');

// Chakra Charge HUD Elements
const chakraChargeHud = document.getElementById('chakraChargeHud');
const chakraChargeTitle = document.getElementById('chakraChargeTitle');
const chakraChargeState = document.getElementById('chakraChargeState');
const chakraChargeBar = document.getElementById('chakraChargeBar');
const chakraChargePct = document.getElementById('chakraChargePct');
const chakraChargeMeterFill = document.getElementById('chakraChargeMeterFill');

// -----------------------------------------------------------------------------
// Application & Tracking State
// -----------------------------------------------------------------------------
let handLandmarker = null;
let currentStream = null;
let isStreaming = false;
let animationFrameId = null;
let lastVideoTime = -1;
let isModelInitializing = false;

// Operating Mode: 'none' | 'rasengan' | 'rasenshuriken'
let currentMode = 'none';

// Two-Hand Rasengan Gesture Detector State (Stage 5 intact)
const gestureState = {
  isPoseHeld: false,              // Boolean hysteresis flag
  confidence: 0,                  // Raw frame confidence [0..1]
  smoothedConfidence: 0,          // Exponentially smoothed confidence [0..1]
  handDistancePx: 0,              // Distance between palm centers in pixels
  verticalOffsetPx: 0,            // Absolute vertical alignment difference in pixels
  center: { x: 0, y: 0 },         // Raw center point between hands (pixels)
  smoothedCenter: { x: 0, y: 0 }, // Smoothed center point (pixels)
  radius: 40,                     // Estimated spherical cavity radius (pixels)
  smoothedRadius: 40,             // Smoothed radius
  hasValidCenter: false           // Whether 2 hands currently provide a center
};

// One-Hand Rasen Shuriken Gesture Detector State (Stage 6)
const shurikenState = {
  isPoseHeld: false,              // Boolean hysteresis flag
  confidence: 0,                  // Raw frame confidence [0..1]
  smoothedConfidence: 0,          // Exponentially smoothed confidence [0..1]
  openFingersCount: 0,            // Number of extended open fingers (0 to 5)
  spreadRatio: 0,                 // Finger spread ratio relative to hand scale
  center: { x: 0, y: 0 },         // Hover position above detected palm (pixels)
  smoothedCenter: { x: 0, y: 0 }, // Smoothed hover position
  radius: 50,                     // Shuriken radius
  smoothedRadius: 50,             // Smoothed radius
  hasValidCenter: false,          // Whether hand provides valid center
  handLabel: 'Hand 1'             // 'Left Hand' or 'Right Hand'
};

// -----------------------------------------------------------------------------
// MediaPipe Hand Skeleton Topology (21 Keypoints & Connections)
// -----------------------------------------------------------------------------
const HAND_CONNECTIONS = [
  // Thumb
  [0, 1], [1, 2], [2, 3], [3, 4],
  // Index
  [0, 5], [5, 6], [6, 7], [7, 8],
  // Middle
  [9, 10], [10, 11], [11, 12],
  // Ring
  [13, 14], [14, 15], [15, 16],
  // Pinky
  [0, 17], [17, 18], [18, 19], [19, 20],
  // Palm Knuckle Arches
  [5, 9], [9, 13], [13, 17]
];

// Color palettes for detected hands
const HAND_STYLES = [
  {
    // Hand 1 (Cyan Chakra theme)
    stroke: '#00d2ff',
    joint: '#ffffff',
    glow: 'rgba(0, 210, 255, 0.85)',
    tipGlow: '#00e5ff'
  },
  {
    // Hand 2 (Emerald / Green Chakra theme)
    stroke: '#10b981',
    joint: '#ffffff',
    glow: 'rgba(16, 185, 129, 0.85)',
    tipGlow: '#34d399'
  }
];

// -----------------------------------------------------------------------------
// UI Status Helpers
// -----------------------------------------------------------------------------
function setStatus(state, message) {
  statusBadge.className = 'status-badge ' + state;
  statusText.textContent = message;
}

function updateHandCount(count) {
  handsCountEl.textContent = count;

  handsBadge.classList.remove('active-1', 'active-2');
  if (count === 1) handsBadge.classList.add('active-1');
  else if (count >= 2) handsBadge.classList.add('active-2');

  handsHudPill.textContent = `${count} Hand${count === 1 ? '' : 's'} Detected`;
  if (count > 0) {
    handsHudPill.classList.add('detected');
  } else {
    handsHudPill.classList.remove('detected');
  }
}

/**
 * Update the Gesture Status Banner and Debug HUD readouts based on active mode
 */
function updateGestureUI(count, mode) {
  if (!isStreaming) {
    gestureBanner.classList.remove('visible', 'pose-detected', 'shuriken-detected');
    debugHud.classList.remove('active');
    return;
  }

  gestureBanner.classList.add('visible');
  debugHud.classList.add('active');

  // MODE 1: Two Hands (Rasengan Mode)
  if (count >= 2) {
    debugHudTitle.textContent = 'RASENGAN METRICS';
    debugKey1.textContent = 'Hand Distance:';
    debugDistVal.textContent = `${Math.round(gestureState.handDistancePx)} px`;

    debugKey2.textContent = 'Vertical Offset:';
    debugOffsetVal.textContent = `${Math.round(gestureState.verticalOffsetPx)} px`;

    debugKey3.textContent = 'Pose Confidence:';
    const confPercent = Math.round(gestureState.smoothedConfidence * 100);
    debugConfVal.textContent = `${confPercent}%`;
    debugMeterFill.style.width = `${confPercent}%`;

    if (confPercent >= 60) {
      debugMeterFill.classList.add('confident');
    } else {
      debugMeterFill.classList.remove('confident');
    }

    if (gestureState.isPoseHeld) {
      gestureBanner.className = 'gesture-banner visible pose-detected';
      gestureIcon.textContent = '⚡';
      gestureText.textContent = 'RASENGAN POSE DETECTED';
      debugStatusPill.textContent = 'HELD';
      debugStatusPill.classList.add('holding');
    } else {
      gestureBanner.className = 'gesture-banner visible';
      gestureIcon.textContent = '⭕';
      gestureText.textContent = 'CUP HANDS FOR RASENGAN';
      debugStatusPill.textContent = 'ALIGNING';
      debugStatusPill.classList.remove('holding');
    }
    return;
  }

  // MODE 2: Exactly One Hand (Rasen Shuriken Mode)
  if (count === 1) {
    debugHudTitle.textContent = 'SHURIKEN METRICS';
    debugKey1.textContent = 'Active Hand:';
    debugDistVal.textContent = shurikenState.handLabel || 'Hand 1';

    debugKey2.textContent = 'Open Fingers:';
    debugOffsetVal.textContent = `${shurikenState.openFingersCount} / 5 Open`;

    debugKey3.textContent = 'Pose Confidence:';
    const confPercent = Math.round(shurikenState.smoothedConfidence * 100);
    debugConfVal.textContent = `${confPercent}%`;
    debugMeterFill.style.width = `${confPercent}%`;

    if (confPercent >= 60) {
      debugMeterFill.classList.add('confident');
    } else {
      debugMeterFill.classList.remove('confident');
    }

    if (shurikenState.isPoseHeld) {
      gestureBanner.className = 'gesture-banner visible shuriken-detected';
      gestureIcon.textContent = '✦';
      gestureText.textContent = 'RASEN SHURIKEN DETECTED';
      debugStatusPill.textContent = 'HELD';
      debugStatusPill.classList.add('holding');
    } else {
      gestureBanner.className = 'gesture-banner visible';
      gestureIcon.textContent = '🖐';
      gestureText.textContent = 'OPEN PALM FOR SHURIKEN';
      debugStatusPill.textContent = 'ALIGNING';
      debugStatusPill.classList.remove('holding');
    }
    return;
  }

  // MODE 3: 0 Hands (Idle)
  debugHudTitle.textContent = 'GESTURE METRICS';
  debugKey1.textContent = 'Hand Distance:';
  debugDistVal.textContent = '-- px';
  debugKey2.textContent = 'Vertical Offset:';
  debugOffsetVal.textContent = '-- px';
  debugKey3.textContent = 'Pose Confidence:';
  debugConfVal.textContent = '0%';
  debugMeterFill.style.width = '0%';
  debugMeterFill.classList.remove('confident');
  debugStatusPill.textContent = 'IDLE';
  debugStatusPill.classList.remove('holding');

  gestureBanner.className = 'gesture-banner visible';
  gestureIcon.textContent = '⚡';
  gestureText.textContent = 'FORM HAND GESTURE';
}

/**
 * Update the Chakra Charge Indicator HUD in real time
 */
function updateChargeUI(charge, isFullyCharged, opacity, mode) {
  if (!isStreaming) {
    chakraChargeHud.classList.remove('active', 'max-charge');
    return;
  }

  chakraChargeHud.classList.add('active');

  // Label which chakra is charging
  if (mode === 'rasenshuriken') {
    chakraChargeTitle.textContent = 'WIND CHAKRA';
  } else if (mode === 'rasengan') {
    chakraChargeTitle.textContent = 'RASENGAN CHAKRA';
  } else {
    chakraChargeTitle.textContent = 'CHAKRA';
  }

  const pct = Math.round(charge * 100);
  const totalBlocks = 10;
  const filledBlocks = Math.min(totalBlocks, Math.max(0, Math.round(charge * totalBlocks)));
  const emptyBlocks = totalBlocks - filledBlocks;
  const blocksStr = '█'.repeat(filledBlocks) + '░'.repeat(emptyBlocks);

  chakraChargeBar.textContent = blocksStr;
  chakraChargePct.textContent = `${pct}%`;
  chakraChargeMeterFill.style.width = `${pct}%`;

  if (isFullyCharged) {
    chakraChargeHud.classList.add('max-charge');
    chakraChargeState.textContent = 'MAX POWER';
    chakraChargeState.className = 'chakra-charge-state max';
  } else if (charge > 0.02) {
    chakraChargeHud.classList.remove('max-charge');
    chakraChargeState.textContent = 'CHARGING';
    chakraChargeState.className = 'chakra-charge-state charging';
  } else {
    chakraChargeHud.classList.remove('max-charge');
    chakraChargeState.textContent = 'STANDBY';
    chakraChargeState.className = 'chakra-charge-state';
  }
}

// -----------------------------------------------------------------------------
// MediaPipe Initialization
// -----------------------------------------------------------------------------
async function initializeHandLandmarker() {
  if (handLandmarker || isModelInitializing) return;
  isModelInitializing = true;

  try {
    setStatus('connecting', 'Loading hand model...');

    const vision = await FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
    );

    try {
      handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          delegate: 'GPU'
        },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.5,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5
      });
    } catch (gpuError) {
      console.warn('GPU delegate failed, falling back to CPU:', gpuError);
      handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          delegate: 'CPU'
        },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.5,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5
      });
    }

    console.log('MediaPipe HandLandmarker loaded successfully.');
    if (!isStreaming) {
      setStatus('idle', 'Standby');
    }
  } catch (error) {
    console.error('Failed to load MediaPipe HandLandmarker:', error);
    setStatus('error', 'Model load error');
  } finally {
    isModelInitializing = false;
  }
}

// -----------------------------------------------------------------------------
// Two-Hand Rasengan Gesture Detector (Stage 5 intact)
// -----------------------------------------------------------------------------
function evaluateRasenganGesture(hands, width, height) {
  if (hands.length < 2) {
    gestureState.confidence = 0;
    gestureState.smoothedConfidence *= 0.7;
    gestureState.isPoseHeld = false;
    gestureState.hasValidCenter = false;
    return;
  }

  const h0 = hands[0];
  const h1 = hands[1];

  // 1. Compute Palm Center for each hand
  const palm0 = {
    x: (h0[0].x + h0[5].x + h0[9].x + h0[17].x) / 4,
    y: (h0[0].y + h0[5].y + h0[9].y + h0[17].y) / 4
  };
  const palm1 = {
    x: (h1[0].x + h1[5].x + h1[9].x + h1[17].x) / 4,
    y: (h1[0].y + h1[5].y + h1[9].y + h1[17].y) / 4
  };

  const p0Px = { x: palm0.x * width, y: palm0.y * height };
  const p1Px = { x: palm1.x * width, y: palm1.y * height };

  // 2. Hand Scales
  const scale0 = Math.hypot((h0[9].x - h0[0].x) * width, (h0[9].y - h0[0].y) * height);
  const scale1 = Math.hypot((h1[9].x - h1[0].x) * width, (h1[9].y - h1[0].y) * height);
  const avgScale = Math.max((scale0 + scale1) / 2, 30);

  // 3. Central Point Between Palms
  const rawCenterX = (p0Px.x + p1Px.x) / 2;
  const rawCenterY = (p0Px.y + p1Px.y) / 2;

  // 4. Palm Distance and Vertical Offset
  const dx = p1Px.x - p0Px.x;
  const dy = p1Px.y - p0Px.y;
  const distPx = Math.hypot(dx, dy);
  const vertOffsetPx = Math.abs(dy);

  const distRatio = distPx / avgScale;

  let distScore = 0;
  if (distRatio >= 0.7 && distRatio <= 3.2) {
    const optimalRatio = 1.7;
    const diff = Math.abs(distRatio - optimalRatio);
    distScore = Math.max(0, 1 - diff / 1.3);
  }

  const vertRatio = vertOffsetPx / avgScale;
  const vertScore = Math.max(0, 1 - vertRatio / 1.1);

  // 5. Circular Cavity Symmetry
  const boundaryPoints = [
    p0Px,
    p1Px,
    { x: h0[8].x * width, y: h0[8].y * height },
    { x: h1[8].x * width, y: h1[8].y * height },
    { x: h0[4].x * width, y: h0[4].y * height },
    { x: h1[4].x * width, y: h1[4].y * height },
    { x: h0[12].x * width, y: h0[12].y * height },
    { x: h1[12].x * width, y: h1[12].y * height }
  ];

  const radialDistances = boundaryPoints.map((pt) =>
    Math.hypot(pt.x - rawCenterX, pt.y - rawCenterY)
  );

  const meanRadius =
    radialDistances.reduce((acc, val) => acc + val, 0) / radialDistances.length;

  const variance =
    radialDistances.reduce((acc, val) => acc + Math.pow(val - meanRadius, 2), 0) /
    radialDistances.length;
  const stdDev = Math.sqrt(variance);

  const circRatio = stdDev / Math.max(meanRadius, 20);
  const circScore = Math.max(0, 1 - circRatio / 0.55);

  const indexDist = Math.hypot(
    (h1[8].x - h0[8].x) * width,
    (h1[8].y - h0[8].y) * height
  );
  const hasHollowCavity = indexDist > avgScale * 0.4 ? 1 : 0.4;

  const rawConfidence =
    (distScore * 0.4 + vertScore * 0.3 + circScore * 0.3) * hasHollowCavity;

  // Smoothing
  const smoothFactor = 0.32;
  if (!gestureState.hasValidCenter) {
    gestureState.smoothedCenter.x = rawCenterX;
    gestureState.smoothedCenter.y = rawCenterY;
    gestureState.smoothedRadius = meanRadius * 0.85;
    gestureState.smoothedConfidence = rawConfidence;
    gestureState.hasValidCenter = true;
  } else {
    gestureState.smoothedCenter.x +=
      (rawCenterX - gestureState.smoothedCenter.x) * smoothFactor;
    gestureState.smoothedCenter.y +=
      (rawCenterY - gestureState.smoothedCenter.y) * smoothFactor;
    gestureState.smoothedRadius +=
      (meanRadius * 0.85 - gestureState.smoothedRadius) * smoothFactor;
    gestureState.smoothedConfidence +=
      (rawConfidence - gestureState.smoothedConfidence) * smoothFactor;
  }

  // Hysteresis
  if (!gestureState.isPoseHeld) {
    if (gestureState.smoothedConfidence >= 0.62) {
      gestureState.isPoseHeld = true;
    }
  } else {
    if (gestureState.smoothedConfidence < 0.45) {
      gestureState.isPoseHeld = false;
    }
  }

  gestureState.confidence = rawConfidence;
  gestureState.handDistancePx = distPx;
  gestureState.verticalOffsetPx = vertOffsetPx;
  gestureState.center = { x: rawCenterX, y: rawCenterY };
  gestureState.radius = meanRadius * 0.85;
}

// -----------------------------------------------------------------------------
// One-Hand Rasen Shuriken Gesture Detector (Stage 6)
// -----------------------------------------------------------------------------
function evaluateRasenShurikenGesture(hands, width, height, results) {
  if (hands.length !== 1) {
    shurikenState.confidence = 0;
    shurikenState.smoothedConfidence *= 0.7;
    shurikenState.isPoseHeld = false;
    shurikenState.hasValidCenter = false;
    return;
  }

  const h = hands[0];

  // 1. Palm Center
  const palmPx = {
    x: ((h[0].x + h[5].x + h[9].x + h[17].x) / 4) * width,
    y: ((h[0].y + h[5].y + h[9].y + h[17].y) / 4) * height
  };

  // 2. Hand Scale (wrist 0 to middle MCP 9)
  const scale = Math.max(Math.hypot((h[9].x - h[0].x) * width, (h[9].y - h[0].y) * height), 35);

  // Direction vector pointing from wrist towards fingers
  const dirX = (h[9].x - h[0].x) * width;
  const dirY = (h[9].y - h[0].y) * height;

  // Rasen Shuriken hovers above the palm along the hand orientation
  const rawCenterX = palmPx.x + dirX * 0.42;
  const rawCenterY = palmPx.y + dirY * 0.42;
  const rawRadius = Math.max(scale * 0.95, 48);

  // 3. Check Finger Extensions
  const wristPx = { x: h[0].x * width, y: h[0].y * height };

  const isExtended = (tipIdx, mcpIdx) => {
    const tipDist = Math.hypot(h[tipIdx].x * width - wristPx.x, h[tipIdx].y * height - wristPx.y);
    const mcpDist = Math.hypot(h[mcpIdx].x * width - wristPx.x, h[mcpIdx].y * height - wristPx.y);
    return tipDist > mcpDist * 1.25;
  };

  const isIndex = isExtended(8, 5);
  const isMiddle = isExtended(12, 9);
  const isRing = isExtended(16, 13);
  const isPinky = isExtended(20, 17);

  // Thumb extension (tip 4 vs joint 2)
  const thumbDist = Math.hypot(h[4].x * width - wristPx.x, h[4].y * height - wristPx.y);
  const thumbJointDist = Math.hypot(h[2].x * width - wristPx.x, h[2].y * height - wristPx.y);
  const isThumb = thumbDist > thumbJointDist * 1.15;

  const openCount = [isIndex, isMiddle, isRing, isPinky, isThumb].filter(Boolean).length;
  shurikenState.openFingersCount = openCount;

  // Spread ratio between index tip (8) and pinky tip (20)
  const spreadPx = Math.hypot((h[20].x - h[8].x) * width, (h[20].y - h[8].y) * height);
  const spreadRatio = spreadPx / scale;
  shurikenState.spreadRatio = spreadRatio;

  // Hand label
  if (results.handednesses && results.handednesses[0] && results.handednesses[0][0]) {
    shurikenState.handLabel = `${results.handednesses[0][0].displayName || 'Active'} Hand`;
  } else {
    shurikenState.handLabel = 'Active Hand';
  }

  // Scoring: Open hand with 4 or 5 extended fingers
  let fingerScore = 0;
  if (openCount >= 4) {
    fingerScore = openCount === 5 ? 1.0 : 0.85;
  } else if (openCount === 3) {
    fingerScore = 0.45;
  } else {
    fingerScore = openCount * 0.1;
  }

  const spreadScore = Math.min(1.0, Math.max(0.0, (spreadRatio - 0.45) / 0.5));
  const rawConfidence = fingerScore * 0.75 + spreadScore * 0.25;

  // Temporal Exponential Moving Average (EMA) smoothing
  const smoothFactor = 0.32;
  if (!shurikenState.hasValidCenter) {
    shurikenState.smoothedCenter.x = rawCenterX;
    shurikenState.smoothedCenter.y = rawCenterY;
    shurikenState.smoothedRadius = rawRadius;
    shurikenState.smoothedConfidence = rawConfidence;
    shurikenState.hasValidCenter = true;
  } else {
    shurikenState.smoothedCenter.x += (rawCenterX - shurikenState.smoothedCenter.x) * smoothFactor;
    shurikenState.smoothedCenter.y += (rawCenterY - shurikenState.smoothedCenter.y) * smoothFactor;
    shurikenState.smoothedRadius += (rawRadius - shurikenState.smoothedRadius) * smoothFactor;
    shurikenState.smoothedConfidence += (rawConfidence - shurikenState.smoothedConfidence) * smoothFactor;
  }

  // Hysteresis thresholding
  if (!shurikenState.isPoseHeld) {
    if (shurikenState.smoothedConfidence >= 0.60) {
      shurikenState.isPoseHeld = true;
    }
  } else {
    if (shurikenState.smoothedConfidence < 0.40) {
      shurikenState.isPoseHeld = false;
    }
  }

  shurikenState.confidence = rawConfidence;
  shurikenState.center = { x: rawCenterX, y: rawCenterY };
  shurikenState.radius = rawRadius;
}

// -----------------------------------------------------------------------------
// Real-Time Detection & Rendering Loop
// -----------------------------------------------------------------------------
let lastFrameTime = performance.now();

function predictWebcam() {
  if (!isStreaming) return;

  const now = performance.now();
  const delta = Math.min((now - lastFrameTime) * 0.001, 0.1);
  lastFrameTime = now;

  // 1. Process new camera video frame via MediaPipe HandLandmarker
  if (video.currentTime !== lastVideoTime && handLandmarker) {
    lastVideoTime = video.currentTime;
    const detections = handLandmarker.detectForVideo(video, now);
    renderFrame(detections);
  }

  // 2. Drive 3D WebGL chakra animations (Rasengan & Rasen Shuriken)
  if (rasengan && rasengan.isInitialized) {
    const trackingPayload = {
      activeMode: currentMode,
      isPoseHeld: gestureState.isPoseHeld,
      hasValidCenter: gestureState.hasValidCenter,
      smoothedCenter: gestureState.smoothedCenter,
      smoothedRadius: gestureState.smoothedRadius,
      rasenganCenter: gestureState.smoothedCenter,
      rasenganRadius: gestureState.smoothedRadius,
      shurikenHeld: shurikenState.isPoseHeld,
      shurikenCenter: shurikenState.smoothedCenter,
      shurikenRadius: shurikenState.smoothedRadius
    };

    rasengan.update(delta, trackingPayload);
    updateChargeUI(rasengan.charge, rasengan.isFullyCharged, rasengan.opacity, currentMode);
  }

  // 3. Drive procedural Chakra audio engine (continuous synthesis without pops)
  if (audio && audio.isInitialized) {
    audio.update(currentMode, rasengan.charge, rasengan.isFullyCharged, rasengan.opacity);
  }

  animationFrameId = requestAnimationFrame(predictWebcam);
}

/**
 * Render hand skeletons, 2D guide rings, and evaluate active gesture
 */
function renderFrame(results) {
  canvasCtx.clearRect(0, 0, canvas.width, canvas.height);

  const hands = results.landmarks || [];
  updateHandCount(hands.length);

  // Evaluate both gesture detectors
  evaluateRasenganGesture(hands, canvas.width, canvas.height);
  evaluateRasenShurikenGesture(hands, canvas.width, canvas.height, results);

  // Determine active mode
  if (hands.length >= 2 && gestureState.isPoseHeld) {
    currentMode = 'rasengan';
  } else if (hands.length === 1 && shurikenState.isPoseHeld) {
    currentMode = 'rasenshuriken';
  } else {
    currentMode = 'none';
  }

  // Update UI indicators (Banner and Debug HUD)
  updateGestureUI(hands.length, currentMode);

  // Draw Hand Landmarks & Skeletons
  if (hands.length > 0) {
    drawHandSkeletons(hands, results);
  }

  // Draw 2D Guides
  if (hands.length >= 2 && gestureState.hasValidCenter) {
    drawCenterCircle();
  } else if (hands.length === 1 && shurikenState.hasValidCenter) {
    drawShurikenGuide();
  }
}

/**
 * Draw hand skeleton connections and joint nodes
 */
function drawHandSkeletons(hands, results) {
  hands.forEach((landmarks, handIndex) => {
    const style = HAND_STYLES[handIndex % HAND_STYLES.length];
    const width = canvas.width;
    const height = canvas.height;

    // Draw Skeleton Connections
    canvasCtx.save();
    canvasCtx.lineWidth = 3.5;
    canvasCtx.lineCap = 'round';
    canvasCtx.lineJoin = 'round';
    canvasCtx.strokeStyle = style.stroke;
    canvasCtx.shadowColor = style.glow;
    canvasCtx.shadowBlur = 10;

    HAND_CONNECTIONS.forEach(([startIdx, endIdx]) => {
      const p1 = landmarks[startIdx];
      const p2 = landmarks[endIdx];

      if (p1 && p2) {
        canvasCtx.beginPath();
        canvasCtx.moveTo(p1.x * width, p1.y * height);
        canvasCtx.lineTo(p2.x * width, p2.y * height);
        canvasCtx.stroke();
      }
    });
    canvasCtx.restore();

    // Draw Landmark Joints
    landmarks.forEach((landmark, index) => {
      const x = landmark.x * width;
      const y = landmark.y * height;
      const isFingertip = [4, 8, 12, 16, 20].includes(index);
      const isWrist = index === 0;

      canvasCtx.save();

      if (isFingertip) {
        canvasCtx.beginPath();
        canvasCtx.arc(x, y, 6, 0, 2 * Math.PI);
        canvasCtx.fillStyle = style.tipGlow;
        canvasCtx.shadowColor = style.glow;
        canvasCtx.shadowBlur = 12;
        canvasCtx.fill();

        canvasCtx.beginPath();
        canvasCtx.arc(x, y, 2.5, 0, 2 * Math.PI);
        canvasCtx.fillStyle = '#ffffff';
        canvasCtx.fill();
      } else if (isWrist) {
        canvasCtx.beginPath();
        canvasCtx.arc(x, y, 5, 0, 2 * Math.PI);
        canvasCtx.fillStyle = style.stroke;
        canvasCtx.shadowColor = style.glow;
        canvasCtx.shadowBlur = 8;
        canvasCtx.fill();
      } else {
        canvasCtx.beginPath();
        canvasCtx.arc(x, y, 3.5, 0, 2 * Math.PI);
        canvasCtx.fillStyle = style.joint;
        canvasCtx.shadowColor = style.glow;
        canvasCtx.shadowBlur = 4;
        canvasCtx.fill();
      }

      canvasCtx.restore();
    });

    // Hand label anchored near wrist
    if (landmarks[0]) {
      const wrist = landmarks[0];
      const labelX = wrist.x * width;
      const labelY = Math.min(height - 12, wrist.y * height + 24);

      canvasCtx.save();
      canvasCtx.font = '600 12px "Plus Jakarta Sans", sans-serif';
      canvasCtx.fillStyle = style.stroke;
      canvasCtx.shadowColor = 'rgba(0, 0, 0, 0.9)';
      canvasCtx.shadowBlur = 4;
      canvasCtx.textAlign = 'center';

      let label = `Hand ${handIndex + 1}`;
      if (results.handednesses && results.handednesses[handIndex]) {
        const hInfo = results.handednesses[handIndex][0];
        if (hInfo && hInfo.displayName) {
          label = `${hInfo.displayName} Hand`;
        }
      }

      canvasCtx.fillText(label, labelX, labelY);
      canvasCtx.restore();
    }
  });
}

/**
 * Draws the detected center circle between both hands (Two-Hand Mode)
 */
function drawCenterCircle() {
  const { smoothedCenter, smoothedRadius, isPoseHeld } = gestureState;
  const cx = smoothedCenter.x;
  const cy = smoothedCenter.y;
  const radius = Math.max(smoothedRadius, 25);

  canvasCtx.save();

  if (isPoseHeld) {
    canvasCtx.beginPath();
    canvasCtx.arc(cx, cy, 3, 0, 2 * Math.PI);
    canvasCtx.fillStyle = '#ffffff';
    canvasCtx.shadowColor = '#00d2ff';
    canvasCtx.shadowBlur = 10;
    canvasCtx.fill();
  } else {
    canvasCtx.beginPath();
    canvasCtx.arc(cx, cy, radius, 0, 2 * Math.PI);
    canvasCtx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
    canvasCtx.lineWidth = 2;
    canvasCtx.setLineDash([8, 6]);
    canvasCtx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    canvasCtx.shadowBlur = 6;
    canvasCtx.stroke();

    canvasCtx.beginPath();
    canvasCtx.arc(cx, cy, 3, 0, 2 * Math.PI);
    canvasCtx.fillStyle = 'rgba(148, 163, 184, 0.7)';
    canvasCtx.fill();
  }

  canvasCtx.restore();
}

/**
 * Draws the alignment guide for Rasen Shuriken above open palm (One-Hand Mode)
 */
function drawShurikenGuide() {
  const { smoothedCenter, smoothedRadius, isPoseHeld } = shurikenState;
  const cx = smoothedCenter.x;
  const cy = smoothedCenter.y;
  const radius = Math.max(smoothedRadius, 32);

  canvasCtx.save();

  if (isPoseHeld) {
    canvasCtx.beginPath();
    canvasCtx.arc(cx, cy, 3, 0, 2 * Math.PI);
    canvasCtx.fillStyle = '#ffffff';
    canvasCtx.shadowColor = '#38bdf8';
    canvasCtx.shadowBlur = 12;
    canvasCtx.fill();
  } else {
    canvasCtx.beginPath();
    canvasCtx.arc(cx, cy, radius, 0, 2 * Math.PI);
    canvasCtx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    canvasCtx.lineWidth = 1.8;
    canvasCtx.setLineDash([6, 6]);
    canvasCtx.shadowColor = 'rgba(0, 0, 0, 0.4)';
    canvasCtx.shadowBlur = 6;
    canvasCtx.stroke();

    canvasCtx.beginPath();
    canvasCtx.arc(cx, cy, 3, 0, 2 * Math.PI);
    canvasCtx.fillStyle = 'rgba(56, 189, 248, 0.7)';
    canvasCtx.fill();
  }

  canvasCtx.restore();
}

// -----------------------------------------------------------------------------
// Camera Lifecycle Management
// -----------------------------------------------------------------------------
async function startCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    setStatus('error', 'Camera API not supported');
    alert('Your browser does not support webcam access via navigator.mediaDevices.getUserMedia.');
    return;
  }

  // Resume Web Audio API on explicit user gesture
  if (audio) {
    await audio.resume();
  }

  if (!handLandmarker) {
    await initializeHandLandmarker();
  }

  try {
    setStatus('connecting', 'Requesting camera...');
    cameraToggleBtn.disabled = true;

    const constraints = {
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        facingMode: 'user'
      },
      audio: false
    };

    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    currentStream = stream;
    video.srcObject = stream;

    video.onloadedmetadata = () => {
      video.play();
      isStreaming = true;

      // Synchronize 2D tracking canvas and 3D canvas with video dimensions
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      rasenganCanvas.width = video.videoWidth;
      rasenganCanvas.height = video.videoHeight;

      video.classList.add('active');
      canvas.classList.add('active');
      rasenganCanvas.classList.add('active');
      placeholderOverlay.style.display = 'none';
      viewportHud.classList.add('active');
      resPill.textContent = `${video.videoWidth} x ${video.videoHeight}`;

      if (!rasengan.isInitialized) {
        rasengan.init(video.videoWidth, video.videoHeight);
      } else {
        rasengan.resize(video.videoWidth, video.videoHeight);
      }

      setStatus('ready', 'Camera ready');

      cameraBtnText.textContent = 'Stop Camera';
      cameraToggleBtn.classList.add('stop');
      cameraToggleBtn.disabled = false;

      predictWebcam();
    };
  } catch (error) {
    console.error('Camera access error:', error);
    cameraToggleBtn.disabled = false;

    if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
      setStatus('error', 'Permission denied');
      alert('Camera access was denied. Please allow camera permissions in your browser address bar.');
    } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
      setStatus('error', 'No camera found');
      alert('No webcam device was found on this computer.');
    } else {
      setStatus('error', 'Camera error');
      alert(`Could not access webcam: ${error.message}`);
    }
  }
}

function stopCamera() {
  isStreaming = false;

  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }

  if (currentStream) {
    currentStream.getTracks().forEach((track) => track.stop());
    currentStream = null;
  }

  video.srcObject = null;
  video.classList.remove('active');
  canvas.classList.remove('active');
  rasenganCanvas.classList.remove('active');
  placeholderOverlay.style.display = 'flex';
  viewportHud.classList.remove('active');

  canvasCtx.clearRect(0, 0, canvas.width, canvas.height);
  if (rasengan) rasengan.reset();
  if (audio) audio.reset();

  currentMode = 'none';
  updateHandCount(0);

  gestureState.isPoseHeld = false;
  gestureState.hasValidCenter = false;
  gestureState.smoothedConfidence = 0;

  shurikenState.isPoseHeld = false;
  shurikenState.hasValidCenter = false;
  shurikenState.smoothedConfidence = 0;

  updateGestureUI(0, 'none');
  updateChargeUI(0, false, 0, 'none');

  setStatus('idle', 'Standby');
  cameraBtnText.textContent = 'Start Camera';
  cameraToggleBtn.classList.remove('stop');
}

function toggleCamera() {
  if (isStreaming) {
    stopCamera();
  } else {
    startCamera();
  }
}

// -----------------------------------------------------------------------------
// Startup
// -----------------------------------------------------------------------------
cameraToggleBtn.addEventListener('click', toggleCamera);

setStatus('idle', 'Standby');

initializeHandLandmarker();
