const Search = {
  currentEngine: 'baidu',

  init() {
    this.searchInput = document.getElementById('searchInput');
    this.searchBtn = document.getElementById('searchBtn');
    this.engineItems = document.querySelectorAll('.engine-item');

    this.bindEvents();
    this.loadSettings();
  },

  bindEvents() {
    this.searchBtn.addEventListener('click', () => this.performSearch());
    
    this.searchInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        this.performSearch();
      }
    });

    this.engineItems.forEach(item => {
      item.addEventListener('click', () => {
        this.switchEngine(item.dataset.engine);
      });
    });
  },

  async loadSettings() {
    const savedEngine = await STORAGE.get('searchEngine');
    if (savedEngine && SEARCH_ENGINES[savedEngine]) {
      this.switchEngine(savedEngine);
    }
  },

  switchEngine(engine) {
    this.currentEngine = engine;
    this.engineItems.forEach(item => {
      item.classList.toggle('active', item.dataset.engine === engine);
    });
    STORAGE.set('searchEngine', engine);
  },

  performSearch() {
    const query = this.searchInput.value.trim();
    if (!query) return;

    let url;
    if (query.startsWith('http://') || query.startsWith('https://')) {
      url = query;
    } else if (query.includes('.') && !query.includes(' ')) {
      url = query.startsWith('www.') ? `https://${query}` : `https://www.${query}`;
    } else {
      const engine = SEARCH_ENGINES[this.currentEngine];
      url = `${engine.url}${encodeURIComponent(query)}`;
    }

    window.location.href = url;
  }
};