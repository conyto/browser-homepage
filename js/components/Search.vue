const { defineComponent, ref, computed, watch } = Vue;

const SearchComponent = defineComponent({
  name: 'SearchComponent',
  template: `
    <div class="search-container">
      <div class="search-box">
        <el-input 
          v-model="searchText"
          placeholder="搜索或输入网址..."
          size="large"
          clearable
          @keyup.enter="handleSearch"
          @clear="handleClear"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
          <template #append>
            <el-button 
              type="primary" 
              @click="handleSearch"
              :icon="Search"
            />
          </template>
        </el-input>
      </div>
      
      <div class="search-engines">
        <el-tag
          v-for="(engine, key) in engines"
          :key="key"
          :type="currentEngine === key ? 'primary' : 'info'"
          :effect="currentEngine === key ? 'dark' : 'plain'"
          @click="switchEngine(key)"
          class="engine-tag"
        >
          {{ engine.name }}
        </el-tag>
      </div>
    </div>
  `,
  setup(props, { emit }) {
    const searchText = ref('');
    const currentEngine = ref('baidu');

    const engines = {
      baidu: { name: '百度', url: 'https://www.baidu.com/s?wd=' },
      google: { name: 'Google', url: 'https://www.google.com/search?q=' },
      bing: { name: 'Bing', url: 'https://www.bing.com/search?q=' }
    };

    const isUrl = computed(() => {
      const urlPattern = /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/;
      return urlPattern.test(searchText.value);
    });

    async function loadEngine() {
      const savedEngine = await STORAGE.get('searchEngine');
      if (savedEngine) {
        currentEngine.value = savedEngine;
      }
    }

    function switchEngine(key) {
      currentEngine.value = key;
      STORAGE.set('searchEngine', key);
      emit('engine-change', key);
    }

    function handleSearch() {
      if (!searchText.value.trim()) return;

      if (isUrl.value) {
        let url = searchText.value;
        if (!url.startsWith('http://') && !url.startsWith('https://')) {
          url = 'https://' + url;
        }
        window.open(url, '_blank');
      } else {
        const engine = engines[currentEngine.value];
        const searchUrl = engine.url + encodeURIComponent(searchText.value);
        window.open(searchUrl, '_blank');
      }
    }

    function handleClear() {
      searchText.value = '';
    }

    loadEngine();

    return {
      searchText,
      currentEngine,
      engines,
      isUrl,
      switchEngine,
      handleSearch,
      handleClear
    };
  }
});

window.SearchComponent = SearchComponent;