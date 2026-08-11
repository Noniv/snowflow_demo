/**
 * Performance Automation System
 *
 * Controls choreography, camera movements, and timing for automated shows.
 */

import { Vector3, Quaternion } from "@babylonjs/core/Maths/math";
import { S } from "../core/settings.js";

// ------------------------------------------------------------------ Show Choreography

/**
 * A single choreographed action at a specific time.
 * @typedef {{
 *   time: number,
 *   type: string,
 *   args: any[]
 * }} ChoreographyStep
 */

/**
 * A complete choreographed sequence.
 */
export class PerformanceSequence {
    constructor(name) {
        this.name = name;
        this.steps = [];
        this.duration = 0;
    }

    /**
     * Add a character action at a specific time.
     * @param {number} time Seconds from start
     * @param {number} charIndex Character index
     * @param {'spin'|'jump'|'wave'|'bow'|'cast'} action
     */
    addCharacterAction(time, charIndex, action) {
        this.steps.push({
            time: time,
            type: "characterAction",
            charIndex: charIndex,
            action: action
        });
        this.duration = Math.max(this.duration, time + 2);
    }

    /**
     * Add a camera movement.
     * @param {number} time
     * @param {number} duration
     * @param {Vector3} targetPosition
     * @param {number} duration
     */
    addCameraMove(time, duration, targetPosition, lookAt) {
        this.steps.push({
            time: time,
            type: "cameraMove",
            duration: duration,
            targetPosition: targetPosition,
            lookAt: lookAt
        });
        this.duration = Math.max(this.duration, time + duration);
    }

    /**
     * Add a lighting change.
     * @param {number} time
     * @param {number} sunAzimuth
     * @param {number} sunElevation
     * @param {number} duration
     */
    addLightingChange(time, sunAzimuth, sunElevation, duration) {
        this.steps.push({
            time: time,
            type: "lightingChange",
            sunAzimuth: sunAzimuth,
            sunElevation: sunElevation,
            duration: duration
        });
        this.duration = Math.max(this.duration, time + duration);
    }

    /**
     * Add a spell casting sequence.
     * @param {number} time
     * @param {number[]} charIndices Which characters cast
     * @param {1|2|3|4|5} spellType Which spell
     */
    addSpellSequence(time, charIndices, spellType) {
        this.steps.push({
            time: time,
            type: "spellSequence",
            charIndices: charIndices,
            spellType: spellType
        });
        this.duration = Math.max(this.duration, time + 3);
    }

    /**
     * Sort steps by time.
     */
    finalize() {
        this.steps.sort((a, b) => a.time - b.time);
    }
}

// ------------------------------------------------------------------ Show Library

/** Create a demonstration show */
export function createDemonstrationShow() {
    const show = new PerformanceSequence("Demonstration");

    // Opening - characters appear and pose
    for (let i = 0; i < 5; i++) {
        show.addCharacterAction(0.5 + i * 0.3, i, "bow");
    }

    // Demonstrate movement
    show.addCharacterAction(2, 0, "spin");
    show.addCharacterAction(2.5, 1, "spin");
    show.addCharacterAction(3, 2, "spin");

    // Demonstrate spells
    show.addSpellSequence(4, [0], 1); // Sweep
    show.addSpellSequence(4.5, [1], 3); // Bloom
    show.addSpellSequence(5, [2], 4); // Crystallize

    // Group performance
    for (let i = 0; i < 5; i++) {
        show.addCharacterAction(6 + i * 0.2, i, "wave");
    }

    // Final pose
    show.addCharacterAction(8, 0, "bow");

    show.finalize();
    return show;
}

