const isExtension = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;

const STORAGE = {
  async get(key) {
    if (isExtension) {
      return new Promise((resolve) => {
        chrome.storage.local.get([key], (result) => {
          resolve(result[key]);
        });
      });
    } else {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : undefined;
    }
  },

  async set(key, value) {
    if (isExtension) {
      return new Promise((resolve) => {
        chrome.storage.local.set({ [key]: value }, () => {
          resolve();
        });
      });
    } else {
      localStorage.setItem(key, JSON.stringify(value));
    }
  },

  async remove(key) {
    if (isExtension) {
      return new Promise((resolve) => {
        chrome.storage.local.remove([key], () => {
          resolve();
        });
      });
    } else {
      localStorage.removeItem(key);
    }
  }
};

const DEFAULT_SHORTCUTS = [
  { id: 1, name: '百度', url: 'https://www.baidu.com', icon: 'https://www.baidu.com/favicon.ico', folderId: null },
  { id: 2, name: 'Google', url: 'https://www.google.com', icon: 'https://www.google.com/favicon.ico', folderId: null },
  { id: 3, name: 'GitHub', url: 'https://github.com', icon: 'https://github.com/favicon.ico', folderId: null },
  { id: 4, name: '知乎', url: 'https://www.zhihu.com', icon: 'https://static.zhihu.com/heifetz/favicon.ico', folderId: null },
  { id: 5, name: 'Bilibili', url: 'https://www.bilibili.com', icon: 'https://www.bilibili.com/favicon.ico', folderId: null },
  { id: 6, name: '微博', url: 'https://weibo.com', icon: 'https://weibo.com/favicon.ico', folderId: null }
];

const DEFAULT_FOLDERS = [
  { id: 1, name: '常用', icon: 'folder', expanded: true }
];

const DEFAULT_BG_IMAGES = [
  'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1920',
  'https://images.unsplash.com/photo-1507400492013-162706c8c05e?w=1920',
  'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1920',
  'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=1920',
  'https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?w=1920'
];

const SEARCH_ENGINES = {
  baidu: {
    name: '百度',
    url: 'https://www.baidu.com/s?wd='
  },
  google: {
    name: 'Google',
    url: 'https://www.google.com/search?q='
  },
  bing: {
    name: 'Bing',
    url: 'https://www.bing.com/search?q='
  }
};