import * as THREE from "three";
import { CelestialBody, CelestialBodyConfig } from "./referencePlanet";
import { HighPrecisionVector } from "./referenceFrame";

export class TexturedCelestialBody extends CelestialBody {
  textureUrl: string;
  glowIntensity: number;
  glowColor: number;
  glowMesh: THREE.Mesh | null = null;

  constructor(
    config: CelestialBodyConfig & {
      textureUrl: string;
      glowIntensity?: number;
      glowColor?: number;
    },
    scene: THREE.Scene
  ) {
    // Call parent constructor first
    super(config, scene);

    this.textureUrl = config.textureUrl;
    this.glowIntensity = config.glowIntensity || 0;
    this.glowColor = config.glowColor || 0x88ccff;

    // Replace the mesh material with a textured one
    this.applyTexture();

    // Add atmospheric glow if intensity is set
    if (this.glowIntensity > 0) {
      this.createAtmosphericGlow(scene);
    }
  }

  private applyTexture() {
    // Load the 8K texture
    const textureLoader = new THREE.TextureLoader();

    textureLoader.load(
      this.textureUrl,
      (texture) => {
        // Texture loaded successfully
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 16; // Improve texture quality at oblique angles
        texture.center.set(0.5, 0.5);
        texture.rotation = Math.PI;

        // Create new material with the texture
        const material = new THREE.MeshStandardMaterial({
          map: texture,
          roughness: 0.7,
          metalness: 0.3,
        });

        // If the body has emissive properties (like a star), preserve them
        if (this.mesh.material instanceof THREE.MeshStandardMaterial) {
          const oldMaterial = this.mesh.material;
          if (oldMaterial.emissive.getHex() !== 0x000000) {
            material.emissive = oldMaterial.emissive;
            material.emissiveIntensity = oldMaterial.emissiveIntensity;
          }
        }

        // Dispose of old material to free memory
        if (this.mesh.material instanceof THREE.Material) {
          this.mesh.material.dispose();
        }

        // Apply new textured material
        this.mesh.material = material;
      },
      (progress) => {
        // Optional: Handle loading progress
        console.log(
          `Loading texture for ${this.name}: ${(
            (progress.loaded / progress.total) *
            100
          ).toFixed(2)}%`
        );
      },
      (error) => {
        // Handle loading error
        console.error(`Error loading texture for ${this.name}:`, error);
      }
    );
  }

  private createAtmosphericGlow(scene: THREE.Scene) {
    // Create a slightly larger sphere for the glow effect
    const glowScale = 1.025; // 2.5% larger than the planet
    const glowGeometry = new THREE.SphereGeometry(
      this.radius * glowScale,
      128,
      128
    );

    // Use standard material with transparency for a softer glow
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: this.glowColor,
      transparent: true,
      opacity: this.glowIntensity * 0.15, // Reduced opacity for subtlety
      side: THREE.FrontSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.glowMesh = new THREE.Mesh(glowGeometry, glowMaterial);
    scene.add(this.glowMesh);
  }

  // Optional: Method to change texture dynamically
  public changeTexture(newTextureUrl: string) {
    this.textureUrl = newTextureUrl;
    this.applyTexture();
  }

  // Update glow intensity and color
  public updateGlow(intensity: number, color?: number) {
    this.glowIntensity = intensity;
    if (color !== undefined) {
      this.glowColor = color;
    }

    if (this.glowMesh) {
      const material = this.glowMesh.material as THREE.MeshBasicMaterial;
      material.opacity = intensity * 0.15;
      if (color !== undefined) {
        material.color = new THREE.Color(color);
      }
      this.glowMesh.visible = intensity > 0;

      // Update outer glow too
      const outerGlow = this.glowMesh.userData.outerGlow as THREE.Mesh;
      if (outerGlow) {
        const outerMaterial = outerGlow.material as THREE.MeshBasicMaterial;
        outerMaterial.opacity = intensity * 0.08;
        if (color !== undefined) {
          outerMaterial.color = new THREE.Color(color);
        }
        outerGlow.visible = intensity > 0;
      }
    }
  }

  // Override updateScene to also update glow position
  updateScene(originOffsetHP: HighPrecisionVector) {
    super.updateScene(originOffsetHP);

    if (this.glowMesh) {
      this.glowMesh.position.copy(this.frame.relativePosition);
      this.glowMesh.rotation.copy(this.mesh.rotation);

      // Update outer glow position
      const outerGlow = this.glowMesh.userData.outerGlow as THREE.Mesh;
      if (outerGlow) {
        outerGlow.position.copy(this.frame.relativePosition);
        outerGlow.rotation.copy(this.mesh.rotation);
      }
    }
  }
}
