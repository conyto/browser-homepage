const Background = {
  bgCache: new Map(),
  currentUrl: null,
  history: [],
  maxHistory: 10,

  async init() {
    this.bgElement = document.getElementById('background');
    this.refreshBtn = document.getElementById('refreshBgBtn');

    this.bindEvents();
    
    try {
      await ImageCache.init();
      await this.loadHistory();
      await this.loadBackground();
    } catch (error) {
      console.error('Failed to initialize background:', error);
      this.loadBackgroundFallback();
    }
  },

  bindEvents() {
    this.refreshBtn.addEventListener('click', () => this.refreshBackground());
  },

  async loadHistory() {
    this.history = await STORAGE.get('backgroundHistory') || [];
  },

  async saveHistory() {
    await STORAGE.set('backgroundHistory', this.history);
  },

  async addToHistory(url) {
    const index = this.history.indexOf(url);
    if (index > -1) {
      this.history.splice(index, 1);
    }
    this.history.unshift(url);
    
    if (this.history.length > this.maxHistory) {
      this.history.pop();
    }
    
    await this.saveHistory();
  },

  async loadBackground() {
    const savedBg = await STORAGE.get('backgroundImage');
    const blur = await STORAGE.get('backgroundBlur') || 0;

    if (savedBg) {
      await this.setBackgroundWithCache(savedBg, blur);
    } else {
      const randomBg = DEFAULT_BG_IMAGES[Math.floor(Math.random() * DEFAULT_BG_IMAGES.length)];
      await this.setBackgroundWithCache(randomBg, blur);
      STORAGE.set('backgroundImage', randomBg);
    }

    this.applyBlur(blur);
  },

  async setBackgroundWithCache(url, blur) {
    if (this.currentUrl === url) {
      return;
    }

    this.currentUrl = url;
    this.bgElement.classList.add('loading');

    try {
      const cachedDataUrl = await ImageCache.get(url);
      
      if (cachedDataUrl) {
        this.setBackground(cachedDataUrl.dataUrl, blur);
        this.bgElement.classList.remove('loading');
        return;
      }

      const dataUrl = await ImageCache.fetchAndCache(url);
      this.setBackground(dataUrl, blur);
      this.bgElement.classList.remove('loading');
    } catch (error) {
      console.error('Failed to load background:', error);
      this.bgElement.classList.remove('loading');
      await this.loadFallbackBackground(url, blur);
    }
  },

  async loadFallbackBackground(failedUrl, blur) {
    const fallbackBg = DEFAULT_BG_IMAGES[Math.floor(Math.random() * DEFAULT_BG_IMAGES.length)];
    
    if (fallbackBg === failedUrl && DEFAULT_BG_IMAGES.length > 1) {
      const index = DEFAULT_BG_IMAGES.indexOf(fallbackBg);
      const fallbackIndex = (index + 1) % DEFAULT_BG_IMAGES.length;
      await this.setBackgroundWithCache(DEFAULT_BG_IMAGES[fallbackIndex], blur);
    } else {
      await this.setBackgroundWithCache(fallbackBg, blur);
    }
  },

  loadBackgroundFallback() {
    const randomBg = DEFAULT_BG_IMAGES[Math.floor(Math.random() * DEFAULT_BG_IMAGES.length)];
    this.bgElement.style.backgroundImage = `url(${randomBg})`;
    this.bgElement.style.filter = 'blur(0px)';
  },

  setBackground(dataUrl, blur) {
    this.bgElement.style.backgroundImage = `url(${dataUrl})`;
    this.applyBlur(blur);
  },

  applyBlur(blur) {
    this.bgElement.style.filter = `blur(${blur}px)`;
  },

  async refreshBackground() {
    const currentBg = await STORAGE.get('backgroundImage');
    let newBg;
    let attempts = 0;
    const maxAttempts = DEFAULT_BG_IMAGES.length * 2;

    do {
      newBg = DEFAULT_BG_IMAGES[Math.floor(Math.random() * DEFAULT_BG_IMAGES.length)];
      attempts++;
    } while (newBg === currentBg && attempts < maxAttempts);

    await this.setBackgroundWithCache(newBg, await STORAGE.get('backgroundBlur') || 0);
    STORAGE.set('backgroundImage', newBg);
    await this.addToHistory(newBg);
  },

  async setCustomBackground(url) {
    if (!url) return;

    const blur = await STORAGE.get('backgroundBlur') || 0;
    this.bgElement.classList.add('loading');

    try {
      await this.setBackgroundWithCache(url, blur);
      STORAGE.set('backgroundImage', url);
      await this.addToHistory(url);
    } catch (error) {
      console.error('Failed to set custom background:', error);
      this.bgElement.classList.remove('loading');
      throw error;
    }
  },

  async clearCache() {
    this.bgCache.clear();
    await ImageCache.clear();
  },

  async getCacheInfo() {
    return await ImageCache.getStorageInfo();
  },

  async getHistory() {
    return this.history;
  },

  async setFromHistory(index) {
    if (index < 0 || index >= this.history.length) {
      return;
    }

    const url = this.history[index];
    const blur = await STORAGE.get('backgroundBlur') || 0;
    
    await this.setBackgroundWithCache(url, blur);
    STORAGE.set('backgroundImage', url);
  }
};