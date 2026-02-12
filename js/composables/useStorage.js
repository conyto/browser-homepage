const { reactive, watch, onMounted } = Vue;

export function useStorage() {
  const state = reactive({
    backgroundImage: '',
    backgroundBlur: 0,
    showClock: true,
    showDate: true,
    clockStyle: 'digital',
    showCompanionTime: true,
    firstUseTime: Date.now(),
    searchEngine: 'baidu'
  });

  async function loadSettings() {
    const settings = await Promise.all([
      STORAGE.get('backgroundImage'),
      STORAGE.get('backgroundBlur'),
      STORAGE.get('showClock'),
      STORAGE.get('showDate'),
      STORAGE.get('clockStyle'),
      STORAGE.get('showCompanionTime'),
      STORAGE.get('firstUseTime'),
      STORAGE.get('searchEngine')
    ]);

    state.backgroundImage = settings[0] || '';
    state.backgroundBlur = settings[1] || 0;
    state.showClock = settings[2] !== undefined ? settings[2] : true;
    state.showDate = settings[3] !== undefined ? settings[3] : true;
    state.clockStyle = settings[4] || 'digital';
    state.showCompanionTime = settings[5] !== undefined ? settings[5] : true;
    
    if (settings[6]) {
      state.firstUseTime = settings[6];
    } else {
      state.firstUseTime = Date.now();
      await STORAGE.set('firstUseTime', state.firstUseTime);
    }
    
    if (settings[7]) {
      state.searchEngine = settings[7];
    }
  }

  async function saveBackgroundImage(url) {
    state.backgroundImage = url;
    await STORAGE.set('backgroundImage', url);
  }

  async function saveBackgroundBlur(blur) {
    state.backgroundBlur = blur;
    await STORAGE.set('backgroundBlur', blur);
  }

  async function saveShowClock(show) {
    state.showClock = show;
    await STORAGE.set('showClock', show);
  }

  async function saveShowDate(show) {
    state.showDate = show;
    await STORAGE.set('showDate', show);
  }

  async function saveClockStyle(style) {
    state.clockStyle = style;
    await STORAGE.set('clockStyle', style);
  }

  async function saveShowCompanionTime(show) {
    state.showCompanionTime = show;
    await STORAGE.set('showCompanionTime', show);
  }

  async function resetCompanionTime() {
    state.firstUseTime = Date.now();
    await STORAGE.set('firstUseTime', state.firstUseTime);
  }

  async function saveSearchEngine(engine) {
    state.searchEngine = engine;
    await STORAGE.set('searchEngine', engine);
  }

  return {
    state,
    loadSettings,
    saveBackgroundImage,
    saveBackgroundBlur,
    saveShowClock,
    saveShowDate,
    saveClockStyle,
    saveShowCompanionTime,
    resetCompanionTime,
    saveSearchEngine
  };
}