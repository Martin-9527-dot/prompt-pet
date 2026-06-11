// src/renderer/pet/state-machine.js
class StateMachine {
  constructor(spriteEngine) {
    this.engine = spriteEngine;
    this.idleTimer = null;
    this.walkTimer = null;
    this.sleepTimer = null;
    this.isInteracting = false;
  }

  start() {
    this.engine.setState('idle');
    this.scheduleSleep();
    this.scheduleWalk();
  }

  onUserInteraction() {
    this.isInteracting = true;
    this.engine.setState('think');
    clearTimeout(this.sleepTimer);
    clearTimeout(this.walkTimer);
  }

  onInteractionEnd() {
    this.isInteracting = false;
    this.engine.setState('idle');
    this.scheduleSleep();
    this.scheduleWalk();
  }

  onOptimizeStart() {
    this.engine.setState('think');
  }

  onOptimizeDone() {
    this.engine.setState('celebrate');
    setTimeout(() => {
      this.engine.setState('idle');
      this.scheduleSleep();
      this.scheduleWalk();
    }, 2000);
  }

  scheduleSleep() {
    clearTimeout(this.sleepTimer);
    this.sleepTimer = setTimeout(() => {
      if (!this.isInteracting) {
        this.engine.setState('sleep');
      }
    }, 5 * 60 * 1000);
  }

  // 触发 CC 事件（外部调用）
  onCcEvent(eventState, duration) {
    this.isInteracting = true;
    clearTimeout(this.sleepTimer);
    clearTimeout(this.walkTimer);
    this.engine.setState(eventState);
    setTimeout(() => {
      this.engine.setState('idle');
      this.isInteracting = false;
      this.scheduleSleep();
      this.scheduleWalk();
    }, duration || 2500);
  }

  scheduleWalk() {
    clearTimeout(this.walkTimer);
    this.walkTimer = setTimeout(() => {
      if (!this.isInteracting && this.engine.getState() === 'idle') {
        // 随机行为：30%打坐，20%跑步，15%挥手，35%散步
        const r = Math.random();
        if (r < 0.3) {
          this.engine.setState('meditate');
          setTimeout(() => { if (this.engine.getState() === 'meditate') { this.engine.setState('idle'); this.scheduleWalk(); } }, 4000 + Math.random() * 3000);
        } else if (r < 0.5) {
          this.engine.setState('running');
          setTimeout(() => { if (this.engine.getState() === 'running') { this.engine.setState('idle'); this.scheduleWalk(); } }, 2000 + Math.random() * 2000);
        } else if (r < 0.65) {
          this.engine.setState('waving');
          setTimeout(() => { if (this.engine.getState() === 'waving') { this.engine.setState('idle'); this.scheduleWalk(); } }, 1500 + Math.random() * 1500);
        } else {
          this.engine.setState('walk');
          setTimeout(() => { if (this.engine.getState() === 'walk') { this.engine.setState('idle'); this.scheduleWalk(); } }, 5000);
        }
      }
    }, 8 * 60 * 1000 + Math.random() * 15 * 60 * 1000);
  }

  wakeUp() {
    if (this.engine.getState() === 'sleep') {
      this.engine.setState('idle');
      this.scheduleSleep();
      this.scheduleWalk();
    }
  }
}

module.exports = { StateMachine };
