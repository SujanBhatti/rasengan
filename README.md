# 🌀 Rasengan AR (Augmented Reality Jutsu Engine)

An augmented reality web application powered by **MediaPipe Tasks Vision** and **Three.js** that detects real-time hand poses via webcam to summon anime-style chakra visual effects and procedural audio.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Three.js](https://img.shields.io/badge/Three.js-r160-black)
![MediaPipe](https://img.shields.io/badge/MediaPipe-Tasks%20Vision-blue)
![Web Audio](https://img.shields.io/badge/Web%20Audio%20API-Procedural-brightgreen)

---

## ⚡ Features

- **Real-Time 3D Hand Tracking**: Uses Google MediaPipe's `HandLandmarker` running client-side with WebAssembly & GPU acceleration for 21 3D hand keypoints.
- **Two Jutsu Modes**:
  - **🌀 Stage 5 Rasengan (Two-Hand Mode)**: Cup both palms facing each other to focus spinning chakra into a dual-layered spherical core with outer containment rings and particle turbulence.
  - **🌪️ Stage 6 Rasen Shuriken (One-Hand Mode)**: Hold an open palm facing the camera to summon a levitating chakra vortex with 4 aerodynamic rotating wind blades and high-speed energy arcs.
- **Procedural Chakra Audio Synthesizer**: Built using native Web Audio API — synthesizes dynamic chakra hums, resonance, aerodynamic blade whistling, and wind slices procedurally in real time without external audio files.
- **Anime-Style WebGL VFX**: Multi-layered particle systems, custom Canvas radial glow falloffs, and additive blending running at smooth 60 FPS.
- **Real-Time Telemetry HUD**: Live metrics display hand distance, vertical alignment, pose confidence, and chakra charge percentage with hysteresis smoothing.
- **Zero Build Setup**: Pure vanilla JavaScript ES Modules. Runs directly in any modern browser without npm dependencies or bundlers.

---

## 🚀 Getting Started

### Prerequisites

All you need is a modern web browser (Google Chrome or Microsoft Edge recommended) with webcam access, and any local static HTTP server (to satisfy browser ES module CORS requirements).

### Running Locally

Clone the repository and start a local HTTP server:

```bash
# Clone the repository
git clone https://github.com/SujanBhatti/rasengan.git
cd rasengan
python -m http.server 8000

# Start with Python
python -m http.server 8000

# OR start with Node.js
npx serve .
```

Open [http://localhost:8000](http://localhost:8000) in your browser and allow webcam permissions when prompted.

---

## 🎮 How to Trigger the Jutsu

| Jutsu | Gesture | Instructions |
|---|---|---|
| **Rasengan** | **2 Hands** | Cup both hands facing each other approximately 15–30 cm apart. Hold position to build up chakra. |
| **Rasen Shuriken** | **1 Hand** | Hold an open palm facing toward the camera with all five fingers spread. The shuriken forms above your palm. |

---

## 🛠️ Tech Stack

- **Computer Vision**: [MediaPipe Tasks Vision](https://developers.google.com/mediapipe/solutions/vision/hand_landmarker) (`@mediapipe/tasks-vision`)
- **3D Graphics & Particle FX**: [Three.js](https://threejs.org/) (r160)
- **Audio Engine**: Native Web Audio API (`AudioContext`, `BiquadFilterNode`, `OscillatorNode`)
- **Frontend / Styling**: Vanilla ES6+ JavaScript, HTML5 Canvas 2D, Modern CSS3 Glassmorphism

---


## Project Preview

![Rasengan Demo](rasengan-demo.jpg)

## Demo Video

[Watch Rasengan in Action](rasengan_vid.mp4)


## Live Demo

Try Rasengan here:

https://sujanbhatti.github.io/rasengan/

---

## 📄 License

This project is licensed under the MIT License.
