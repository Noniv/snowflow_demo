/**
 * Show Selector UI
 *
 * Provides a user interface for selecting and controlling automated performances.
 */

import { S } from "../core/settings.js";

const CSS = `
#show-selector {
  position: fixed;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 90;
  display: flex;
  gap: 12px;
  padding: 12px 16px;
  background: rgba(8, 12, 19, 0.85);
  backdrop-filter: blur(18px);
  border-radius: 12px;
  border: 1px solid rgba(143, 196, 232, 0.2);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
}

#show-selector.show {
  display: flex;
}

#show-selector.hide {
  display: none;
}

.show-btn {
  padding: 8px 16px;
  background: rgba(143, 196, 232, 0.1);
  border: 1px solid rgba(143, 196, 232, 0.3);
  border-radius: 6px;
  color: #e6eff8;
  font: 11px/1 ui-monospace, "SF Mono", "Cascadia Mono", monospace;
  cursor: pointer;
  transition: all 140ms ease;
  letter-spacing: 0.1em;
}

.show-btn:hover {
  background: rgba(143, 196, 232, 0.2);
  border-color: rgba(143, 196, 232, 0.5);
}

.show-btn.active {
  background: rgba(143, 196, 232, 0.3);
  border-color: rgba(143, 196, 232, 0.7);
  box-shadow: 0 0 12px rgba(143, 196, 232, 0.3);
}

.show-btn .label {
  display: block;
  font-size: 10px;
  color: #8fa3b8;
  margin-top: 2px;
  font-weight: normal;
}

.show-controls {
  display: flex;
  gap: 8px;
  align-items: center;
  border-left: 1px solid rgba(143, 196, 232, 0.2);
  padding-left: 16px;
}

.control-btn {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(143, 196, 232, 0.1);
  border: 1px solid rgba(143, 196, 232, 0.3);
  border-radius: 6px;
  color: #e6eff8;
  cursor: pointer;
  font-size: 16px;
  transition: all 140ms ease;
}

.control-btn:hover {
  background: rgba(143, 196, 232, 0.2);
}

.control-btn:active {
  transform: scale(0.95);
}

.control-btn.active {
  background: rgba(143, 196, 232, 0.3);
  border-color: rgba(143, 196, 232, 0.5);
}

#show-status {
  display: flex;
  flex-direction: column;
  min-width: 120px;
  border-left: 1px solid rgba(143, 196, 232, 0.2);
  padding-left: 16px;
}

#show-name {
  font-size: 10px;
  color: #8fa3b8;
  text-transform: uppercase;
  letter-spacing: 0.15em;
}

#show-timer {
  font-size: 12px;
  color: #e6eff8;
  font-variant-numeric: tabular-nums;
}

#show-progress {
  width: 100%;
  height: 4px;
  margin-top: 4px;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 2px;
  overflow: hidden;
}

#show-progress-bar {
  height: 100%;
  width: 0%;
  background: linear-gradient(90deg, #8fc4e8, #eaf4ff);
  border-radius: 2px;
  transition: width 100ms linear;
}

.show-info {
  display: flex;
  gap: 8px;
}

.show-char {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: rgba(143, 196, 232, 0.3);
  border: 1px solid rgba(143, 196, 232, 0.5);
}

.show-char.active {
  background: #8fc4e8;
  box-shadow: 0 0 8px rgba(143, 196, 232, 0.6);
}
`;

// ------------------------------------------------------------------ Show Selector UI

export class ShowSelectorUI {
    constructor() {
        this.container = null;
        this.showNameEl = null;
        this.timerEl = null;
        this.progressBar = null;
        this.charDots = [];

        this.isPlaying = false;
        this.isPaused = false;
        this.currentShow = null;
        this.startTime = 0;
        this.pausedAt = 0;
        this.totalPausedTime = 0;

        this._init();
    }

