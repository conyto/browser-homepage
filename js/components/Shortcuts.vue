const { defineComponent, ref, computed, onMounted, h } = Vue;

const ShortcutsComponent = defineComponent({
  name: 'ShortcutsComponent',
  template: `
    <div class="shortcuts-container">
      <div class="shortcuts-header">
        <span class="shortcuts-title">快捷方式</span>
        <div class="shortcuts-actions">
          <el-button size="small" @click="handleExport">导出</el-button>
          <el-button size="small" @click="handleImport">导入</el-button>
          <el-button size="small" @click="handleAddFolder">📁</el-button>
          <el-button type="primary" size="small" @click="handleAddShortcut">+</el-button>
        </div>
      </div>
      
      <div class="shortcuts-grid">
        <div v-for="folder in folders" :key="'folder-' + folder.id" class="folder-section">
          <div class="folder-item" @click="toggleFolder(folder.id)">
            <div class="folder-icon">
              <svg viewBox="0 0 24 24" fill="currentColor" width="40" height="40">
                <path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/>
              </svg>
            </div>
            <span class="folder-name">{{ folder.name }}</span>
            <div class="folder-arrow">
              <svg v-if="!folder.expanded" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                <path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 1.41-1.41z"/>
              </svg>
              <svg v-else viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-1.41-1.41z"/>
              </svg>
            </div>
          </div>
          
          <div v-if="folder.expanded" class="folder-shortcuts">
            <div 
              v-for="shortcut in getShortcutsInFolder(folder.id)"
              :key="'shortcut-' + shortcut.id"
              class="shortcut-item"
              @click="openShortcut(shortcut.url)"
              @contextmenu.prevent="showContextMenu($event, shortcut)"
            >
              <div class="shortcut-icon">
                <img v-if="shortcut.icon" :src="shortcut.icon" :alt="shortcut.name">
                <svg v-else viewBox="0 0 24 24" fill="currentColor" width="28" height="28">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-4.97 0-9-4.03-9-9s4.03-9 9-9c.83 0 1.5-.67 1.5-1.5 0-.83-.67-1.5-1.5-1.5zm-1.5 4.25h3v-6.75h-3v6.75z"/>
                </svg>
              </div>
              <span class="shortcut-name">{{ shortcut.name }}</span>
              <div class="shortcut-delete" @click.stop="deleteShortcut(shortcut.id)">×</div>
            </div>
          </div>
        </div>
        
        <div v-for="shortcut in rootShortcuts" :key="'shortcut-' + shortcut.id" class="shortcut-item" @click="openShortcut(shortcut.url)">
          <div class="shortcut-icon">
            <img v-if="shortcut.icon" :src="shortcut.icon" :alt="shortcut.name">
            <svg v-else viewBox="0 0 24 24" fill="currentColor" width="28" height="28">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-4.97 0-9-4.03-9-9s4.03-9 9-9c.83 0 1.5-.67 1.5-1.5 0-.83-.67-1.5-1.5-1.5zm-1.5 4.25h3v-6.75h-3v6.75z"/>
            </svg>
          </div>
          <span class="shortcut-name">{{ shortcut.name }}</span>
          <div class="shortcut-delete" @click.stop="deleteShortcut(shortcut.id)">×</div>
        </div>
      </div>
      
      <input type="file" ref="fileInput" accept=".json" style="display: none;" @change="handleFileImport">
      
      <el-dialog v-model="dialogVisible" :title="dialogTitle" width="400px">
        <el-form :model="formData" label-width="80px">
          <el-form-item label="名称">
            <el-input v-model="formData.name" placeholder="例如：百度"/>
          </el-form-item>
          <el-form-item label="网址">
            <el-input v-model="formData.url" placeholder="例如：https://www.baidu.com"/>
          </el-form-item>
          <el-form-item label="图标URL">
            <el-input v-model="formData.icon" placeholder="留空自动获取网站图标"/>
          </el-form-item>
          <el-form-item label="文件夹">
            <el-select v-model="formData.folderId" placeholder="选择文件夹">
              <el-option label="无文件夹" value=""/>
              <el-option 
                v-for="folder in folders" 
                :key="folder.id" 
                :label="folder.name" 
                :value="folder.id"
              />
            </el-select>
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="saveShortcut">{{ editingId ? '更新' : '保存' }}</el-button>
        </template>
      </el-dialog>
    </div>
  `,
  setup() {
    const shortcuts = ref([]);
    const folders = ref([]);
    const dialogVisible = ref(false);
    const dialogTitle = ref('添加快捷方式');
    const formData = ref({
      name: '',
      url: '',
      icon: '',
      folderId: ''
    });
    const editingId = ref(null);
    const fileInput = ref(null);

    const rootShortcuts = computed(() => {
      return shortcuts.value.filter(s => !s.folderId);
    });

    async function loadData() {
      const [savedShortcuts, savedFolders] = await Promise.all([
        STORAGE.get('shortcuts'),
        STORAGE.get('folders')
      ]);

      shortcuts.value = savedShortcuts || DEFAULT_SHORTCUTS;
      folders.value = savedFolders || DEFAULT_FOLDERS;
    }

    function getShortcutsInFolder(folderId) {
      return shortcuts.value.filter(s => s.folderId === folderId);
    }

    function toggleFolder(folderId) {
      const folder = folders.value.find(f => f.id === folderId);
      if (folder) {
        folder.expanded = !folder.expanded;
        saveFolders();
      }
    }

    function openShortcut(url) {
      if (typeof chrome !== 'undefined' && chrome.tabs) {
        chrome.tabs.create({ url: url });
      } else {
        window.open(url, '_blank');
      }
    }

    function handleAddShortcut() {
      dialogTitle.value = '添加快捷方式';
      formData.value = { name: '', url: '', icon: '', folderId: '' };
      editingId.value = null;
      dialogVisible.value = true;
    }

    function editShortcut(shortcut) {
      dialogTitle.value = '编辑快捷方式';
      formData.value = { ...shortcut };
      editingId.value = shortcut.id;
      dialogVisible.value = true;
    }

    async function saveShortcut() {
      if (!formData.value.name || !formData.value.url) {
        ElementPlus.ElMessage.warning('请填写名称和网址');
        return;
      }

      if (editingId.value) {
        const index = shortcuts.value.findIndex(s => s.id === editingId.value);
        if (index !== -1) {
          shortcuts.value[index] = {
            ...formData.value,
            id: editingId.value
          };
        }
      } else {
        const newId = Date.now();
        shortcuts.value.push({
          ...formData.value,
          id: newId
        });
      }

      await STORAGE.set('shortcuts', shortcuts.value);
      dialogVisible.value = false;
      ElementPlus.ElMessage.success(editingId.value ? '快捷方式已更新' : '快捷方式已添加');
    }

    async function deleteShortcut(id) {
      shortcuts.value = shortcuts.value.filter(s => s.id !== id);
      await STORAGE.set('shortcuts', shortcuts.value);
      ElementPlus.ElMessage.success('快捷方式已删除');
    }

    function handleAddFolder() {
      const name = prompt('请输入文件夹名称：', '新文件夹');
      if (name && name.trim()) {
        const newFolder = {
          id: Date.now(),
          name: name.trim(),
          icon: 'folder',
          expanded: true
        };
        folders.value.push(newFolder);
        saveFolders();
        ElementPlus.ElMessage.success('文件夹已创建');
      }
    }

    async function saveFolders() {
      await STORAGE.set('folders', folders.value);
    }

    function handleExport() {
      const data = { shortcuts: shortcuts.value, folders: folders.value };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'shortcuts.json';
      a.click();
      URL.revokeObjectURL(url);
      ElementPlus.ElMessage.success('导出成功');
    }

    function handleImport() {
      fileInput.value?.click();
    }

    function handleFileImport(event) {
      const file = event.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const data = JSON.parse(e.target.result);
          if (data.shortcuts) {
            shortcuts.value = data.shortcuts;
            await STORAGE.set('shortcuts', shortcuts.value);
          }
          if (data.folders) {
            folders.value = data.folders;
            await STORAGE.set('folders', folders.value);
          }
          ElementPlus.ElMessage.success('导入成功');
        } catch (error) {
          ElementPlus.ElMessage.error('导入失败，文件格式错误');
        }
      };
      reader.readAsText(file);
      event.target.value = '';
    }

    onMounted(() => {
      loadData();
    });

    return {
      shortcuts,
      folders,
      rootShortcuts,
      dialogVisible,
      dialogTitle,
      formData,
      editingId,
      fileInput,
      getShortcutsInFolder,
      toggleFolder,
      openShortcut,
      handleAddShortcut,
      editShortcut,
      saveShortcut,
      deleteShortcut,
      handleAddFolder,
      handleExport,
      handleImport,
      handleFileImport
    };
  }
});

window.ShortcutsComponent = ShortcutsComponent;