/**
 * Character Manager - Handles multiple autonomous characters for performance.
 *
 * Manages a team of autonomous characters that can perform synchronized
 * choreography, combat simulations, or interactive demonstrations.
 */

import { Vector3, Quaternion } from "@babylonjs/core/Maths/math";
import { expDamp } from "../core/camera.js";
import { input } from "../core/input.js";
import { S } from "../core/settings.js";
import { CharacterController, angleDelta, angleDamp } from "../character/controller.js";

// ------------------------------------------------------------------ helpers

const _tmpV = new Vector3();
const _tmpQ = new Quaternion();
const _fwd = new Vector3();
const _right = new Vector3();

// ------------------------------------------------------------------ AI Behavior States

/**
 * @typedef {'idle'|'wander'|'perform'|'combat'|'spectator'} CharacterState
 */

/**
 * A single autonomous character in the performance.
 */
export class PerformanceCharacter {
    /**
     * @param {import("@babylonjs/core/scene").Scene} scene
     * @param {import("../terrain/terrain.js").Terrain} terrain
     * @param {import("../render/sky.js").Sky} sky
     * @param {import("../render/shadows.js").ShadowSystem} shadows
     */
    constructor(scene, terrain, sky, shadows, id) {
        this.id = id;
        this.terrain = terrain;
        this.sky = sky;
        this.shadows = shadows;

        // Create a controller for this character
        this.controller = new CharacterController(terrain);
        this.controller.position.set(
            (Math.random() - 0.5) * 20,
            0,
            (Math.random() - 0.5) * 20
        );
        this.controller.position.y = this.terrain.heightAt(
            this.controller.position.x,
            this.controller.position.z
        );

        // Performance state
        this.state = "idle";
        this.targetPos = new Vector3();
        this.targetFacing = 0;
        this.stateTime = 0;

        // Animation properties
        this.performOffset = 0;
        this.performAmplitude = 0.3;
        this.performSpeed = 2.0;

        // Combat properties
        this.target = null;
        this.combatCooldown = 0;
        this.range = 5.0;

        // Movement properties
        this.maxSpeed = 2.5;
        this.turnSpeed = 4.0;

        // Set to not be controlled by player input
        this.autoControl = true;
    }

    /**
     * Update this character's AI and movement.
     * @param {number} dt
     * @param {PerformanceCharacter[]} otherCharacters
     */
    update(dt, otherCharacters) {
        if (!this.autoControl) {
            // Let player input control this one
            return;
        }

        const h = Math.min(dt, 1 / 30);

        // Update state timers
        this.stateTime += h;

        // State machine
        switch (this.state) {
            case "idle":
                this._updateIdle(h);
                break;
            case "wander":
                this._updateWander(h);
                break;
            case "perform":
                this._updatePerform(h);
                break;
            case "combat":
                this._updateCombat(h, otherCharacters);
                break;
            case "spectator":
                this._updateSpectator(h, otherCharacters);
                break;
        }

        // Apply movement to controller
        this._applyMovement(h);

        // Keep track of facing direction
        if (this.controller.speed > 0.1) {
            this.targetFacing = Math.atan2(this.controller.velocity.x, this.controller.velocity.z);
            this.controller.facing = angleDamp(this.controller.facing, this.targetFacing, this.turnSpeed, h);
        }

        // Update ground position
        this.controller.groundY = this.terrain.heightAt(
            this.controller.position.x,
            this.controller.position.z
        );
        this.controller.position.y = this.controller.groundY;

        // Reset per-frame flags
        this.controller.footfall = false;
        this.controller.stepping = this.state !== "spectator";
    }

    _updateIdle(h) {
        // Small idle animations
        this.performOffset += h * this.performSpeed;
        this.controller.position.y += Math.sin(this.performOffset) * this.performAmplitude * 0.1;

        // Transition to wander after a while
        if (this.stateTime > 3 + Math.random() * 5) {
            this._setState("wander");
        }
    }

    _updateWander(h) {
        // Pick a random direction occasionally
        if (Math.random() < 0.02) {
            const angle = Math.random() * Math.PI * 2;
            this.targetPos.set(
                this.controller.position.x + Math.cos(angle) * 10,
                0,
                this.controller.position.z + Math.sin(angle) * 10
            );
        }

        // Move toward target
        if (this.stateTime > 5 || this.targetPos.distanceTo(this.controller.position) < 2) {
            this._setState("idle");
            return;
        }

        const dx = this.targetPos.x - this.controller.position.x;
        const dz = this.targetPos.z - this.controller.position.z;
        const dist = Math.hypot(dx, dz);

        if (dist > 0.5) {
            this.controller.velocity.x += (dx / dist) * this.maxSpeed * h;
            this.controller.velocity.z += (dz / dist) * this.maxSpeed * h;
        }

        // Apply some friction
        this.controller.velocity.x *= 0.9;
        this.controller.velocity.z *= 0.9;
    }

