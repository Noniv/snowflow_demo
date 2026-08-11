/**
 * Scene Manager - Handles different terrain types and environments.
 *
 * Supports multiple scene types:
 * - Snow (default): Classic snowy landscape with dunes and sastrugi
 * - Desert: Sandy dunes, rocky outcrops, warm lighting
 * - Ocean: Coastal with waves, beaches, and water bodies
 * - Forest: Trees, vegetation, dense canopy
 * - Urban: City streets, buildings, paved surfaces
 */

import { Color3, Color4 } from "@babylonjs/core/Maths/math";
import { S, set, onChange } from "../core/settings.js";

// ------------------------------------------------------------------ Scene Types

/**
 * @typedef {'snow'|'desert'|'ocean'|'forest'|'urban'} SceneType
 */

/**
 * Scene configuration interface.
 * @typedef {{
 *   name: string,
 *   type: SceneType,
 *   skyColor: Color4,
 *   fogColor: Color4,
 *   sunColor: Color3,
 *   sunElevation: number,
 *   windDirection: number,
 *   macroHeightScale: number,
 *   sastrugiStrength: number,
 *   glintIntensity: number,
 *   detailNormalStrength: number,
 *   sssStrength: number,
 *   waterLevel: number,
 *   showVegetation: boolean,
 *   showBuildings: boolean,
 *   windStrength: number
 * }} SceneConfig
 */

/**
 * Base scene configuration - the default snow field.
 */
const SNOW_CONFIG = {
    name: "Snow Field",
    type: "snow",
    skyColor: new Color4(0.02, 0.03, 0.05, 1),
    fogColor: new Color4(0.02, 0.05, 0.10, 1),
    sunColor: new Color3(1.0, 0.95, 0.85),
    sunElevation: 13.0,
    windDirection: 42,
    macroHeightScale: 1.0,
    sastrugiStrength: 1.0,
    glintIntensity: 0.55,
    detailNormalStrength: 1.0,
    sssStrength: 1.0,
    waterLevel: -5,
    showVegetation: false,
    showBuildings: false,
    windStrength: 1.0,
    terrainSeed: 0
};

/**
 * Desert scene - sandy dunes, rocky outcrops, warm lighting.
 */
const DESERT_CONFIG = {
    name: "Desert",
    type: "desert",
    skyColor: new Color4(0.15, 0.12, 0.08, 1),
    fogColor: new Color4(0.25, 0.20, 0.15, 1),
    sunColor: new Color3(1.0, 0.85, 0.65),
    sunElevation: 25.0,
    windDirection: 130,
    macroHeightScale: 1.2,
    sastrugiStrength: 0.6,
    glintIntensity: 0.3,
    detailNormalStrength: 0.8,
    sssStrength: 0.5,
    waterLevel: -2,
    showVegetation: false,
    showBuildings: false,
    windStrength: 1.5,
    terrainSeed: 1
};

/**
 * Ocean scene - coastal with waves, beaches, and water bodies.
 */
const OCEAN_CONFIG = {
    name: "Ocean Coast",
    type: "ocean",
    skyColor: new Color4(0.02, 0.10, 0.20, 1),
    fogColor: new Color4(0.10, 0.25, 0.40, 1),
    sunColor: new Color3(0.95, 0.95, 1.0),
    sunElevation: 18.0,
    windDirection: 270,
    macroHeightScale: 0.8,
    sastrugiStrength: 0.4,
    glintIntensity: 0.7,
    detailNormalStrength: 0.9,
    sssStrength: 0.8,
    waterLevel: 0,
    showVegetation: false,
    showBuildings: false,
    windStrength: 2.0,
    terrainSeed: 2
};

/**
 * Forest scene - trees, vegetation, dense canopy.
 */
const FOREST_CONFIG = {
    name: "Forest",
    type: "forest",
    skyColor: new Color4(0.05, 0.10, 0.08, 1),
    fogColor: new Color4(0.10, 0.20, 0.15, 1),
    sunColor: new Color3(0.85, 0.90, 0.85),
    sunElevation: 35.0,
    windDirection: 90,
    macroHeightScale: 0.6,
    sastrugiStrength: 0.3,
    glintIntensity: 0.2,
    detailNormalStrength: 0.7,
    sssStrength: 0.9,
    waterLevel: -3,
    showVegetation: true,
    showBuildings: false,
    windStrength: 0.5,
    terrainSeed: 3
};

