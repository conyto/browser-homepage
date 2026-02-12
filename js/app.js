const { createApp, ref, computed, onMounted } = Vue;

const backgroundStyleFn = (settings) => {
  return {
    backgroundImage: settings.backgroundImage ? `url(${settings.backgroundImage})` : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    filter: `blur(${settings.backgroundBlur}px)`
  };
};

const app = createApp({
  name: 'App',
  components: {
    ClockComponent: window.ClockComponent,
    SearchComponent: window.SearchComponent,
    ShortcutsComponent: window.ShortcutsComponent,
    SettingsComponent: window.SettingsComponent
  },
  template: `
    <div id="app">
      <div class="background" :style="backgroundStyle" :class="{ loading: isLoading }"></div>
      
      <div class="container">
        <ClockComponent 
          :show-clock="settings.showClock"
          :show-date="settings.showDate"
          :clock-style="settings.clockStyle"
          :show-companion-time="settings.showCompanionTime"
          :first-use-time="settings.firstUseTime"
        />
        
        <SearchComponent />
        
        <ShortcutsComponent />
        
        <div class="settings-trigger" @click="openSettings">
          <el-icon><Setting /></el-icon>
        </div>
      </div>
      
      <SettingsComponent 
        ref="settingsRef"
        @background-change="handleBackgroundChange"
        @blur-change="handleBlurChange"
        @clock-change="handleClockChange"
        @date-change="handleDateChange"
        @clock-style-change="handleClockStyleChange"
        @companion-change="handleCompanionChange"
        @companion-reset="handleCompanionReset"
      />
    </div>
  `,
  setup() {
    const settingsRef = ref(null);
    const isLoading = ref(false);
    const settings = ref({
      backgroundImage: '',
      backgroundBlur: 0,
      showClock: true,
      showDate: true,
      clockStyle: 'digital',
      showCompanionTime: true,
      firstUseTime: Date.now()
    });

    const backgroundStyle = computed(() => backgroundStyleFn(settings.value));

    async function loadSettings() {
      const [bg, blur, clock, date, style, companion, firstUse] = await Promise.all([
        STORAGE.get('backgroundImage'),
        STORAGE.get('backgroundBlur'),
        STORAGE.get('showClock'),
        STORAGE.get('showDate'),
        STORAGE.get('clockStyle'),
        STORAGE.get('showCompanionTime'),
        STORAGE.get('firstUseTime')
      ]);

      settings.value.backgroundImage = bg || '';
      settings.value.backgroundBlur = blur || 0;
      settings.value.showClock = clock !== undefined ? clock : true;
      settings.value.showDate = date !== undefined ? date : true;
      settings.value.clockStyle = style || 'digital';
      settings.value.showCompanionTime = companion !== undefined ? companion : true;
      
      if (firstUse) {
        settings.value.firstUseTime = firstUse;
      } else {
        settings.value.firstUseTime = Date.now();
        await STORAGE.set('firstUseTime', settings.value.firstUseTime);
      }

      if (!settings.value.backgroundImage) {
        await loadRandomBackground();
      } else {
        await loadBackground(settings.value.backgroundImage);
      }
    }

    async function loadRandomBackground() {
      const randomBg = DEFAULT_BG_IMAGES[Math.floor(Math.random() * DEFAULT_BG_IMAGES.length)];
      await loadBackground(randomBg);
    }

    async function loadBackground(url) {
      if (!url) return;

      isLoading.value = true;
      try {
        const cached = await ImageCache.get(url);
        if (cached && cached.dataUrl) {
          settings.value.backgroundImage = cached.dataUrl;
        } else {
          const dataUrl = await ImageCache.fetchAndCache(url);
          settings.value.backgroundImage = dataUrl;
        }
      } catch (error) {
        console.error('Failed to load background:', error);
      } finally {
        isLoading.value = false;
      }
    }

    async function handleBackgroundChange(url) {
      await loadBackground(url);
    }

    async function handleBlurChange(blur) {
      settings.value.backgroundBlur = blur;
    }

    function handleClockChange(show) {
      settings.value.showClock = show;
    }

    function handleDateChange(show) {
      settings.value.showDate = show;
    }

    function handleClockStyleChange(style) {
      settings.value.clockStyle = style;
    }

    function handleCompanionChange(show) {
      settings.value.showCompanionTime = show;
    }

    function handleCompanionReset(newTime) {
      settings.value.firstUseTime = newTime;
    }

    function openSettings() {
      settingsRef.value?.open();
    }

    onMounted(async () => {
      try {
        await ImageCache.init();
        await loadSettings();
      } catch (error) {
        console.error('Failed to initialize app:', error);
      }
    });

    return {
      settingsRef,
      isLoading,
      settings,
      backgroundStyle,
      handleBackgroundChange,
      handleBlurChange,
      handleClockChange,
      handleDateChange,
      handleClockStyleChange,
      handleCompanionChange,
      handleCompanionReset,
      openSettings
    };
  }
});

app.use(ElementPlus);

app.mount('#app');