// maplibreEarth.ts
import * as THREE from "three";
import maplibregl from "maplibre-gl";
import { CelestialBody, CelestialBodyConfig } from "./referencePlanet";
import 'maplibre-gl/dist/maplibre-gl.css';

/**
 * MapLibreEarthGlobe manages a high-res globe texture via MapLibre GL
 */
class MapLibreEarthGlobe {
  container: HTMLDivElement;
  map: maplibregl.Map;
  texture: THREE.CanvasTexture;
  needsUpdate: boolean = false;
  private updateQueued: boolean = false;

  constructor(width = 2048, height = 1024, styleUrl?: string) {
    // Create a proper DOM container (MapLibre requires this)
    this.container = document.createElement("div");
    this.container.style.width = `${width}px`;
    this.container.style.height = `${height}px`;
    this.container.style.position = "absolute";
    this.container.style.top = "-9999px"; // hide offscreen instead of display:none
    this.container.style.left = "-9999px";
    document.body.appendChild(this.container);

    // Initialize MapLibre map
    this.map = new maplibregl.Map({
      container: this.container,
      style: styleUrl || "https://demotiles.maplibre.org/style.json",
      center: [0, 0],
      zoom: 1, // Start at zoom level 1 for better initial detail
      interactive: false,
      attributionControl: false,
      canvasContextAttributes: {

        preserveDrawingBuffer: true,
      },
      fadeDuration: 0, // disable fade for instant tile updates
    });

    // Get the canvas that MapLibre creates
    const canvas = this.map.getCanvas();

    // Create Three.js texture from MapLibre's canvas
    this.texture = new THREE.CanvasTexture(canvas);
    this.texture.wrapS = THREE.RepeatWrapping;
    this.texture.wrapT = THREE.ClampToEdgeWrapping;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.generateMipmaps = false;

    // Handle map events
    this.map.once("load", () => {
      // Force initial render
      this.map.triggerRepaint();
      setTimeout(() => {
        this.needsUpdate = true;
      }, 200);
    });

    this.map.on("render", () => {
      if (!this.updateQueued) {
        this.updateQueued = true;
        requestAnimationFrame(() => {
          this.needsUpdate = true;
          this.updateQueued = false;
        });
      }
    });

    this.map.on("idle", () => {
      this.needsUpdate = true;
    });
  }

  /**
   * Update texture based on camera distance to Earth
   * Closer = higher zoom level = more detail
   */
  updateZoomLevel(distanceToEarth: number, earthRadius: number) {
    // Calculate appropriate zoom level based on camera distance
    // This is a heuristic - adjust to taste
    const ratio = distanceToEarth / earthRadius;
    let targetZoom: number;
    if (ratio > 10) {
      targetZoom = 1; // Far away - low detail
    } else if (ratio > 5) {
      targetZoom = 2;
    } else if (ratio > 3) {
      targetZoom = 3;
    } else if (ratio > 2) {
      targetZoom = 4;
    } else {
      targetZoom = Math.min(6, Math.floor(8 - ratio)); // Close - high detail
    }

    const currentZoom = this.map.getZoom();
    if (Math.abs(currentZoom - targetZoom) > 0.5) {
      this.map.setZoom(targetZoom);
    }
  }

  update() {
    if (this.needsUpdate) {
      this.texture.needsUpdate = true;
      this.needsUpdate = false;
    }
  }

  dispose() {
    this.map.remove();
    this.container.remove();
    this.texture.dispose();
  }
}

/**
 * Earth class — inherits CelestialBody orbital logic,
 * but replaces the mesh with a MapLibre globe
 */
export class Earth extends CelestialBody {
  globe: MapLibreEarthGlobe;

  constructor(config: CelestialBodyConfig, scene: THREE.Scene) {
    super(config, scene);

    // Remove default mesh and SOI mesh from scene
    scene.remove(this.mesh);
    scene.remove(this.soiMesh);

    // Create MapLibre globe with reasonable resolution
    this.globe = new MapLibreEarthGlobe(2048*2, 1024*2);

    // Create Earth material with proper lighting
    const material = new THREE.MeshStandardMaterial({
      map: this.globe.texture,
      roughness: 0.8,
      metalness: 0.1,
    });

    // High-poly sphere for smooth appearance
    const geometry = new THREE.SphereGeometry(this.radius, 128, 128);
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.rotation.y = Math.PI; // Align texture with lon/lat
    scene.add(this.mesh);

    // Re-add SOI mesh if desired
    scene.add(this.soiMesh);
  }

  updateScene(originOffsetHP: any, camera?: THREE.Camera) {
    super.updateScene(originOffsetHP);
    
    // Update texture detail based on camera distance
    if (camera) {
      const distance = camera.position.distanceTo(this.mesh.position);
      this.globe.updateZoomLevel(distance, this.radius);
    }
    
    this.globe.update();
  }

  dispose() {
    this.globe.dispose();
  }
}