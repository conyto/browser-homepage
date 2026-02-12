const { defineComponent, ref, computed, onMounted } = Vue;

const SettingsComponent = defineComponent({
  name: 'SettingsComponent',
  template: `
    <el-drawer v-model="visible" title="设置" size="400px" @open="handleOpen">
      <el-scrollbar>
        <div class="settings-content">
          <el-divider content-position="left">背景设置</el-divider>
          
          <el-form label-width="80px">
            <el-form-item label="背景URL">
              <el-input v-model="bgUrl" placeholder="输入图片URL">
                <template #append>
                  <el-button @click="previewBackground">预览</el-button>
                </template>
              </el-input>
            </el-form-item>
            
            <el-form-item label="应用">
              <el-button type="primary" @click="applyBackground" :loading="applying">应用背景</el-button>
            </el-form-item>
            
            <el-form-item label="模糊度">
              <el-slider v-model="blurValue" :min="0" :max="20" @change="handleBlurChange" />
              <span class="blur-label">{{ blurValue }}px</span>
            </el-form-item>
          </el-form>
          
          <el-divider content-position="left">时钟设置</el-divider>
          
          <el-form label-width="120px">
            <el-form-item label="显示时钟">
              <el-switch v-model="showClock" @change="handleClockChange" />
            </el-form-item>
            
            <el-form-item label="显示日期">
              <el-switch v-model="showDate" @change="handleDateChange" />
            </el-form-item>
            
            <el-form-item label="时钟样式">
              <el-select v-model="clockStyle" @change="handleClockStyleChange">
                <el-option label="数字时钟" value="digital" />
                <el-option label="模拟时钟" value="analog" />
                <el-option label="两者都显示" value="both" />
              </el-select>
            </el-form-item>
            
            <el-form-item label="陪伴时间">
              <el-switch v-model="showCompanion" @change="handleCompanionChange" />
            </el-form-item>
            
            <el-form-item label="重置陪伴">
              <el-button size="small" @click="handleResetCompanion">重置时间</el-button>
            </el-form-item>
          </el-form>
          
          <el-divider content-position="left">背景历史</el-divider>
          
          <div class="history-grid">
            <div 
              v-for="(url, index) in history" 
              :key="index"
              class="history-item"
              :class="{ active: url === currentBg }"
              @click="applyHistory(url)"
            >
              <img v-if="getHistoryImage(url)" :src="getHistoryImage(url)" :alt="'背景 ' + (index + 1)">
              <img v-else :src="url" :alt="'背景 ' + (index + 1)">
            </div>
            <div v-if="history.length === 0" class="history-empty">暂无历史记录</div>
          </div>
          
          <el-divider content-position="left">缓存管理</el-divider>
          
          <div class="cache-info">
            <el-icon><FolderOpened /></el-icon>
            <span>{{ cacheInfoText }}</span>
          </div>
          
          <div class="cache-actions">
            <el-button @click="cleanExpiredCache" :loading="cleaning">清理过期</el-button>
            <el-button type="danger" @click="clearAllCache" :loading="clearing">清空缓存</el-button>
          </div>
        </div>
      </el-scrollbar>
      
      <el-dialog v-model="previewVisible" title="背景预览" width="600px">
        <img :src="previewUrl" style="width: 100%; height: auto;" v-if="previewUrl">
        <template #footer>
          <el-button @click="previewVisible = false">取消</el-button>
          <el-button type="primary" @click="applyPreviewBackground">应用</el-button>
        </template>
      </el-dialog>
    </el-drawer>
  `,
  setup(props, { emit }) {
    const visible = ref(false);
    const bgUrl = ref('');
    const blurValue = ref(0);
    const showClock = ref(true);
    const showDate = ref(true);
    const clockStyle = ref('digital');
    const showCompanion = ref(true);
    const history = ref([]);
    const currentBg = ref('');
    const cacheInfo = ref({ count: 0, validCount: 0, totalSize: 0, totalSizeMB: '0' });
    const applying = ref(false);
    const cleaning = ref(false);
    const clearing = ref(false);
    const previewVisible = ref(false);
    const previewUrl = ref('');

    const cacheInfoText = computed(() => {
      return \`\${cacheInfo.value.validCount}张 · \${cacheInfo.value.totalSizeMB}MB\`;
    });

    async function handleOpen() {
      await loadSettings();
      await loadHistory();
      await loadCacheInfo();
    }

    async function loadSettings() {
      const [bg, blur, clock, date, style, companion] = await Promise.all([
        STORAGE.get('backgroundImage'),
        STORAGE.get('backgroundBlur'),
        STORAGE.get('showClock'),
        STORAGE.get('showDate'),
        STORAGE.get('clockStyle'),
        STORAGE.get('showCompanionTime')
      ]);

      bgUrl.value = bg || '';
      blurValue.value = blur || 0;
      showClock.value = clock !== undefined ? clock : true;
      showDate.value = date !== undefined ? date : true;
      clockStyle.value = style || 'digital';
      showCompanion.value = companion !== undefined ? companion : true;
      currentBg.value = bg || '';
    }

    async function loadHistory() {
      const savedHistory = await STORAGE.get('backgroundHistory');
      history.value = savedHistory || [];
    }

    async function loadCacheInfo() {
      try {
        cacheInfo.value = await ImageCache.getStorageInfo();
      } catch (error) {
        console.error('Failed to load cache info:', error);
      }
    }

    async function applyBackground() {
      if (!bgUrl.value.trim()) {
        ElementPlus.ElMessage.warning('请输入背景图片URL');
        return;
      }

      applying.value = true;
      try {
        await ImageCache.fetchAndCache(bgUrl.value);
        await STORAGE.set('backgroundImage', bgUrl.value);
        currentBg.value = bgUrl.value;
        emit('background-change', bgUrl.value);
        ElementPlus.ElMessage.success('背景已应用');
      } catch (error) {
        ElementPlus.ElMessage.error('背景加载失败');
        console.error('Failed to apply background:', error);
      } finally {
        applying.value = false;
      }
    }

    async function handleBlurChange() {
      await STORAGE.set('backgroundBlur', blurValue.value);
      emit('blur-change', blurValue.value);
    }

    async function handleClockChange() {
      await STORAGE.set('showClock', showClock.value);
      emit('clock-change', showClock.value);
    }

    async function handleDateChange() {
      await STORAGE.set('showDate', showDate.value);
      emit('date-change', showDate.value);
    }

    async function handleClockStyleChange() {
      await STORAGE.set('clockStyle', clockStyle.value);
      emit('clock-style-change', clockStyle.value);
    }

    async function handleCompanionChange() {
      await STORAGE.set('showCompanionTime', showCompanion.value);
      emit('companion-change', showCompanion.value);
    }

    async function handleResetCompanion() {
      if (confirm('确定要重置陪伴时间吗？')) {
        const newTime = Date.now();
        await STORAGE.set('firstUseTime', newTime);
        emit('companion-reset', newTime);
        ElementPlus.ElMessage.success('陪伴时间已重置');
      }
    }

    async function applyHistory(url) {
      try {
        await ImageCache.fetchAndCache(url);
        await STORAGE.set('backgroundImage', url);
        currentBg.value = url;
        emit('background-change', url);
        visible.value = false;
        ElementPlus.ElMessage.success('背景已应用');
      } catch (error) {
        ElementPlus.ElMessage.error('背景加载失败');
        console.error('Failed to apply history background:', error);
      }
    }

    async function cleanExpiredCache() {
      cleaning.value = true;
      try {
        const count = await ImageCache.cleanExpired();
        await loadCacheInfo();
        ElementPlus.ElMessage.success(\`已清理 \${count} 张过期图片\`);
      } catch (error) {
        ElementPlus.ElMessage.error('清理失败');
        console.error('Failed to clean expired cache:', error);
      } finally {
        cleaning.value = false;
      }
    }

    async function clearAllCache() {
      if (!confirm('确定要清空所有缓存吗？')) return;

      clearing.value = true;
      try {
        await ImageCache.clear();
        await loadCacheInfo();
        ElementPlus.ElMessage.success('缓存已清空');
      } catch (error) {
        ElementPlus.ElMessage.error('清空失败');
        console.error('Failed to clear cache:', error);
      } finally {
        clearing.value = false;
      }
    }

    function previewBackground() {
      if (!bgUrl.value.trim()) {
        ElementPlus.ElMessage.warning('请输入背景图片URL');
        return;
      }
      previewUrl.value = bgUrl.value;
      previewVisible.value = true;
    }

    async function applyPreviewBackground() {
      previewVisible.value = false;
      await applyBackground();
    }

    function open() {
      visible.value = true;
    }

    return {
      visible,
      bgUrl,
      blurValue,
      showClock,
      showDate,
      clockStyle,
      showCompanion,
      history,
      currentBg,
      cacheInfo,
      cacheInfoText,
      applying,
      cleaning,
      clearing,
      previewVisible,
      previewUrl,
      handleOpen,
      applyBackground,
      handleBlurChange,
      handleClockChange,
      handleDateChange,
      handleClockStyleChange,
      handleCompanionChange,
      handleResetCompanion,
      applyHistory,
      cleanExpiredCache,
      clearAllCache,
      previewBackground,
      applyPreviewBackground,
      open,
      getHistoryImage: async (url) => {
        try {
          const cached = await ImageCache.get(url);
          return cached?.dataUrl;
        } catch {
          return null;
        }
      }
    };
  }
});

window.SettingsComponent = SettingsComponent;