    _updatePerform(h) {
        // Perform synchronized choreography
        this.performOffset += h * this.performSpeed;
        const phase = this.performOffset;

        // Create wave-like motion
        this.performAmplitude = 0.4 + 0.2 * Math.sin(phase * 0.5);

        // Spin slowly
        this.controller.facing += h * 0.5;

        // Small hop motion
        this.controller.position.y += Math.sin(phase * 2) * 0.05;

        // Transition back to idle
        if (this.stateTime > 8) {
            this._setState("idle");
        }
    }

    _updateCombat(h, otherCharacters) {
        // Find nearest enemy
        let nearest = null;
        let nearestDist = Infinity;

        for (const other of otherCharacters) {
            if (other !== this && other.controller !== this.controller) {
                const dist = other.controller.position.distanceTo(this.controller.position);
                if (dist < nearestDist) {
                    nearest = other;
                    nearestDist = dist;
                }
            }
        }

        this.target = nearest;

        if (nearest) {
            // Face the target
            const dx = nearest.controller.position.x - this.controller.position.x;
            const dz = nearest.controller.position.z - this.controller.position.z;
            const targetAngle = Math.atan2(dx, dz);

            this.controller.facing = angleDamp(this.controller.facing, targetAngle, this.turnSpeed * 2, h);

            if (nearestDist > this.range) {
                // Move toward target
                this.controller.velocity.x += (dx / nearestDist) * this.maxSpeed * 0.8 * h;
                this.controller.velocity.z += (dz / nearestDist) * this.maxSpeed * 0.8 * h;
                this.controller.velocity.x *= 0.95;
                this.controller.velocity.z *= 0.95;
            } else {
                // In range - perform attack animation
                this.combatCooldown -= h;
                if (this.combatCooldown <= 0) {
                    // Attack!
                    this.combatCooldown = 1.5;
                    this.performOffset = 0;
                }
            }
        } else {
            // No enemies - switch to wander
            this._setState("wander");
        }
    }

    _updateSpectator(h, otherCharacters) {
        // Watch the action - look at the center of all characters
        let centerX = 0, centerZ = 0;
        for (const other of otherCharacters) {
            centerX += other.controller.position.x;
            centerZ += other.controller.position.z;
        }
        centerX /= otherCharacters.length;
        centerZ /= otherCharacters.length;

        const dx = centerX - this.controller.position.x;
        const dz = centerZ - this.controller.position.z;
        this.targetFacing = Math.atan2(dx, dz);
        this.controller.facing = angleDamp(this.controller.facing, this.targetFacing, this.turnSpeed * 0.5, h);

        // Slow rotation to take in the scene
        this.controller.facing += h * 0.2;
    }

    _applyMovement(h) {
        // Integrate position
        this.controller.position.x += this.controller.velocity.x * h;
        this.controller.position.z += this.controller.velocity.z * h;

        // Speed limiting
        const speed = Math.hypot(this.controller.velocity.x, this.controller.velocity.z);
        if (speed > this.maxSpeed) {
            const scale = this.maxSpeed / speed;
            this.controller.velocity.x *= scale;
            this.controller.velocity.z *= scale;
        }

        // Update controller's speed tracking
        this.controller.speed = speed;
        this.controller.speed01 = Math.min(speed / 19.5, 1);
    }

    _setState(newState) {
        this.state = newState;
        this.stateTime = 0;
        this.performOffset = 0;

        // Clear velocity when changing states
        this.controller.velocity.x = 0;
        this.controller.velocity.z = 0;
    }

    /**
     * Trigger a specific performance action.
     * @param {'spin'|'jump'|'wave'|'bow'} action
     */
    performAction(action) {
        this.state = "perform";
        this.stateTime = 0;

        switch (action) {
            case "spin":
                this.performSpeed = 6.0;
                this.performAmplitude = 0.2;
                break;
            case "jump":
                this.performSpeed = 4.0;
                this.performAmplitude = 0.6;
                break;
            case "wave":
                this.performSpeed = 3.0;
                this.performAmplitude = 0.25;
                break;
            case "bow":
                this.performSpeed = 1.5;
                this.performAmplitude = 0.3;
                break;
        }
    }
}

/**
 * Manages a team of performance characters.
 */
export class CharacterManager {
    /**
     * @param {import("@babylonjs/core/scene").Scene} scene
     * @param {import("../terrain/terrain.js").Terrain} terrain
     * @param {import("../render/sky.js").Sky} sky
     * @param {import("../render/shadows.js").ShadowSystem} shadows
     */
    constructor(scene, terrain, sky, shadows) {
        this.scene = scene;
        this.terrain = terrain;
        this.sky = sky;
        this.shadows = shadows;

        this.characters = [];
        this.mode = "demonstration"; // 'demonstration', 'combat', 'spectator', 'free'
        this.autoRotateCamera = false;
        this.cameraTargetIndex = 0;
    }