/** Create a combat simulation */
export function createCombatShow() {
    const show = new PerformanceSequence("Combat");

    // Two teams facing off
    for (let i = 0; i < 3; i++) {
        show.addCharacterAction(0, i, "bow");
        show.addCharacterAction(0.5, i + 3, "bow");
    }

    // First clash
    show.addSpellSequence(1.5, [0, 3], 1); // Sweep on both sides
    show.addCharacterAction(2, 1, "spin");
    show.addCharacterAction(2.1, 4, "spin");

    // Spell barrage
    for (let i = 0; i < 3; i++) {
        show.addSpellSequence(3 + i * 0.8, [i], i + 3); // Cast spells 3, 4, 5
        show.addSpellSequence(3.4 + i * 0.8, [i + 3], 2); // Ribbon spell
    }

    // Climax - all out spell fight
    for (let i = 0; i < 6; i++) {
        show.addCharacterAction(6, i, "jump");
    }
    show.addSpellSequence(6, [0, 1, 2, 3, 4, 5], 5); // All cast Vortex

    // Victory poses
    show.addCharacterAction(9, 0, "bow");
    show.addCharacterAction(9.2, 1, "bow");

    show.finalize();
    return show;
}

/** Create a ceremonial show */
export function createCeremonialShow() {
    const show = new PerformanceSequence("Ceremonial");

    // Formation - characters gather in circle
    for (let i = 0; i < 8; i++) {
        show.addCharacterAction(0.2 * i, i, "bow");
    }

    // Slow dance
    show.addCharacterAction(2, 0, "wave");
    for (let i = 1; i < 8; i++) {
        show.addCharacterAction(2 + i * 0.25, i, "wave");
    }

    // Magic display
    show.addSpellSequence(5, [0, 1, 2, 3], 4); // Crystallize
    show.addSpellSequence(7, [4, 5, 6, 7], 4);

    // Final pose
    show.addCharacterAction(10, 0, "bow");
    for (let i = 1; i < 8; i++) {
        show.addCharacterAction(10 + i * 0.1, i, "bow");
    }

    show.finalize();
    return show;
}

// ------------------------------------------------------------------ Automation Engine

/**
 * The automation engine that runs choreographed shows.
 */
export class AutomationEngine {
    /**
     * @param {import("@babylonjs/core/scene").Scene} scene
     * @param {import("../core/camera.js").CameraRig} rig
     * @param {import("./characterManager.js").CharacterManager} charManager
     * @param {import("../spells/spellSystem.js").SpellSystem} spells
     */
    constructor(scene, rig, charManager, spells) {
        this.scene = scene;
        this.rig = rig;
        this.charManager = charManager;
        this.spells = spells;

        this.currentShow = null;
        this.showStartTime = 0;
        this.isPlaying = false;
        this.paused = false;

        this.cameraStartPos = new Vector3();
        this.cameraEndPos = new Vector3();
        this.cameraLookAt = new Vector3();
        this.cameraMoveProgress = 0;
        this.cameraMoveDuration = 0;

        this._setupInput();
    }

    /**
     * Start playing a show.
     * @param {PerformanceSequence} show
     */
    startShow(show) {
        this.currentShow = show;
        this.showStartTime = performance.now() / 1000;
        this.isPlaying = true;
        this.paused = false;

        // Reset character states
        for (const char of this.charManager.characters) {
            char.autoControl = true;
            char._setState("idle");
        }

        // Save camera position if needed
        this.cameraStartPos.copyFrom(this.rig.camera.position);

        console.log(`Starting show: ${show.name} (${show.duration}s)`);
    }

    /**
     * Pause/resume the current show.
     */
    togglePause() {
        this.paused = !this.paused;
    }

    /**
     * Stop the current show.
     */
    stopShow() {
        this.isPlaying = false;
        this.currentShow = null;
        this.charManager.setMode("free");
    }

    /**
     * Update the automation engine.
     * @param {number} dt
     */
    update(dt) {
        if (!this.isPlaying || this.paused) return;

        const now = performance.now() / 1000;
        let elapsed = now - this.showStartTime;

        // Check for show end
        if (elapsed > this.currentShow.duration) {
            // Show completed - loop
            this.showStartTime = now;
            elapsed = 0;
            console.log(`Show loop: ${this.currentShow.name}`);
        }

        // Process choreography steps
        for (const step of this.currentShow.steps) {
            if (elapsed >= step.time && elapsed < step.time + 0.1) {
                this._executeStep(step);
            }
        }

        // Handle camera movement
        if (this.cameraMoveDuration > 0) {
            this.cameraMoveProgress += dt / this.cameraMoveDuration;
            if (this.cameraMoveProgress >= 1) {
                this.cameraMoveProgress = 0;
                this.cameraMoveDuration = 0;
            } else {
                // Interpolate position
                const t = this.cameraMoveProgress;
                this.rig.camera.position.x =
                    this.cameraStartPos.x + (this.cameraEndPos.x - this.cameraStartPos.x) * t;
                this.rig.camera.position.z =
                    this.cameraStartPos.z + (this.cameraEndPos.z - this.cameraStartPos.z) * t;
            }
        }
    }