    _init() {
        // Create container
        this.container = document.createElement("div");
        this.container.id = "show-selector";
        this.container.className = "hide";
        this.container.innerHTML = `
            <div class="show-buttons">
                <button class="show-btn active" data-show="demonstration">
                    Demonstration
                    <span class="label">Character performance</span>
                </button>
                <button class="show-btn" data-show="combat">
                    Combat
                    <span class="label">AI battle simulation</span>
                </button>
                <button class="show-btn" data-show="ceremonial">
                    Ceremonial
                    <span class="label">Group ceremony</span>
                </button>
                <button class="show-btn" data-show="free">
                    Free
                    <span class="label">Free movement</span>
                </button>
            </div>
            <div class="show-controls">
                <button class="control-btn" id="btn-play-pause" title="Play/Pause">
                    ▶
                </button>
                <button class="control-btn" id="btn-stop" title="Stop">
                    ■
                </button>
                <button class="control-btn" id="btn-restart" title="Restart">
                    ↺
                </button>
            </div>
            <div class="show-info">
                <div class="show-char" title="Character 1"></div>
                <div class="show-char" title="Character 2"></div>
                <div class="show-char" title="Character 3"></div>
                <div class="show-char" title="Character 4"></div>
                <div class="show-char" title="Character 5"></div>
            </div>
            <div class="show-status">
                <div id="show-name">Ready</div>
                <div id="show-timer">00:00</div>
                <div id="show-progress">
                    <div class="show-progress-bar" id="show-progress-bar"></div>
                </div>
            </div>
        `;

        // Add CSS
        const style = document.createElement("style");
        style.textContent = CSS;
        document.head.appendChild(style);

        document.body.appendChild(this.container);

        // Cache elements
        this.showNameEl = this.container.querySelector("#show-name");
        this.timerEl = this.container.querySelector("#show-timer");
        this.progressBar = this.container.querySelector("#show-progress-bar");
        this.charDots = Array.from(this.container.querySelectorAll(".show-char"));

        // Setup event listeners
        this.container.querySelectorAll(".show-btn").forEach(btn => {
            btn.addEventListener("click", (e) => {
                this.container.querySelectorAll(".show-btn").forEach(b => b.classList.remove("active"));
                e.currentTarget.classList.add("active");
                this._selectShow(e.currentTarget.dataset.show);
            });
        });

        this.container.querySelector("#btn-play-pause").addEventListener("click", () => this._togglePlayPause());
        this.container.querySelector("#btn-stop").addEventListener("click", () => this._stopShow());
        this.container.querySelector("#btn-restart").addEventListener("click", () => this._restartShow());

        // Keyboard shortcuts
        window.addEventListener("keydown", (e) => this._handleKey(e));

        this.hide();
    }

    show() {
        this.container.classList.remove("hide");
        this.container.classList.add("show");
    }

    hide() {
        this.container.classList.remove("show");
        this.container.classList.add("hide");
    }

    toggle() {
        if (this.container.classList.contains("show")) {
            this.hide();
        } else {
            this.show();
        }
    }

    _selectShow(showName) {
        this.currentShow = showName;

        // Update character dots
        const numChars = showName === "free" ? 8 : 5;
        for (let i = 0; i < this.charDots.length; i++) {
            if (i < numChars) {
                this.charDots[i].classList.add("active");
                this.charDots[i].title = `Character ${i + 1}`;
            } else {
                this.charDots[i].classList.remove("active");
                this.charDots[i].title = "";
            }
        }
    }

    _togglePlayPause() {
        this.isPaused = !this.isPaused;
        const btn = this.container.querySelector("#btn-play-pause");

        if (this.isPaused) {
            btn.textContent = "▶";
            this.pausedAt = Date.now();
            this.showNameEl.textContent = "Paused";
        } else {
            btn.textContent = "❚❚";
            this.totalPausedTime += Date.now() - this.pausedAt;
        }
    }

    _stopShow() {
        this.isPlaying = false;
        this.showNameEl.textContent = "Ready";
        this.timerEl.textContent = "00:00";
        this.progressBar.style.width = "0%";
        this.charDots.forEach(dot => dot.classList.remove("active"));
    }

    _restartShow() {
        this._stopShow();
        this._startShow();
    }

    _startShow() {
        if (!this.currentShow) return;

        this.isPlaying = true;
        this.isPaused = false;
        this.startTime = Date.now();
        this.totalPausedTime = 0;
        this.pausedAt = 0;

        const btn = this.container.querySelector("#btn-play-pause");
        btn.textContent = "❚❚";

        // Update UI based on show type
        const showNames = {
            demonstration: "Character Demonstration",
            combat: "AI Combat Simulation",
            ceremonial: "Ceremonial Performance",
            free: "Free Movement"
        };
        this.showNameEl.textContent = showNames[this.currentShow] || this.currentShow;
    }

    _handleKey(e) {
        if (!this.container.classList.contains("show")) return;

        switch (e.key) {
            case " ":
                this._togglePlayPause();
                break;
            case "Escape":
                this._stopShow();
                break;
            case "Enter":
                this._restartShow();
                break;
        }
    }

    /**
     * Update the UI with current show progress.
     * @param {number} elapsed Total elapsed time in seconds
     * @param {number} totalDuration Total duration in seconds
     */
    updateProgress(elapsed, totalDuration) {
        if (!this.isPlaying || this.isPaused) return;

        const elapsedStr = this._formatTime(elapsed);
        const totalStr = this._formatTime(totalDuration);
        this.timerEl.textContent = `${elapsedStr} / ${totalStr}`;

        const progress = Math.min((elapsed / totalDuration) * 100, 100);
        this.progressBar.style.width = `${progress}%`;
    }

    _formatTime(seconds) {
        const m = Math.floor(seconds / 60);
        const s = Math.floor(seconds % 60);
        return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
    }

    /**
     * Set active character for visualization.
     * @param {number} index Character index (0-4)
     */
    setActiveCharacter(index) {
        if (index < 0 || index >= this.charDots.length) return;
        for (let i = 0; i < this.charDots.length; i++) {
            if (i === index) {
                this.charDots[i].classList.add("active");
            } else if (this.charDots[i].classList.contains("active")) {
                this.charDots[i].classList.remove("active");
            }
        }
    }
}
