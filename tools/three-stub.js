// Test-only: real three.js but with a no-GL renderer so the game logic can run headless in jsdom.
export * from 'three/build/three.module.js';
export class WebGLRenderer { constructor() { this.shadowMap = {}; this.domElement = {}; this.calls = 0; }
  setPixelRatio() {} setSize() {} render() { this.calls++; } }