/**
 * Urban scene - city streets, buildings, paved surfaces.
 */
const URBAN_CONFIG = {
    name: "Urban Street",
    type: "urban",
    skyColor: new Color4(0.08, 0.08, 0.10, 1),
    fogColor: new Color4(0.15, 0.15, 0.20, 1),
    sunColor: new Color3(0.95, 0.95, 1.0),
    sunElevation: 20.0,
    windDirection: 45,
    macroHeightScale: 0.3,
    sastrugiStrength: 0.1,
    glintIntensity: 0.4,
    detailNormalStrength: 1.2,
    sssStrength: 0.3,
    waterLevel: -1,
    showVegetation: true,
    showBuildings: true,
    windStrength: 0.8,
    terrainSeed: 4
};

// ------------------------------------------------------------------ Scene Manager

/**
 * Manages different scene types and their configurations.
 */
export class SceneManager {
    constructor() {
        /** @type {Record<SceneType, SceneConfig>} */
        this.scenes = {
            snow: SNOW_CONFIG,
            desert: DESERT_CONFIG,
            ocean: OCEAN_CONFIG,
            forest: FOREST_CONFIG,
            urban: URBAN_CONFIG
        };

        this.currentScene = SNOW_CONFIG;
        this.sceneIndex = 0;
        this.scenesList = Object.keys(this.scenes);
    }

    /**
     * Get all available scene names.
     */
    getSceneNames() {
        return this.scenesList.map(k => this.scenes[k].name);
    }

    /**
     * Get scene config by type.
     * @param {SceneType} type
     */
    getScene(type) {
        return this.scenes[type];
    }

    /**
     * Get current scene config.
     */
    getCurrentScene() {
        return this.currentScene;
    }

    /**
     * Switch to a scene by name.
     * @param {string} name
     */
    switchByName(name) {
        for (const key in this.scenes) {
            if (this.scenes[key].name === name) {
                this.switchTo(key);
                return true;
            }
        }
        return false;
    }

    /**
     * Switch to a scene by type.
     * @param {SceneType} type
     */
    switchTo(type) {
        const scene = this.scenes[type];
        if (!scene) return false;

        this.currentScene = scene;
        this._applyConfig(scene);
        return true;
    }

    /**
     * Switch to next scene in sequence.
     */
    switchNext() {
        this.sceneIndex = (this.sceneIndex + 1) % this.scenesList.length;
        const type = this.scenesList[this.sceneIndex];
        this.switchTo(type);
        return this.currentScene;
    }

    /**
     * Switch to previous scene in sequence.
     */
    switchPrev() {
        this.sceneIndex = (this.sceneIndex - 1 + this.scenesList.length) % this.scenesList.length;
        const type = this.scenesList[this.sceneIndex];
        this.switchTo(type);
        return this.currentScene;
    }

    /**
     * Apply scene configuration to global settings.
     * @param {SceneConfig} config
     */
    _applyConfig(config) {
        // Apply terrain settings
        S.macroHeightScale = config.macroHeightScale;
        S.sastrugiStrength = config.sastrugiStrength;
        S.glintIntensity = config.glintIntensity;
        S.detailNormalStrength = config.detailNormalStrength;
        S.sssStrength = config.sssStrength;
        S.windDirection = config.windDirection;
        S.windStrength = config.windStrength;

        // Apply lighting settings
        S.sunElevation = config.sunElevation;
        // Convert Color3 to something the sky can use
        this._updateSunColor(config.sunColor);

        // Apply fog settings
        this._updateFogSettings(config);

        // Update scene clear color
        this._updateClearColor(config.skyColor);

        console.log(`Switched to scene: ${config.name}`);
    }

    _updateSunColor(color) {
        // Update sun properties based on scene type
        // This would be integrated with the sky rendering system
    }

