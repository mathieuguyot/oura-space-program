import * as THREE from "three";
import * as CANNON from "cannon-es";
import { Scene, PerspectiveCamera, WebGLRenderer } from "three";
import { TrackballControls } from "three/examples/jsm/controls/TrackballControls.js";
import InputManager from "./inputManager";
import Planet from "./planet";
import SpaceCraft from "./spacecraft";
import CannonDebugger from "cannon-es-debugger";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./components/App";
import React from "react";
import { CelestialBody } from "./referencePlanet";
import { FlyControls } from "three/examples/jsm/controls/FlyControls.js";
import { GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Part } from "./iss/part";
import { createRealSolarSystem } from "./solarsystem";
import { HighPrecisionVector } from "./referenceFrame";
import { Spacecraft } from "./sat";

createRoot(document.getElementById("app")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

const inputManager = new InputManager();

// Create threeJS scene, camera, renderer
const scene = new Scene();
const camera = new PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.000000001,
  100000000000000
);

const renderer = new WebGLRenderer({
  antialias: true,
  logarithmicDepthBuffer: true,
});
renderer.shadowMap.enabled = true;
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth - 10, window.innerHeight);
document.body.appendChild(renderer.domElement);

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener("resize", onWindowResize);

// Initialize camera away from origin
camera.position.set(0, 0, 200000);
camera.lookAt(0, 0, 0);

// Setup OrbitControls
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, 0);
controls.zoomSpeed = 5;
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.autoRotate = false;

const hemiLight = new THREE.HemisphereLight(0xffffff, 0xffffff, 2);
hemiLight.color.setHSL(0.6, 1, 0.6);
hemiLight.groundColor.setHSL(0.095, 1, 0.75);
hemiLight.position.set(0, 50, 0);
scene.add(hemiLight);

// POC SOLAR SYSTEM FLOATING ORIGIN POINT

const bodies = createRealSolarSystem(scene);
let targetBody: CelestialBody | null = null;

function setFollowTarget(bodyName: string) {
  const body = bodies.find((b) => b.name === bodyName);
  if (body) {
    targetBody = body;
    console.log(`Now following: ${body.name}`);
  } else {
    console.warn(`Body "${bodyName}" not found`);
  }
}

// Keyboard shortcuts
window.addEventListener("keydown", (e) => {
  const shortcuts: { [key: string]: string } = {
    s: "Sun",
    1: "Mercury",
    2: "Venus",
    3: "Earth",
    m: "Moon",
    4: "Mars",
    5: "Jupiter",
    6: "Saturn",
    7: "Uranus",
    8: "Neptune",
    e: "Eris",
  };

  if (shortcuts[e.key.toLowerCase()]) {
    setFollowTarget(shortcuts[e.key.toLowerCase()]);
  }
});

(window as any).setFollowTarget = setFollowTarget;
(window as any).camera = camera;
(window as any).controls = controls;

let simulationTime = new Date(); // Start at now
let timeWarp = 1;
let lastFrameTime = Date.now();

function animate() {
  requestAnimationFrame(animate);

  // Calculate frame delta time
  const currentFrameTime = Date.now();
  const frameDelta = (currentFrameTime - lastFrameTime) / 1000; // seconds
  lastFrameTime = currentFrameTime;

  // Advance simulation time by (frameDelta * timeWarp) seconds
  simulationTime = new Date(
    simulationTime.getTime() + frameDelta * timeWarp * 1000
  );

  // Phase 1: Update all body states with absolute time
  bodies.forEach((body) => {
    body.updateState(simulationTime);
  });

  // Phase 2: Create origin offset AFTER all states are updated
  let originOffsetHP = new HighPrecisionVector(0, 0, 0);

  if (targetBody) {
    originOffsetHP.copy(targetBody.frame.worldPosition);
  }

  // Phase 3: Apply to scene with synchronized origin
  bodies.forEach((body) => {
    body.updateScene(originOffsetHP);
  });

  controls.target.set(0, 0, 0);
  controls.update(frameDelta);

  // Update HUD
  const dateStr = simulationTime.toISOString();
  console.log(`${dateStr} (${timeWarp}x)`);

  renderer.render(scene, camera);
}

animate();