    /**
     * Initialize the character team.
     * @param {number} count Number of characters to create
     */
    initialize(count) {
        this.characters = [];

        for (let i = 0; i < count; i++) {
            const char = new PerformanceCharacter(this.scene, this.terrain, this.sky, this.shadows, i);
            this.characters.push(char);
        }
    }

    /**
     * Update all characters.
     * @param {number} dt
     */
    update(dt) {
        const h = Math.min(dt, 1 / 30);

        // Mode-specific behavior
        switch (this.mode) {
            case "demonstration":
                this._updateDemonstration(h);
                break;
            case "combat":
                this._updateCombatMode(h);
                break;
            case "spectator":
                this._updateSpectatorMode(h);
                break;
            case "free":
                // Each character acts independently
                for (const char of this.characters) {
                    if (char.autoControl) {
                        char.update(dt, this.characters);
                    }
                }
                break;
        }

        // Update camera target for auto-rotation
        if (this.autoRotateCamera && this.characters.length > 0) {
            const target = this.characters[this.cameraTargetIndex].controller.position;
            this.scene.activeCamera.position.x = target.x;
            this.scene.activeCamera.position.z = target.z;
        }
    }

    _updateDemonstration(h) {
        // Coordinated demonstration
        const time = this.characters[0]?.stateTime || 0;

        // Synchronize performance state
        for (let i = 0; i < this.characters.length; i++) {
            const char = this.characters[i];

            // Start in idle
            if (char.state === "idle" && time > 2) {
                char._setState("perform");
                char.performOffset = (i / this.characters.length) * Math.PI;
            }

            // Update
            char.update(h, this.characters);

            // Keep them in a loose formation
            const formationRadius = 8;
            const angle = (i / this.characters.length) * Math.PI * 2;
            const centerX = 0;
            const centerZ = 0;

            // Apply gentle attraction to formation position
            const targetX = centerX + Math.cos(angle) * formationRadius;
            const targetZ = centerZ + Math.sin(angle) * formationRadius;

            const dx = targetX - char.controller.position.x;
            const dz = targetZ - char.controller.position.z;

            char.controller.velocity.x += dx * 0.5 * h;
            char.controller.velocity.z += dz * 0.5 * h;
            char.controller.velocity.x *= 0.92;
            char.controller.velocity.z *= 0.92;
        }
    }

    _updateCombatMode(h) {
        // Combat simulation
        // Pair up characters and make them fight
        const pairs = Math.floor(this.characters.length / 2);

        for (let i = 0; i < pairs; i++) {
            const char1 = this.characters[i * 2];
            const char2 = this.characters[i * 2 + 1];

            char1.state = "combat";
            char2.state = "combat";
            char1.target = char2;
            char2.target = char1;
        }

        for (const char of this.characters) {
            char.update(h, this.characters);
        }
    }

    _updateSpectatorMode(h) {
        // One character performs while others watch
        if (this.characters.length > 0) {
            const performer = this.characters[0];
            performer.state = "perform";
            performer.performSpeed = 3.0 + Math.sin(performance.now() / 1000) * 1.5;
            performer.update(h, this.characters);

            // Others watch
            for (let i = 1; i < this.characters.length; i++) {
                this.characters[i].state = "spectator";
                this.characters[i].update(h, this.characters);
            }
        }
    }

    /**
     * Change the performance mode.
     * @param {'demonstration'|'combat'|'spectator'|'free'} newMode
     */
    setMode(newMode) {
        this.mode = newMode;
        for (const char of this.characters) {
            char._setState("idle");
        }
    }

    /**
     * Get the character at a specific index.
     * @param {number} index
     */
    getCharacter(index) {
        return this.characters[index % this.characters.length];
    }

    /**
     * Trigger an action on a specific character.
     * @param {number} index
     * @param {'spin'|'jump'|'wave'|'bow'} action
     */
    performAction(index, action) {
        const char = this.getCharacter(index);
        if (char) {
            char.performAction(action);
            char.autoControl = true;
        }
    }

    /**
     * Move a character to a specific position.
     * @param {number} index
     * @param {number} x
     * @param {number} z
     */
    setPosition(index, x, z) {
        const char = this.getCharacter(index);
        if (char) {
            char.controller.position.set(x, 0, z);
            char.controller.position.y = this.terrain.heightAt(x, z);
            char.autoControl = false;
        }
    }

    /**
     * Dispose all characters and their resources.
     */
    dispose() {
        for (const char of this.characters) {
            // Note: CharacterController doesn't have a dispose method in the current codebase
            // The actual Character (figure) would need to be disposed if separate
        }
        this.characters = [];
    }
}
