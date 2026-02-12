const Clock = {
  clockStyle: 'digital',
  showCompanionTime: true,
  firstUseTime: null,

  async init() {
    this.timeEl = document.getElementById('time');
    this.dateEl = document.getElementById('date');
    this.analogClockEl = document.getElementById('analogClock');
    this.companionTimeEl = document.getElementById('companionTime');

    await this.loadSettings();
    await this.initFirstUseTime();
    
    this.updateClock();
    this.updateCompanionTime();
    
    setInterval(() => this.updateClock(), 1000);
    setInterval(() => this.updateCompanionTime(), 60000);
    
    this.renderAnalogClock();
  },

  async loadSettings() {
    const clockStyle = await STORAGE.get('clockStyle');
    const showCompanionTime = await STORAGE.get('showCompanionTime');
    const showClock = await STORAGE.get('showClock');
    const showDate = await STORAGE.get('showDate');

    if (clockStyle) {
      this.clockStyle = clockStyle;
    }
    
    if (showCompanionTime !== undefined) {
      this.showCompanionTime = showCompanionTime;
    }

    this.applyClockStyle();

    if (showClock !== undefined) {
      this.timeEl.style.display = showClock ? 'block' : 'none';
    }
    if (showDate !== undefined) {
      this.dateEl.style.display = showDate ? 'block' : 'none';
    }
    
    if (this.companionTimeEl) {
      this.companionTimeEl.style.display = this.showCompanionTime ? 'block' : 'none';
    }
  },

  async initFirstUseTime() {
    this.firstUseTime = await STORAGE.get('firstUseTime');
    
    if (!this.firstUseTime) {
      this.firstUseTime = Date.now();
      await STORAGE.set('firstUseTime', this.firstUseTime);
    }
  },

  applyClockStyle() {
    const digitalContainer = document.querySelector('.clock-container');
    const analogContainer = document.querySelector('.analog-clock-container');

    switch (this.clockStyle) {
      case 'digital':
        if (digitalContainer) digitalContainer.style.display = 'flex';
        if (analogContainer) analogContainer.style.display = 'none';
        break;
      case 'analog':
        if (digitalContainer) digitalContainer.style.display = 'none';
        if (analogContainer) analogContainer.style.display = 'flex';
        break;
      case 'both':
        if (digitalContainer) digitalContainer.style.display = 'flex';
        if (analogContainer) analogContainer.style.display = 'flex';
        break;
    }
  },

  updateClock() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');

    this.timeEl.textContent = `${hours}:${minutes}`;

    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
    const weekday = weekdays[now.getDay()];

    this.dateEl.textContent = `${year}年${month}月${day}日 ${weekday}`;

    this.updateAnalogClock(now);
  },

  renderAnalogClock() {
    if (!this.analogClockEl) return;

    this.analogClockEl.innerHTML = `
      <div class="analog-clock-face">
        <div class="clock-marks">
          ${this.generateClockMarks()}
        </div>
        <div class="clock-center"></div>
        <div class="clock-hand hour-hand" id="hourHand"></div>
        <div class="clock-hand minute-hand" id="minuteHand"></div>
        <div class="clock-hand second-hand" id="secondHand"></div>
      </div>
    `;

    this.hourHand = document.getElementById('hourHand');
    this.minuteHand = document.getElementById('minuteHand');
    this.secondHand = document.getElementById('secondHand');
  },

  generateClockMarks() {
    let marks = '';
    for (let i = 0; i < 12; i++) {
      const rotation = i * 30;
      const isMain = i % 3 === 0;
      marks += `<div class="clock-mark ${isMain ? 'main-mark' : ''}" style="transform: rotate(${rotation}deg)"></div>`;
    }
    return marks;
  },

  updateAnalogClock(now) {
    if (!this.hourHand || !this.minuteHand || !this.secondHand) return;

    const hours = now.getHours() % 12;
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();

    const hourDeg = (hours * 30) + (minutes * 0.5);
    const minuteDeg = (minutes * 6) + (seconds * 0.1);
    const secondDeg = seconds * 6;

    this.hourHand.style.transform = `rotate(${hourDeg}deg)`;
    this.minuteHand.style.transform = `rotate(${minuteDeg}deg)`;
    this.secondHand.style.transform = `rotate(${secondDeg}deg)`;
  },

  updateCompanionTime() {
    if (!this.companionTimeEl || !this.firstUseTime) return;

    const now = Date.now();
    const diff = now - this.firstUseTime;

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    let timeText = '';
    if (days > 0) {
      timeText = `${days} 天 ${hours} 小时 ${minutes} 分钟`;
    } else if (hours > 0) {
      timeText = `${hours} 小时 ${minutes} 分钟`;
    } else {
      timeText = `${minutes} 分钟`;
    }

    this.companionTimeEl.innerHTML = `
      <span class="companion-icon">🕐</span>
      <span class="companion-text">已陪伴 ${timeText}</span>
    `;
  },

  async setClockStyle(style) {
    this.clockStyle = style;
    await STORAGE.set('clockStyle', style);
    this.applyClockStyle();
  },

  async toggleCompanionTime(show) {
    this.showCompanionTime = show;
    await STORAGE.set('showCompanionTime', show);
    if (this.companionTimeEl) {
      this.companionTimeEl.style.display = show ? 'block' : 'none';
    }
  },

  async resetCompanionTime() {
    this.firstUseTime = Date.now();
    await STORAGE.set('firstUseTime', this.firstUseTime);
    this.updateCompanionTime();
  }
};