/*
//ISS
const iss = new THREE.Object3D();
scene.add(iss);
iss.position.set(1, 0, -1);
const url = "iss/zvezda/zvezda.gltf";
const zvezda = new Part(url, iss, [
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(1.32932, 0, 0),
  new THREE.Vector3(0.114521, 0.10338, 0),
  new THREE.Vector3(0.114521, -0.10338, 0),
]);
const zvezda2 = new Part(url, iss, [
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(1.32932, 0, 0),
  new THREE.Vector3(0.114521, 0.10338, 0),
  new THREE.Vector3(0.114521, -0.10338, 0),
]);
const cupola = new Part("iss/cupola/cupola.gltf", iss, []);

const waitForParts = async () => {
  while (!zvezda.loaded || !zvezda2.loaded) {
    await new Promise((r) => setTimeout(r, 100)); // 100 ms delay
  }
  console.log("Both parts loaded, connecting...");
  zvezda.connectTo(zvezda2, 0, 2, new THREE.Euler(0, 0, Math.PI / 2));
  iss.position.set(1, 0, 0);
};
waitForParts();

const waitForParts2 = async () => {
  while (!zvezda.loaded || !zvezda2.loaded) {
    await new Promise((r) => setTimeout(r, 100)); // 100 ms delay
  }
  console.log("Both parts loaded, connecting...");
  iss.position.set(1, 1, 1);
  zvezda.connectTo(zvezda2, 1, 1, new THREE.Euler(0, Math.PI, 0));
};
waitForParts2();

let lastDate = new Date();
function animate() {
  requestAnimationFrame(animate);

  // Compute delta time
  const currentDate = new Date();
  const delta = (currentDate.getTime() - lastDate.getTime()) / 1000;
  lastDate = currentDate;

  controls.update();
  renderer.render(scene, camera);
}

animate();

*/

/* KSP
const controls = new TrackballControls(camera, renderer.domElement);

// Create Cannon.js physical world
const world = new CANNON.World();
world.stepnumber = 40;
world.gravity.set(0, 0, 0);
world.broadphase = new CANNON.NaiveBroadphase();

const cannonDebugger = CannonDebugger(scene, world);

// Create earth and spacecraft
const earthRadius = 6371000;
const earthMass = 5.972e24;
const earth = new Planet(
  scene,
  world,
  "Earth",
  "16k_earth.jpeg",
  earthMass,
  earthRadius
);
const sc = new SpaceCraft(
  scene,
  world,
  inputManager,
  new THREE.Vector3(earthRadius + 1, 0, 0),
  new THREE.Vector3(0, 0, 0)
  //new THREE.Vector3(2351526, 4171729, -4826254),
  //new THREE.Vector3(-7135, 1076, -2546)
);
earth.addEntity(sc);

// Set camera offset
camera.position.x = sc.getMeshes()[sc.getMeshes().length - 1].position.x + 5;
camera.position.y = sc.getMeshes()[sc.getMeshes().length - 1].position.y - 3;
camera.position.z = sc.getMeshes()[sc.getMeshes().length - 1].position.z - 3;

// Lights
const hemiLight = new THREE.HemisphereLight(0xffffff, 0xffffff, 2);
hemiLight.color.setHSL(0.6, 1, 0.6);
hemiLight.groundColor.setHSL(0.095, 1, 0.75);
hemiLight.position.set(0, 50, 0);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 3);
dirLight.color.setHSL(0.1, 1, 0.95);
dirLight.position.set(-1, 1.75, 1);
dirLight.position.multiplyScalar(30);
scene.add(dirLight);

// Animation loop
let lastDate = new Date();
let prevScPos = sc.getMeshes()[sc.getMeshes().length - 1].position.clone();
export const SPEED_FACTOR = 1;
function animate() {
  requestAnimationFrame(animate);

  // Compute delta time
  const currentDate = new Date();
  const deltaTime = (currentDate.getTime() - lastDate.getTime()) / 1000;
  lastDate = currentDate;

  // Update Cannon.js physics
  world.step((1 / 60) * SPEED_FACTOR);

  // Compute planet (that will run computations of all body attached to it)
  earth.step(deltaTime);
  //sc.step(deltaTime); // TODO remove when calling earth.step

  //scene.add(light);
  // Update camera & orbit controls
  let vec = new THREE.Vector3();
  vec.subVectors(sc.getMeshes()[sc.getMeshes().length - 1].position, prevScPos);
  prevScPos = sc.getMeshes()[sc.getMeshes().length - 1].position.clone();
  controls.object.position.add(vec);
  controls.target.copy(sc.getMeshes()[sc.getMeshes().length - 1].position);
  controls.update();

  // Render
  cannonDebugger.update();
  renderer.render(scene, camera);
}

animate();*/
