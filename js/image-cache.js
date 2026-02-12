const ImageCache = {
  dbName: 'HomePageImageCache',
  dbVersion: 1,
  storeName: 'images',
  db: null,
  cache: new Map(),
  maxSize: 50 * 1024 * 1024,
  maxAge: 7 * 24 * 60 * 60 * 1000,

  async init() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(this.storeName)) {
          const store = db.createObjectStore(this.storeName, { keyPath: 'url' });
          store.createIndex('timestamp', 'timestamp', { unique: false });
          store.createIndex('size', 'size', { unique: false });
        }
      };
    });
  },

  async get(url) {
    if (this.cache.has(url)) {
      return this.cache.get(url);
    }

    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], 'readonly');
      const store = transaction.objectStore(this.storeName);
      const request = store.get(url);

      request.onsuccess = () => {
        const result = request.result;
        if (result && this.isValid(result)) {
          this.cache.set(url, result);
          resolve(result);
        } else {
          if (result) {
            this.delete(url);
          }
          resolve(null);
        }
      };

      request.onerror = () => reject(request.error);
    });
  },

  async put(url, dataUrl, size) {
    const record = {
      url: url,
      dataUrl: dataUrl,
      timestamp: Date.now(),
      size: size
    };

    this.cache.set(url, record);

    await this.checkAndCleanStorage();

    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.put(record);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },

  async delete(url) {
    this.cache.delete(url);

    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.delete(url);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },

  async clear() {
    this.cache.clear();

    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.clear();

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },

  isValid(record) {
    return Date.now() - record.timestamp < this.maxAge;
  },

  async getStorageInfo() {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], 'readonly');
      const store = transaction.objectStore(this.storeName);
      const request = store.getAll();

      request.onsuccess = () => {
        const records = request.result;
        const totalSize = records.reduce((sum, r) => sum + r.size, 0);
        const validRecords = records.filter(r => this.isValid(r));

        resolve({
          count: records.length,
          validCount: validRecords.length,
          totalSize: totalSize,
          totalSizeMB: (totalSize / 1024 / 1024).toFixed(2)
        });
      };

      request.onerror = () => reject(request.error);
    });
  },

  async cleanExpired() {
    const now = Date.now();

    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const index = store.index('timestamp');
      const range = IDBKeyRange.upperBound(now - this.maxAge);
      const request = index.openCursor(range);

      let deletedCount = 0;

      request.onsuccess = (event) => {
        const cursor = event.target.result;
        if (cursor) {
          const url = cursor.value.url;
          this.cache.delete(url);
          cursor.delete();
          deletedCount++;
          cursor.continue();
        } else {
          resolve(deletedCount);
        }
      };

      request.onerror = () => reject(request.error);
    });
  },

  async checkAndCleanStorage() {
    const info = await this.getStorageInfo();
    if (info.totalSize > this.maxSize) {
      await this.cleanOldest(info.totalSize - this.maxSize * 0.8);
    }
  },

  async cleanOldest(targetSize) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const index = store.index('timestamp');
      const request = index.openCursor();

      let cleanedSize = 0;

      request.onsuccess = (event) => {
        const cursor = event.target.result;
        if (cursor && cleanedSize < targetSize) {
          const url = cursor.value.url;
          this.cache.delete(url);
          cleanedSize += cursor.value.size;
          cursor.delete();
          cursor.continue();
        } else {
          resolve(cleanedSize);
        }
      };

      request.onerror = () => reject(request.error);
    });
  },

  async fetchAndCache(url) {
    const cached = await this.get(url);
    if (cached) {
      return cached.dataUrl;
    }

    try {
      const response = await fetch(url, {
        mode: 'cors',
        credentials: 'omit'
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const blob = await response.blob();
      const dataUrl = await this.blobToDataUrl(blob);

      await this.put(url, dataUrl, blob.size);

      return dataUrl;
    } catch (error) {
      console.error('Failed to fetch and cache image:', error);
      throw error;
    }
  },

  blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }
};