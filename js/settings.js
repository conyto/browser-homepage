const Settings = {
  previewUrl: null,

  init() {
    this.panel = document.getElementById('settingsPanel');
    this.openBtn = document.getElementById('settingsBtn');
    this.closeBtn = document.getElementById('closeSettingsBtn');
    
    this.bgUrlInput = document.getElementById('bgUrlInput');
    this.previewBgBtn = document.getElementById('previewBgBtn');
    this.applyBgBtn = document.getElementById('applyBgBtn');
    this.blurRange = document.getElementById('blurRange');
    this.blurValue = document.getElementById('blurValue');
    this.showClock = document.getElementById('showClock');
    this.showDate = document.getElementById('showDate');
    this.clockStyleSelect = document.getElementById('clockStyleSelect');
    this.showCompanionTime = document.getElementById('showCompanionTime');
    this.resetCompanionBtn = document.getElementById('resetCompanionBtn');
    this.historyList = document.getElementById('historyList');
    this.cacheInfo = document.getElementById('cacheInfo');
    this.cleanExpiredBtn = document.getElementById('cleanExpiredBtn');
    this.clearCacheBtn = document.getElementById('clearCacheBtn');
    
    this.previewModal = document.getElementById('previewModal');
    this.previewImage = document.getElementById('previewImage');
    this.closePreviewBtn = document.getElementById('closePreviewBtn');
    this.cancelPreviewBtn = document.getElementById('cancelPreviewBtn');
    this.applyPreviewBtn = document.getElementById('applyPreviewBtn');

    this.bindEvents();
    this.loadSettings();
  },

  bindEvents() {
    this.openBtn.addEventListener('click', () => this.openPanel());
    this.closeBtn.addEventListener('click', () => this.closePanel());

    this.previewBgBtn.addEventListener('click', () => this.previewBackground());
    this.applyBgBtn.addEventListener('click', () => this.applyBackground());
    this.bgUrlInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        this.applyBackground();
      }
    });

    this.blurRange.addEventListener('input', (e) => {
      this.updateBlur(e.target.value);
    });

    this.showClock.addEventListener('change', (e) => {
      this.toggleClock(e.target.checked);
    });

    this.showDate.addEventListener('change', (e) => {
      this.toggleDate(e.target.checked);
    });

    this.clockStyleSelect.addEventListener('change', (e) => {
      this.updateClockStyle(e.target.value);
    });

    this.showCompanionTime.addEventListener('change', (e) => {
      this.toggleCompanionTime(e.target.checked);
    });

    this.resetCompanionBtn.addEventListener('click', () => this.resetCompanionTime());

    this.cleanExpiredBtn.addEventListener('click', () => this.cleanExpiredCache());
    this.clearCacheBtn.addEventListener('click', () => this.clearAllCache());

    this.closePreviewBtn.addEventListener('click', () => this.closePreviewModal());
    this.cancelPreviewBtn.addEventListener('click', () => this.closePreviewModal());
    this.applyPreviewBtn.addEventListener('click', () => this.applyPreviewBackground());
    
    this.previewModal.addEventListener('click', (e) => {
      if (e.target === this.previewModal) {
        this.closePreviewModal();
      }
    });
  },

  async loadSettings() {
    const bgImage = await STORAGE.get('backgroundImage');
    const blur = await STORAGE.get('backgroundBlur') || 0;
    const showClockSetting = await STORAGE.get('showClock');
    const showDateSetting = await STORAGE.get('showDate');
    const clockStyle = await STORAGE.get('clockStyle') || 'digital';
    const showCompanionTimeSetting = await STORAGE.get('showCompanionTime');

    if (bgImage) {
      this.bgUrlInput.value = bgImage;
    }
    
    this.blurRange.value = blur;
    this.blurValue.textContent = `${blur}px`;

    if (showClockSetting !== undefined) {
      this.showClock.checked = showClockSetting;
    }

    if (showDateSetting !== undefined) {
      this.showDate.checked = showDateSetting;
    }

    this.clockStyleSelect.value = clockStyle;

    if (showCompanionTimeSetting !== undefined) {
      this.showCompanionTime.checked = showCompanionTimeSetting;
    }

    await this.loadHistory();
    await this.updateCacheInfo();
  },

  async loadHistory() {
    const history = await Background.getHistory();
    const currentBg = await STORAGE.get('backgroundImage');
    
    this.historyList.innerHTML = '';
    
    if (history.length === 0) {
      this.historyList.innerHTML = '<div style="color: #999; font-size: 13px; padding: 10px;">暂无历史记录</div>';
      return;
    }

    for (let i = 0; i < history.length; i++) {
      const url = history[i];
      const item = document.createElement('div');
      item.className = 'history-item';
      
      if (url === currentBg) {
        item.classList.add('active');
      }

      try {
        const cached = await ImageCache.get(url);
        if (cached && cached.dataUrl) {
          item.style.backgroundImage = `url(${cached.dataUrl})`;
        } else {
          item.style.backgroundImage = `url(${url})`;
        }
      } catch (error) {
        item.style.backgroundImage = `url(${url})`;
      }

      item.addEventListener('click', () => {
        Background.setFromHistory(i);
        this.closePanel();
      });

      this.historyList.appendChild(item);
    }
  },

  async updateCacheInfo() {
    try {
      const info = await Background.getCacheInfo();
      this.cacheInfo.textContent = `${info.validCount}张 · ${info.totalSizeMB}MB`;
    } catch (error) {
      this.cacheInfo.textContent = '加载失败';
    }
  },

  async cleanExpiredCache() {
    try {
      const deletedCount = await ImageCache.cleanExpired();
      this.cacheInfo.textContent = `已清理 ${deletedCount} 张过期图片`;
      
      setTimeout(async () => {
        await this.updateCacheInfo();
      }, 2000);
    } catch (error) {
      console.error('Failed to clean expired cache:', error);
      this.cacheInfo.textContent = '清理失败';
    }
  },

  async clearAllCache() {
    if (!confirm('确定要清空所有缓存吗？这将释放存储空间。')) {
      return;
    }

    try {
      await Background.clearCache();
      this.cacheInfo.textContent = '缓存已清空';
      
      setTimeout(async () => {
        await this.updateCacheInfo();
      }, 2000);
    } catch (error) {
      console.error('Failed to clear cache:', error);
      this.cacheInfo.textContent = '清空失败';
    }
  },

  async previewBackground() {
    const url = this.bgUrlInput.value.trim();
    if (!url) {
      alert('请输入图片URL');
      return;
    }

    this.previewUrl = url;
    this.previewImage.src = url;
    this.previewModal.classList.add('active');
  },

  closePreviewModal() {
    this.previewModal.classList.remove('active');
    this.previewImage.src = '';
    this.previewUrl = null;
  },

  async applyPreviewBackground() {
    if (this.previewUrl) {
      await Background.setCustomBackground(this.previewUrl);
      this.closePreviewModal();
    }
  },

  openPanel() {
    this.panel.classList.add('active');
    this.loadHistory();
    this.updateCacheInfo();
  },

  closePanel() {
    this.panel.classList.remove('active');
  },

  async applyBackground() {
    const url = this.bgUrlInput.value.trim();
    if (url) {
      Background.setCustomBackground(url);
    }
  },

  async updateBlur(value) {
    this.blurValue.textContent = `${value}px`;
    Background.applyBlur(value);
    await STORAGE.set('backgroundBlur', parseInt(value));
  },

  async toggleClock(show) {
    const timeEl = document.getElementById('time');
    if (timeEl) {
      timeEl.style.display = show ? 'block' : 'none';
    }
    await STORAGE.set('showClock', show);
  },

  async toggleDate(show) {
    const dateEl = document.getElementById('date');
    if (dateEl) {
      dateEl.style.display = show ? 'block' : 'none';
    }
    await STORAGE.set('showDate', show);
  },

  async updateClockStyle(style) {
    await Clock.setClockStyle(style);
  },

  async toggleCompanionTime(show) {
    await Clock.toggleCompanionTime(show);
  },

  async resetCompanionTime() {
    if (confirm('确定要重置陪伴时间吗？将从当前时间重新开始计算。')) {
      await Clock.resetCompanionTime();
      alert('陪伴时间已重置');
    }
  }
};