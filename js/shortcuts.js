const Shortcuts = {
  shortcuts: [],
  folders: [],
  iconCache: {},
  draggedItem: null,

  init() {
    this.grid = document.getElementById('shortcutsGrid');
    this.addBtn = document.getElementById('addShortcutBtn');
    this.modal = document.getElementById('addShortcutModal');
    this.closeModalBtn = document.getElementById('closeModalBtn');
    this.cancelBtn = document.getElementById('cancelBtn');
    this.saveBtn = document.getElementById('saveShortcutBtn');
    this.exportBtn = document.getElementById('exportBtn');
    this.importBtn = document.getElementById('importBtn');
    this.importFileInput = document.getElementById('importFileInput');
    this.addFolderBtn = document.getElementById('addFolderBtn');
    
    this.nameInput = document.getElementById('shortcutName');
    this.urlInput = document.getElementById('shortcutUrl');
    this.iconInput = document.getElementById('shortcutIcon');
    this.folderSelect = document.getElementById('folderSelect');

    this.loadIconCache();
    this.bindEvents();
    this.loadData();
  },

  bindEvents() {
    this.addBtn.addEventListener('click', () => this.openModal());
    this.addFolderBtn.addEventListener('click', () => this.openFolderModal());
    this.closeModalBtn.addEventListener('click', () => this.closeModal());
    this.cancelBtn.addEventListener('click', () => this.closeModal());
    this.saveBtn.addEventListener('click', () => this.saveShortcut());
    this.exportBtn.addEventListener('click', () => this.exportShortcuts());
    this.importBtn.addEventListener('click', () => this.importFileInput.click());
    this.importFileInput.addEventListener('change', (e) => this.handleImport(e));

    this.modal.addEventListener('click', (e) => {
      if (e.target === this.modal) {
        this.closeModal();
      }
    });

    this.grid.addEventListener('click', (e) => {
      const deleteBtn = e.target.closest('.shortcut-delete');
      if (deleteBtn) {
        e.preventDefault();
        e.stopPropagation();
        this.deleteShortcut(parseInt(deleteBtn.dataset.id));
        return;
      }

      const shortcutItem = e.target.closest('.shortcut-item');
      if (shortcutItem && !deleteBtn) {
        e.preventDefault();
        this.openShortcut(parseInt(shortcutItem.dataset.id));
      }

      const folderItem = e.target.closest('.folder-item');
      if (folderItem) {
        e.preventDefault();
        this.toggleFolder(parseInt(folderItem.dataset.id));
      }
    });

    this.grid.addEventListener('contextmenu', (e) => {
      const shortcutItem = e.target.closest('.shortcut-item');
      if (shortcutItem) {
        e.preventDefault();
        this.showShortcutContextMenu(e, parseInt(shortcutItem.dataset.id));
        return;
      }

      const folderItem = e.target.closest('.folder-item');
      if (folderItem) {
        e.preventDefault();
        this.showFolderContextMenu(e, parseInt(folderItem.dataset.id));
      }
    });

    document.addEventListener('click', () => this.hideContextMenu());
  },

  async loadData() {
    const savedShortcuts = await STORAGE.get('shortcuts');
    const savedFolders = await STORAGE.get('folders');
    this.shortcuts = savedShortcuts || DEFAULT_SHORTCUTS;
    this.folders = savedFolders || DEFAULT_FOLDERS;
    this.render();
  },

  render() {
    this.grid.innerHTML = '';
    
    const rootShortcuts = this.shortcuts.filter(s => !s.folderId);
    rootShortcuts.forEach(shortcut => {
      const item = this.createShortcutElement(shortcut);
      this.grid.appendChild(item);
    });

    this.folders.forEach(folder => {
      const folderItem = this.createFolderElement(folder);
      this.grid.appendChild(folderItem);

      if (folder.expanded) {
        const folderShortcuts = this.shortcuts.filter(s => s.folderId === folder.id);
        const shortcutsContainer = document.createElement('div');
        shortcutsContainer.className = 'folder-shortcuts';
        shortcutsContainer.dataset.folderId = folder.id;
        
        folderShortcuts.forEach(shortcut => {
          const item = this.createShortcutElement(shortcut);
          shortcutsContainer.appendChild(item);
        });
        
        this.grid.appendChild(shortcutsContainer);
      }
    });
  },

  createShortcutElement(shortcut) {
    const div = document.createElement('div');
    div.className = 'shortcut-item';
    div.dataset.id = shortcut.id;
    div.draggable = true;

    const iconDiv = document.createElement('div');
    iconDiv.className = 'shortcut-icon';

    if (shortcut.icon) {
      const img = document.createElement('img');
      img.src = shortcut.icon;
      img.onerror = () => {
        img.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23667eea"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>';
      };
      iconDiv.appendChild(img);
    } else {
      iconDiv.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>`;
    }

    const nameSpan = document.createElement('span');
    nameSpan.className = 'shortcut-name';
    nameSpan.textContent = shortcut.name;

    const deleteBtn = document.createElement('div');
    deleteBtn.className = 'shortcut-delete';
    deleteBtn.textContent = '×';
    deleteBtn.dataset.id = shortcut.id;
    deleteBtn.title = '删除';

    div.appendChild(iconDiv);
    div.appendChild(nameSpan);
    div.appendChild(deleteBtn);

    div.addEventListener('dragstart', (e) => {
      this.draggedItem = { type: 'shortcut', data: shortcut };
      div.style.opacity = '0.5';
    });

    div.addEventListener('dragend', () => {
      this.draggedItem = null;
      div.style.opacity = '1';
      document.querySelectorAll('.shortcut-item, .folder-item').forEach(item => {
        item.style.border = 'none';
      });
    });

    div.addEventListener('dragover', (e) => {
      e.preventDefault();
      div.style.border = '2px dashed rgba(255,255,255,0.5)';
    });

    div.addEventListener('dragleave', () => {
      div.style.border = 'none';
    });

    div.addEventListener('drop', (e) => {
      e.preventDefault();
      div.style.border = 'none';
      if (this.draggedItem) {
        this.handleDrop(this.draggedItem, { type: 'shortcut', id: shortcut.id });
      }
    });

    return div;
  },

  createFolderElement(folder) {
    const div = document.createElement('div');
    div.className = 'folder-item';
    div.dataset.id = folder.id;
    div.draggable = true;

    const iconDiv = document.createElement('div');
    iconDiv.className = 'folder-icon';
    iconDiv.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="40" height="40"><path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/></svg>`;

    const nameSpan = document.createElement('span');
    nameSpan.className = 'folder-name';
    nameSpan.textContent = folder.name;

    const arrowIcon = document.createElement('div');
    arrowIcon.className = 'folder-arrow';
    arrowIcon.innerHTML = folder.expanded 
      ? '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z"/></svg>'
      : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6-1.41-1.41z"/></svg>';

    div.appendChild(iconDiv);
    div.appendChild(nameSpan);
    div.appendChild(arrowIcon);

    div.addEventListener('dragstart', (e) => {
      this.draggedItem = { type: 'folder', data: folder };
      div.style.opacity = '0.5';
    });

    div.addEventListener('dragend', () => {
      this.draggedItem = null;
      div.style.opacity = '1';
      document.querySelectorAll('.shortcut-item, .folder-item').forEach(item => {
        item.style.border = 'none';
      });
    });

    div.addEventListener('dragover', (e) => {
      e.preventDefault();
      div.style.border = '2px dashed rgba(255,255,255,0.5)';
    });

    div.addEventListener('dragleave', () => {
      div.style.border = 'none';
    });

    div.addEventListener('drop', (e) => {
      e.preventDefault();
      div.style.border = 'none';
      if (this.draggedItem) {
        this.handleDrop(this.draggedItem, { type: 'folder', id: folder.id });
      }
    });

    return div;
  },

  handleDrop(draggedItem, target) {
    if (draggedItem.type === 'shortcut' && target.type === 'folder') {
      this.moveShortcutToFolder(draggedItem.data.id, target.id);
    } else if (draggedItem.type === 'shortcut' && target.type === 'shortcut') {
      this.reorderShortcuts(draggedItem.data.id, target.id);
    }
  },

  moveShortcutToFolder(shortcutId, folderId) {
    const shortcut = this.shortcuts.find(s => s.id === shortcutId);
    if (shortcut) {
      shortcut.folderId = folderId;
      STORAGE.set('shortcuts', this.shortcuts);
      this.render();
    }
  },

  toggleFolder(folderId) {
    const folder = this.folders.find(f => f.id === folderId);
    if (folder) {
      folder.expanded = !folder.expanded;
      STORAGE.set('folders', this.folders);
      this.render();
    }
  },

  openShortcut(id) {
    const shortcut = this.shortcuts.find(s => s.id === id);
    if (shortcut) {
      if (typeof chrome !== 'undefined' && chrome.tabs) {
        chrome.tabs.create({ url: shortcut.url });
      } else {
        window.open(shortcut.url, '_blank');
      }
    }
  },

  reorderShortcuts(draggedId, targetId) {
    const draggedIndex = this.shortcuts.findIndex(s => s.id === draggedId);
    const targetIndex = this.shortcuts.findIndex(s => s.id === targetId);

    if (draggedIndex !== -1 && targetIndex !== -1) {
      const [draggedItem] = this.shortcuts.splice(draggedIndex, 1);
      this.shortcuts.splice(targetIndex, 0, draggedItem);
      STORAGE.set('shortcuts', this.shortcuts);
      this.render();
    }
  },

  loadIconCache() {
    const cached = localStorage.getItem('iconCache');
    if (cached) {
      try {
        this.iconCache = JSON.parse(cached);
      } catch (e) {
        this.iconCache = {};
      }
    }
  },

  saveIconCache() {
    localStorage.setItem('iconCache', JSON.stringify(this.iconCache));
  },

  async getFavicon(url) {
    try {
      const urlObj = new URL(url);
      const hostname = urlObj.hostname;
      
      if (this.iconCache[hostname]) {
        return this.iconCache[hostname];
      }

      const faviconUrl = `${urlObj.protocol}//${hostname}/favicon.ico`;
      
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          this.iconCache[hostname] = faviconUrl;
          this.saveIconCache();
          resolve(faviconUrl);
        };
        img.onerror = () => {
          resolve('');
        };
        img.src = faviconUrl;
      });
    } catch (e) {
      return '';
    }
  },

  openModal() {
    this.modal.classList.add('active');
    this.nameInput.value = '';
    this.urlInput.value = '';
    this.iconInput.value = '';
    this.populateFolderSelect();
    this.nameInput.focus();
  },

  openFolderModal() {
    const folderName = prompt('请输入文件夹名称：');
    if (folderName && folderName.trim()) {
      this.createFolder(folderName.trim());
    }
  },

  populateFolderSelect() {
    this.folderSelect.innerHTML = '<option value="">无文件夹</option>';
    this.folders.forEach(folder => {
      const option = document.createElement('option');
      option.value = folder.id;
      option.textContent = folder.name;
      this.folderSelect.appendChild(option);
    });
  },

  closeModal() {
    this.modal.classList.remove('active');
    this.editingId = null;
    this.saveBtn.textContent = '保存';
  },

  async saveShortcut() {
    const name = this.nameInput.value.trim();
    let url = this.urlInput.value.trim();
    let icon = this.iconInput.value.trim();
    const folderId = this.folderSelect.value ? parseInt(this.folderSelect.value) : null;

    if (!name || !url) {
      alert('请填写名称和网址');
      return;
    }

    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }

    if (!icon) {
      icon = await this.getFavicon(url);
    }

    if (this.editingId) {
      await this.updateShortcut(name, url, icon, folderId);
    } else {
      const newShortcut = {
        id: Date.now(),
        name,
        url,
        icon,
        folderId
      };
      this.shortcuts.push(newShortcut);
      await STORAGE.set('shortcuts', this.shortcuts);
      this.render();
      this.closeModal();
    }
  },

  async updateShortcut(name, url, icon, folderId) {
    const index = this.shortcuts.findIndex(s => s.id === this.editingId);
    if (index !== -1) {
      this.shortcuts[index] = {
        ...this.shortcuts[index],
        name,
        url,
        icon,
        folderId
      };
      await STORAGE.set('shortcuts', this.shortcuts);
      this.render();
      this.closeModal();
    }
  },

  async deleteShortcut(id) {
    if (confirm('确定要删除这个快捷方式吗？')) {
      this.shortcuts = this.shortcuts.filter(s => s.id !== id);
      await STORAGE.set('shortcuts', this.shortcuts);
      this.render();
    }
  },

  createFolder(name) {
    const newFolder = {
      id: Date.now(),
      name,
      icon: 'folder',
      expanded: true
    };
    this.folders.push(newFolder);
    STORAGE.set('folders', this.folders);
    this.render();
  },

  async deleteFolder(id) {
    const folder = this.folders.find(f => f.id === id);
    if (folder) {
      const shortcutCount = this.shortcuts.filter(s => s.folderId === id).length;
      if (confirm(`确定要删除文件夹"${folder.name}"吗？文件夹内有${shortcutCount}个快捷方式。`)) {
        this.shortcuts = this.shortcuts.map(s => {
          if (s.folderId === id) {
            return { ...s, folderId: null };
          }
          return s;
        });
        this.folders = this.folders.filter(f => f.id !== id);
        await STORAGE.set('shortcuts', this.shortcuts);
        await STORAGE.set('folders', this.folders);
        this.render();
      }
    }
  },

  async renameFolder(id, newName) {
    const folder = this.folders.find(f => f.id === id);
    if (folder && newName && newName.trim()) {
      folder.name = newName.trim();
      await STORAGE.set('folders', this.folders);
      this.render();
    }
  },

  showShortcutContextMenu(e, id) {
    const existingMenu = document.querySelector('.context-menu');
    if (existingMenu) {
      existingMenu.remove();
    }

    const menu = document.createElement('div');
    menu.className = 'context-menu';
    menu.style.left = `${e.clientX}px`;
    menu.style.top = `${e.clientY}px`;

    const menuItems = [
      { text: '在新标签页打开', action: () => this.openShortcut(id) },
      { text: '编辑', action: () => this.editShortcut(id) },
      { text: '移动到文件夹', action: () => this.moveToFolder(id) },
      { text: '复制网址', action: () => this.copyUrl(id) },
      { text: '删除', action: () => this.deleteShortcut(id) }
    ];

    menuItems.forEach(item => {
      const menuItem = document.createElement('div');
      menuItem.className = 'context-menu-item';
      menuItem.textContent = item.text;
      menuItem.addEventListener('click', (e) => {
        e.stopPropagation();
        item.action();
      });
      menu.appendChild(menuItem);
    });

    document.body.appendChild(menu);
  },

  showFolderContextMenu(e, id) {
    const existingMenu = document.querySelector('.context-menu');
    if (existingMenu) {
      existingMenu.remove();
    }

    const menu = document.createElement('div');
    menu.className = 'context-menu';
    menu.style.left = `${e.clientX}px`;
    menu.style.top = `${e.clientY}px`;

    const menuItems = [
      { text: '重命名', action: () => this.renameFolderPrompt(id) },
      { text: '删除文件夹', action: () => this.deleteFolder(id) }
    ];

    menuItems.forEach(item => {
      const menuItem = document.createElement('div');
      menuItem.className = 'context-menu-item';
      menuItem.textContent = item.text;
      menuItem.addEventListener('click', (e) => {
        e.stopPropagation();
        item.action();
      });
      menu.appendChild(menuItem);
    });

    document.body.appendChild(menu);
  },

  hideContextMenu() {
    const menu = document.querySelector('.context-menu');
    if (menu) {
      menu.remove();
    }
  },

  editShortcut(id) {
    const shortcut = this.shortcuts.find(s => s.id === id);
    if (shortcut) {
      this.editingId = id;
      this.nameInput.value = shortcut.name;
      this.urlInput.value = shortcut.url;
      this.iconInput.value = shortcut.icon || '';
      this.populateFolderSelect();
      this.folderSelect.value = shortcut.folderId || '';
      this.saveBtn.textContent = '更新';
      this.modal.classList.add('active');
    }
  },

  moveToFolder(id) {
    const folderOptions = ['无文件夹', ...this.folders.map(f => f.name)];
    const selection = prompt(`选择目标文件夹（输入序号）：\n${folderOptions.map((f, i) => `${i}. ${f}`).join('\n')}`);
    
    if (selection !== null) {
      const index = parseInt(selection);
      if (!isNaN(index) && index >= 0 && index < folderOptions.length) {
        const shortcut = this.shortcuts.find(s => s.id === id);
        if (shortcut) {
          shortcut.folderId = index === 0 ? null : this.folders[index - 1].id;
          STORAGE.set('shortcuts', this.shortcuts);
          this.render();
        }
      }
    }
  },

  renameFolderPrompt(id) {
    const folder = this.folders.find(f => f.id === id);
    if (folder) {
      const newName = prompt('请输入新的文件夹名称：', folder.name);
      if (newName !== null && newName.trim()) {
        this.renameFolder(id, newName);
      }
    }
  },

  async copyUrl(id) {
    const shortcut = this.shortcuts.find(s => s.id === id);
    if (shortcut) {
      try {
        await navigator.clipboard.writeText(shortcut.url);
        alert('网址已复制到剪贴板');
      } catch (e) {
        const textarea = document.createElement('textarea');
        textarea.value = shortcut.url;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        alert('网址已复制到剪贴板');
      }
    }
  },

  async exportShortcuts() {
    const data = JSON.stringify({
      shortcuts: this.shortcuts,
      folders: this.folders
    }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shortcuts-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  },

  async importShortcuts(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const data = JSON.parse(e.target.result);
          if (data.shortcuts && Array.isArray(data.shortcuts)) {
            this.shortcuts = data.shortcuts;
            if (data.folders && Array.isArray(data.folders)) {
              this.folders = data.folders;
            }
            await STORAGE.set('shortcuts', this.shortcuts);
            await STORAGE.set('folders', this.folders);
            this.render();
            resolve(true);
          } else {
            reject('无效的文件格式');
          }
        } catch (error) {
          reject('文件解析失败');
        }
      };
      reader.onerror = () => reject('文件读取失败');
      reader.readAsText(file);
    });
  },

  async handleImport(e) {
    const file = e.target.files[0];
    if (file) {
      try {
        await this.importShortcuts(file);
        alert('快捷方式导入成功');
      } catch (error) {
        alert(`导入失败: ${error}`);
      }
    }
    this.importFileInput.value = '';
  }
};