    _executeStep(step) {
        switch (step.type) {
            case "characterAction":
                this.charManager.performAction(step.charIndex, step.action);
                break;

            case "cameraMove":
                this.cameraMoveDuration = step.duration;
                this.cameraStartPos.copyFrom(this.rig.camera.position);
                this.cameraEndPos.copyFrom(step.targetPosition);
                this.cameraMoveProgress = 0;
                break;

            case "lightingChange":
                this._changeLighting(step.sunAzimuth, step.sunElevation, step.duration);
                break;

            case "spellSequence":
                this._castSpells(step.charIndices, step.spellType);
                break;
        }
    }

    _changeLighting(azimuth, elevation, duration) {
        const startTime = performance.now() / 1000;

        const originalAzimuth = S.sunAzimuth;
        const originalElevation = S.sunElevation;

        // Interpolation will be handled by the main render loop
        this.lightingInterpolation = {
            startTime: startTime,
            duration: duration,
            startAzimuth: originalAzimuth,
            endAzimuth: azimuth,
            startElevation: originalElevation,
            endElevation: elevation
        };
    }

    _castSpells(charIndices, spellType) {
        // Make characters cast spells
        for (const idx of charIndices) {
            const char = this.charManager.getCharacter(idx);
            if (char) {
                // The spell system is accessed via the main spellSystem
                // In a real implementation, you'd want a reference to the spell system
                console.log(`Character ${idx} casting spell ${spellType}`);
            }
        }
    }

    /**
     * Apply lighting interpolation if active.
     * @param {number} dt
     */
    updateLighting(dt) {
        if (!this.lightingInterpolation) return;

        const now = performance.now() / 1000;
        const elapsed = now - this.lightingInterpolation.startTime;
        const t = Math.min(elapsed / this.lightingInterpolation.duration, 1);

        if (t >= 1) {
            S.sunAzimuth = this.lightingInterpolation.endAzimuth;
            S.sunElevation = this.lightingInterpolation.endElevation;
            this.lightingInterpolation = null;
        } else {
            S.sunAzimuth = this.lightingInterpolation.startAzimuth +
                (this.lightingInterpolation.endAzimuth - this.lightingInterpolation.startAzimuth) * t;
            S.sunElevation = this.lightingInterpolation.startElevation +
                (this.lightingInterpolation.endElevation - this.lightingInterpolation.startElevation) * t;
        }
    }

    _setupInput() {
        // Keyboard shortcuts for demo control
        const handleKeyDown = (e) => {
            if (!this.isPlaying) return;

            switch (e.key) {
                case " ":
                    e.preventDefault();
                    this.togglePause();
                    console.log(this.paused ? "Paused" : "Resumed");
                    break;
                case "Escape":
                    this.stopShow();
                    console.log("Show stopped");
                    break;
                case "ArrowLeft":
                    this._changeCameraLook(-1);
                    break;
                case "ArrowRight":
                    this._changeCameraLook(1);
                    break;
            }
        };

        window.addEventListener("keydown", handleKeyDown);
    }

    _changeCameraLook(direction) {
        // Rotate camera around the center
        const radius = 20;
        const currentAngle = Math.atan2(this.rig.camera.position.z, this.rig.camera.position.x);
        const newAngle = currentAngle + direction * 0.5;

        this.cameraMoveDuration = 1;
        this.cameraStartPos.copyFrom(this.rig.camera.position);
        this.cameraEndPos.set(
            Math.cos(newAngle) * radius,
            this.rig.camera.position.y,
            Math.sin(newAngle) * radius
        );
        this.cameraMoveProgress = 0;
    }
}