    _updateFogSettings(config) {
        // Update fog settings based on scene type
        // This would be integrated with the sky rendering system
    }

    _updateClearColor(color) {
        // Update the scene clear color
    }

    /**
     * Get scene info for UI display.
     */
    getSceneInfo() {
        return {
            current: this.currentScene.name,
            index: this.sceneIndex,
            total: this.scenesList.length,
            available: this.getSceneNames()
        };
    }

    /**
     * Reset to default snow scene.
     */
    reset() {
        this.switchTo("snow");
        this.sceneIndex = 0;
    }
}

// ------------------------------------------------------------------ Scene Switcher UI

/**
 * Scene switcher UI component.
 */
export class SceneSwitcherUI {
    constructor() {
        this.container = null;
        this.currentSceneEl = null;
        this.nextBtn = null;
        this.prevBtn = null;
        this.show = true;

        this._init();
    }

    _init() {
        const CSS = `
#scene-switcher {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 90;
  display: flex;
  gap: 8px;
  padding: 8px 12px;
  background: rgba(8, 12, 19, 0.85);
  backdrop-filter: blur(18px);
  border-radius: 50px;
  border: 1px solid rgba(143, 196, 232, 0.2);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
}

#scene-switcher.show {
  display: flex;
}

#scene-switcher.hide {
  display: none;
}

.scene-btn {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(143, 196, 232, 0.1);
  border: 1px solid rgba(143, 196, 232, 0.3);
  border-radius: 50%;
  color: #e6eff8;
  font-size: 14px;
  cursor: pointer;
  transition: all 140ms ease;
}

.scene-btn:hover {
  background: rgba(143, 196, 232, 0.2);
  transform: scale(1.1);
}

.scene-btn:active {
  transform: scale(0.95);
}

.scene-indicator {
  min-width: 100px;
  text-align: center;
  color: #e6eff8;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.15em;
}

.scene-name {
  display: block;
  font-size: 11px;
  color: #8fa3b8;
  font-weight: normal;
  margin-top: 2px;
}
        `;

        const style = document.createElement("style");
        style.textContent = CSS;
        document.head.appendChild(style);

        this.container = document.createElement("div");
        this.container.id = "scene-switcher";
        this.container.className = "hide";
        this.container.innerHTML = `
            <button class="scene-btn" id="btn-prev" title="Previous scene">
                ←
            </button>
            <div class="scene-indicator">
                <span id="scene-current">Snow Field</span>
                <span class="scene-name">Current scene</span>
            </div>
            <button class="scene-btn" id="btn-next" title="Next scene">
                →
            </button>
        `;

        document.body.appendChild(this.container);

        this.currentSceneEl = this.container.querySelector("#scene-current");
        this.nextBtn = this.container.querySelector("#btn-next");
        this.prevBtn = this.container.querySelector("#btn-prev");

        this.nextBtn.addEventListener("click", () => this._nextScene());
        this.prevBtn.addEventListener("click", () => this._prevScene());
    }

    showUI() {
        this.container.classList.remove("hide");
        this.container.classList.add("show");
        this.show = true;
    }

    hide() {
        this.container.classList.remove("show");
        this.container.classList.add("hide");
        this.show = false;
    }

    toggle(SceneManager) {
        if (this.show) {
            this.hide();
        } else {
            this.showUI();
            if (SceneManager) {
                this._updateSceneName(SceneManager.getCurrentScene().name);
            }
        }
    }

    _updateSceneName(name) {
        this.currentSceneEl.textContent = name;
    }

    _nextScene() {
        // This will be called from SceneManager
    }

    _prevScene() {
        // This will be called from SceneManager
    }

    /**
     * Sync with SceneManager.
     * @param {SceneManager} manager
     */
    sync(manager) {
        this._updateSceneName(manager.getCurrentScene().name);
        this.nextBtn.onclick = () => {
            manager.switchNext();
            this._updateSceneName(manager.getCurrentScene().name);
        };
        this.prevBtn.onclick = () => {
            manager.switchPrev();
            this._updateSceneName(manager.getCurrentScene().name);
        };
    }
}
