// 大人模式：清單管理、設定、頁籤導覽
const $ = sel => document.querySelector(sel);

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ── 介面文字（中/英；雙語模式介面用中文） ──
const STR = {
  appTitle:    ['Carty', 'Carty'],
  tabLists:    ['清單', 'Lists'],
  tabGo:       ['去買菜', 'Shop!'],
  tabSettings: ['設定', 'Settings'],
  newList:     ['＋ 新增清單', '＋ New List'],
  listNamePH:  ['例如：這週買菜', 'e.g. Weekly groceries'],
  newListTitle: ['新增清單', 'New List'],
  create:      ['建立', 'Create'],
  cancel:      ['取消', 'Cancel'],
  save:        ['儲存', 'Save'],
  addItemPH:   ['輸入品名，例如：蘋果', 'Type an item, e.g. apple'],
  addCustom:   ['新增', 'Add'],
  importBtn:   ['匯入', 'Import'],
  importTitle: ['匯入清單文字', 'Import list text'],
  importHint:  ['一行一個品項，可加數量，例如：<br>蘋果 x3<br>牛奶<br>雞蛋 2', 'One item per line, quantity optional:<br>Apple x3<br>Milk<br>Eggs 2'],
  importFile:  ['或選擇 .txt 檔案：', 'or choose a .txt file:'],
  importDone:  ['已匯入', 'Imported'],
  importMatched: ['項（自動配圖', 'items ('],
  importCustom: ['項為自訂）', 'custom)'],
  rename:      ['✏️ 重新命名', '✏️ Rename'],
  resetChecks: ['↩️ 重設勾選', '↩️ Reset checkmarks'],
  deleteList:  ['🗑️ 刪除清單', '🗑️ Delete list'],
  confirmDel:  ['確定要刪除這份清單嗎？', 'Delete this list?'],
  confirmDelBtn: ['刪除', 'Delete'],
  moveCat:     ['📂 移動分類', '📂 Change category'],
  moveCatTitle: ['移到哪個分類？', 'Move to which category?'],
  deleteItem:  ['🗑️ 刪除品項', '🗑️ Delete item'],
  renameItem:  ['✏️ 改名稱', '✏️ Edit name'],
  renameItemTitle: ['修改品項名稱', 'Edit item name'],
  nameZh:      ['中文名稱', 'Chinese name'],
  nameEn:      ['英文名稱', 'English name'],
  selectBtn:   ['選取', 'Select'],
  cancelSelect: ['取消選取', 'Cancel select'],
  selectedCount: ['已選 %n 項', '%n selected'],
  bulkDelete:  ['🗑️ 刪除', '🗑️ Delete'],
  bulkMove:    ['📂 移動分類', '📂 Move'],
  confirmBulkDel: ['確定要刪除選取的品項嗎？', 'Delete selected items?'],
  goTitle:     ['選一份清單，出發買菜！', 'Pick a list & go!'],
  goStart:     ['出發 ▶', 'Go ▶'],
  noLists:     ['還沒有清單，先到「清單」頁建立一份吧！', 'No lists yet — create one in the Lists tab!'],
  emptyList:   ['清單是空的，輸入品名加一些東西吧！', 'This list is empty — add some items!'],
  emptyLists:  ['建立第一份買菜清單吧！', 'Create your first shopping list!'],
  itemsUnit:   ['項', 'items'],
  doneOf:      ['已完成', 'done'],
  settLang:    ['語言', 'Language'],
  langZh:      ['中文', '中文'],
  langEn:      ['English', 'English'],
  langBoth:    ['中英雙語', 'Bilingual'],
  settTts:     ['點選時發音', 'Speak on tap'],
  settSfx:     ['音效', 'Sound effects'],
  settVoiceZh: ['中文發音語音', 'Chinese voice'],
  settVoiceEn: ['英文發音語音', 'English voice'],
  voiceDefault: ['自動選擇', 'Auto'],
  testVoice:   ['🔊 測試發音', '🔊 Test voice'],
  settTrips:   ['完成採買次數', 'Trips completed'],
  dataNote:    ['資料只儲存在這支裝置的瀏覽器裡。', 'Data is stored only on this device.'],
};
function T(key) {
  const s = STR[key];
  return Store.data.settings.lang === 'en' ? s[1] : s[0];
}

function catById(id) { return CATEGORIES.find(c => c.id === id) || CATEGORIES[CATEGORIES.length - 1]; }
function catName(c) { return Store.data.settings.lang === 'en' ? c.en : c.zh; }
function catOrder(id) { return CATEGORIES.findIndex(c => c.id === id); }

function itemName(item) {
  const lang = Store.data.settings.lang;
  if (lang === 'en') return item.en || item.zh;
  return item.zh;
}
function itemSubName(item) {
  // 雙語模式下的第二行（英文）
  if (Store.data.settings.lang !== 'both') return '';
  return item.en && item.en !== item.zh ? item.en : '';
}
function thumbHTML(item, cls) {
  const file = item.catId && typeof CATALOG_IMAGES !== 'undefined' && CATALOG_IMAGES[item.catId];
  if (file) return `<div class="${cls}"><img src="img/catalog/${file}" alt="" loading="lazy"></div>`;
  return `<div class="${cls}"><span class="emoji">${item.emoji || '🛍️'}</span></div>`;
}

// ── 彈窗 ──
function openModal(html, center) {
  $('#modal-root').innerHTML =
    `<div class="modal-overlay${center ? ' center' : ''}" onclick="if(event.target===this)closeModal()"><div class="modal-sheet">${html}</div></div>`;
}
function closeModal() { $('#modal-root').innerHTML = ''; }

let _sheetActions = [];
function openSheet(title, actions) {
  _sheetActions = actions;
  const btns = actions.map((a, i) =>
    `<button class="sheet-btn${a.danger ? ' danger' : ''}" onclick="runSheetAction(${i})">${a.label}</button>`).join('');
  openModal(`${title ? `<h3>${esc(title)}</h3>` : ''}${btns}<button class="sheet-btn cancel" onclick="closeModal()">${T('cancel')}</button>`);
}
function runSheetAction(i) { closeModal(); _sheetActions[i] && _sheetActions[i].run(); }

// ── App 主體 ──
const App = {
  tab: 'lists',
  openListId: null, // 非 null 時清單頁顯示清單內容
  query: '',
  selectMode: false,
  selected: new Set(),

  init() {
    Store.load();
    this.renderTabbar();
    this.render();
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
    if ('speechSynthesis' in window) {
      Speech.loadVoices();
      speechSynthesis.onvoiceschanged = () => {
        Speech.loadVoices();
        if (this.tab === 'settings') this.render();
      };
    }
  },

  renderTabbar() {
    $('#tabbar').innerHTML = ['lists', 'go', 'settings'].map(t => {
      const icons = { lists: '📝', go: '🛒', settings: '⚙️' };
      const labels = { lists: T('tabLists'), go: T('tabGo'), settings: T('tabSettings') };
      return `<button class="${this.tab === t ? 'active' : ''}" onclick="App.showTab('${t}')"><span class="ticon">${icons[t]}</span>${labels[t]}</button>`;
    }).join('');
  },

  showTab(t) {
    this.tab = t;
    if (t !== 'lists') this.openListId = null;
    this.render();
  },

  render() {
    this.renderTabbar();
    ['lists', 'go', 'settings'].forEach(t => $('#view-' + t).classList.toggle('hidden', this.tab !== t));
    if (this.tab === 'lists') this.openListId ? this.renderDetail() : this.renderLists();
    if (this.tab === 'go') this.renderGo();
    if (this.tab === 'settings') this.renderSettings();
    window.scrollTo(0, 0);
  },

  // ── 清單總覽 ──
  renderLists() {
    const lists = Store.data.lists;
    const cards = lists.map(l => {
      const done = l.items.filter(i => i.checked).length;
      const meta = `${l.items.length} ${T('itemsUnit')}` + (done ? ` ・ ✅ ${done}/${l.items.length}` : '');
      return `<div class="list-card">
        <div class="info" onclick="App.openList('${l.id}')">
          <div class="name">${esc(l.name)}</div>
          <div class="meta">${meta}</div>
        </div>
        <button class="go-btn" onclick="Shopping.start('${l.id}')">🛒 ${T('tabGo')}</button>
        <button class="more-btn" onclick="App.listMenu('${l.id}')">⋯</button>
      </div>`;
    }).join('');
    $('#view-lists').innerHTML = `<h1>${T('appTitle')} 🛒</h1>
      ${cards || `<div class="empty-hint"><span class="big">🧺</span>${T('emptyLists')}</div>`}
      <button class="big-btn" onclick="App.newListModal()">${T('newList')}</button>`;
  },

  newListModal() {
    openModal(`<h3>${T('newListTitle')}</h3>
      <input type="text" id="new-list-name" placeholder="${T('listNamePH')}" autocomplete="off">
      <div class="row-btns">
        <button class="big-btn secondary" onclick="closeModal()">${T('cancel')}</button>
        <button class="big-btn" onclick="App.createList()">${T('create')}</button>
      </div>`, true);
    setTimeout(() => $('#new-list-name').focus(), 50);
  },

  createList() {
    const name = $('#new-list-name').value.trim() ||
      new Date().toLocaleDateString(Store.data.settings.lang === 'en' ? 'en-US' : 'zh-TW', { month: 'numeric', day: 'numeric' }) + (Store.data.settings.lang === 'en' ? ' Groceries' : ' 買菜');
    const list = { id: Store.uid(), name, items: [], createdAt: Date.now() };
    Store.data.lists.unshift(list);
    Store.save();
    closeModal();
    this.openList(list.id);
  },

  listMenu(id) {
    const list = Store.getList(id);
    openSheet(list.name, [
      { label: T('rename'), run: () => this.renameModal(id) },
      { label: T('resetChecks'), run: () => { list.items.forEach(i => i.checked = false); Store.save(); this.render(); } },
      { label: T('deleteList'), danger: true, run: () => this.confirmDeleteList(id) },
    ]);
  },

  confirmDeleteList(id) {
    openSheet(T('confirmDel'), [
      { label: T('confirmDelBtn'), danger: true, run: () => {
        Store.data.lists = Store.data.lists.filter(l => l.id !== id);
        if (this.openListId === id) this.openListId = null;
        Store.save(); this.render();
      } },
    ]);
  },

  renameModal(id) {
    const list = Store.getList(id);
    openModal(`<h3>${T('rename')}</h3>
      <input type="text" id="rename-input" value="${esc(list.name)}">
      <div class="row-btns">
        <button class="big-btn secondary" onclick="closeModal()">${T('cancel')}</button>
        <button class="big-btn" onclick="App.doRename('${id}')">${T('save')}</button>
      </div>`, true);
    setTimeout(() => $('#rename-input').focus(), 50);
  },

  doRename(id) {
    const v = $('#rename-input').value.trim();
    if (v) { Store.getList(id).name = v; Store.save(); }
    closeModal(); this.render();
  },

  // ── 清單內容 ──
  openList(id) { this.openListId = id; this.query = ''; this.selectMode = false; this.selected = new Set(); this.tab = 'lists'; this.render(); },
  closeList() { this.openListId = null; this.selectMode = false; this.selected = new Set(); this.render(); },

  toggleSelectMode() {
    this.selectMode = !this.selectMode;
    this.selected = new Set();
    this.render();
  },

  toggleSelectItem(itemId) {
    if (this.selected.has(itemId)) this.selected.delete(itemId); else this.selected.add(itemId);
    this.render();
  },

  bulkDelete() {
    openSheet(T('confirmBulkDel'), [
      { label: T('confirmDelBtn'), danger: true, run: () => {
        const list = Store.getList(this.openListId);
        list.items = list.items.filter(i => !this.selected.has(i.id));
        this.selected = new Set();
        this.selectMode = false;
        Store.save(); this.render();
      } },
    ]);
  },

  bulkMoveModal() {
    openSheet(T('moveCatTitle'), CATEGORIES.map(c => ({
      label: `${c.emoji} ${catName(c)}`,
      run: () => {
        const list = Store.getList(this.openListId);
        list.items.forEach(i => { if (this.selected.has(i.id)) i.cat = c.id; });
        this.selected = new Set();
        this.selectMode = false;
        Store.save(); this.render();
      },
    })));
  },

  renderDetail() {
    const list = Store.getList(this.openListId);
    if (!list) { this.openListId = null; return this.renderLists(); }

    // 依固定分類順序分組
    const groups = CATEGORIES.map(c => ({ cat: c, items: list.items.filter(i => i.cat === c.id) }))
      .filter(g => g.items.length);
    const sel = this.selectMode;
    const rows = groups.map(g => `
      <div class="cat-header">${g.cat.emoji} ${catName(g.cat)} <span class="count">${g.items.length}</span></div>
      ${g.items.map(i => `
        <div class="item-row${i.checked ? ' checked' : ''}${sel ? ' selectable' : ''}${sel && this.selected.has(i.id) ? ' selected' : ''}"
          ${sel ? `onclick="App.toggleSelectItem('${i.id}')"` : ''}>
          ${sel ? `<span class="select-check">${this.selected.has(i.id) ? '✅' : '⬜️'}</span>` : ''}
          ${thumbHTML(i, 'thumb')}
          <div class="iname">${esc(itemName(i))}${itemSubName(i) ? `<span class="en">${esc(itemSubName(i))}</span>` : ''}</div>
          ${sel ? '' : `
          <div class="stepper">
            <button onclick="App.changeQty('${i.id}',-1)">−</button>
            <span class="qty">${i.qty}</span>
            <button onclick="App.changeQty('${i.id}',1)">＋</button>
          </div>
          <button class="more-btn" onclick="App.itemMenu('${i.id}')">⋯</button>`}
        </div>`).join('')}
    `).join('');

    $('#view-lists').innerHTML = `
      <div class="appbar">
        <button class="icon-btn" onclick="App.closeList()">←</button>
        <h1 onclick="App.renameModal('${list.id}')">${esc(list.name)}</h1>
        ${sel
          ? `<button class="icon-btn" title="${T('cancelSelect')}" onclick="App.toggleSelectMode()">✕</button>`
          : `<button class="icon-btn" title="${T('selectBtn')}" onclick="App.toggleSelectMode()">☑️</button>
             <button class="icon-btn" title="${T('importBtn')}" onclick="App.importModal()">📄</button>`}
      </div>
      ${sel ? '' : `<div class="add-box">
        <input type="text" id="add-input" placeholder="${T('addItemPH')}" autocomplete="off"
          value="${esc(this.query)}" oninput="App.onSearch(this.value)">
        <div class="suggestions hidden" id="suggestions"></div>
      </div>`}
      ${rows || `<div class="empty-hint"><span class="big">🍎</span>${T('emptyList')}</div>`}
      ${sel ? `<div class="bulk-bar">
        <span class="bulk-count">${T('selectedCount').replace('%n', this.selected.size)}</span>
        <button class="bulk-btn" ${this.selected.size ? '' : 'disabled'} onclick="App.bulkMoveModal()">${T('bulkMove')}</button>
        <button class="bulk-btn danger" ${this.selected.size ? '' : 'disabled'} onclick="App.bulkDelete()">${T('bulkDelete')}</button>
      </div>` : ''}`;
    if (!sel && this.query) this.renderSuggestions();
  },

  onSearch(v) {
    this.query = v;
    this.renderSuggestions();
  },

  renderSuggestions() {
    const box = $('#suggestions');
    const q = this.query.trim().toLowerCase();
    if (!q) { box.classList.add('hidden'); box.innerHTML = ''; return; }
    const matches = CATALOG
      .filter(c => c.zh.toLowerCase().includes(q) || c.en.toLowerCase().includes(q))
      .sort((a, b) => {
        const as = a.zh.toLowerCase().startsWith(q) || a.en.toLowerCase().startsWith(q) ? 0 : 1;
        const bs = b.zh.toLowerCase().startsWith(q) || b.en.toLowerCase().startsWith(q) ? 0 : 1;
        return as - bs;
      })
      .slice(0, 8);
    const rows = matches.map(c =>
      `<button class="suggestion" onmousedown="event.preventDefault()" onclick="App.addFromCatalog('${c.id}')">
        ${thumbHTML({ catId: c.id, emoji: c.emoji }, 'thumb')}
        <span>${Store.data.settings.lang === 'en' ? esc(c.en) : esc(c.zh)}</span>
        <span class="en">${Store.data.settings.lang === 'en' ? esc(c.zh) : esc(c.en)}</span>
      </button>`).join('');
    const custom = `<button class="suggestion custom" onmousedown="event.preventDefault()" onclick="App.addCustom()">
      ＋ ${T('addCustom')}「${esc(this.query.trim())}」</button>`;
    box.innerHTML = rows + custom;
    box.classList.remove('hidden');
  },

  _addItem(list, data, qty) {
    // 已存在同名品項 → 數量 +1
    const exist = list.items.find(i => (data.catId && i.catId === data.catId) || i.zh === data.zh);
    if (exist) { exist.qty += qty; return exist; }
    const item = {
      id: Store.uid(), catId: data.catId || null,
      zh: data.zh, en: data.en, cat: data.cat, emoji: data.emoji,
      qty, checked: false,
    };
    list.items.push(item);
    return item;
  },

  addFromCatalog(catalogId) {
    const c = CATALOG.find(x => x.id === catalogId);
    const list = Store.getList(this.openListId);
    this._addItem(list, { catId: c.id, zh: c.zh, en: c.en, cat: c.cat, emoji: c.emoji }, 1);
    Store.save();
    this.query = '';
    this.render();
    setTimeout(() => { const el = $('#add-input'); if (el) el.focus(); }, 30);
  },

  addCustom() {
    const name = this.query.trim();
    if (!name) return;
    const list = Store.getList(this.openListId);
    const matched = matchCatalog(name);
    if (matched) this._addItem(list, { catId: matched.id, zh: matched.zh, en: matched.en, cat: matched.cat, emoji: matched.emoji }, 1);
    else this._addItem(list, { zh: name, en: name, cat: 'other', emoji: '🛍️' }, 1);
    Store.save();
    this.query = '';
    this.render();
    setTimeout(() => { const el = $('#add-input'); if (el) el.focus(); }, 30);
  },

  changeQty(itemId, d) {
    const list = Store.getList(this.openListId);
    const item = list.items.find(i => i.id === itemId);
    item.qty += d;
    if (item.qty <= 0) list.items = list.items.filter(i => i.id !== itemId);
    Store.save();
    this.render();
  },

  itemMenu(itemId) {
    const list = Store.getList(this.openListId);
    const item = list.items.find(i => i.id === itemId);
    openSheet(itemName(item), [
      { label: T('renameItem'), run: () => this.renameItemModal(itemId) },
      { label: T('moveCat'), run: () => this.moveCatModal(itemId) },
      { label: T('deleteItem'), danger: true, run: () => {
        list.items = list.items.filter(i => i.id !== itemId);
        Store.save(); this.render();
      } },
    ]);
  },

  renameItemModal(itemId) {
    const list = Store.getList(this.openListId);
    const item = list.items.find(i => i.id === itemId);
    openModal(`<h3>${T('renameItemTitle')}</h3>
      <label class="field-label">${T('nameZh')}</label>
      <input type="text" id="rename-item-zh" value="${esc(item.zh)}">
      <label class="field-label">${T('nameEn')}</label>
      <input type="text" id="rename-item-en" value="${esc(item.en || '')}">
      <div class="row-btns">
        <button class="big-btn secondary" onclick="closeModal()">${T('cancel')}</button>
        <button class="big-btn" onclick="App.doRenameItem('${itemId}')">${T('save')}</button>
      </div>`, true);
    setTimeout(() => $('#rename-item-zh').focus(), 50);
  },

  doRenameItem(itemId) {
    const list = Store.getList(this.openListId);
    const item = list.items.find(i => i.id === itemId);
    const zh = $('#rename-item-zh').value.trim();
    const en = $('#rename-item-en').value.trim();
    if (zh) item.zh = zh;
    item.en = en || item.zh;
    Store.save();
    closeModal();
    this.render();
  },

  moveCatModal(itemId) {
    const list = Store.getList(this.openListId);
    const item = list.items.find(i => i.id === itemId);
    openSheet(T('moveCatTitle'), CATEGORIES.map(c => ({
      label: `${c.emoji} ${catName(c)}${item.cat === c.id ? ' ✓' : ''}`,
      run: () => { item.cat = c.id; Store.save(); this.render(); },
    })));
  },

  // ── 文字匯入 ──
  importModal() {
    openModal(`<h3>${T('importTitle')}</h3>
      <div class="modal-hint">${T('importHint')}</div>
      <textarea id="import-text"></textarea>
      <div class="modal-hint">${T('importFile')}</div>
      <input type="file" id="import-file" accept=".txt,text/plain">
      <div class="row-btns">
        <button class="big-btn secondary" onclick="closeModal()">${T('cancel')}</button>
        <button class="big-btn" onclick="App.doImport()">${T('importBtn')}</button>
      </div>`);
    $('#import-file').addEventListener('change', e => {
      const f = e.target.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => { $('#import-text').value = r.result; };
      r.readAsText(f);
    });
  },

  doImport() {
    const text = $('#import-text').value;
    const list = Store.getList(this.openListId);
    let total = 0, matched = 0;
    text.split(/\r?\n/).forEach(line => {
      line = line.trim().replace(/^[-•*・]\s*/, '');
      if (!line) return;
      // 解析「名稱 x3」「名稱*3」「名稱 3」
      const m = line.match(/^(.+?)(?:\s*[x×X＊*]\s*(\d+)|\s+(\d+))?$/);
      if (!m) return;
      const name = m[1].trim();
      const qty = parseInt(m[2] || m[3] || '1', 10) || 1;
      if (!name) return;
      const c = matchCatalog(name);
      if (c) { this._addItem(list, { catId: c.id, zh: c.zh, en: c.en, cat: c.cat, emoji: c.emoji }, qty); matched++; }
      else this._addItem(list, { zh: name, en: name, cat: 'other', emoji: '🛍️' }, qty);
      total++;
    });
    Store.save();
    closeModal();
    this.render();
    if (total) {
      const msg = Store.data.settings.lang === 'en'
        ? `Imported ${total} items (${matched} auto-matched with photos)`
        : `已匯入 ${total} 項（${matched} 項自動配圖）`;
      openModal(`<h3>✅ ${msg}</h3><button class="big-btn" onclick="closeModal()">OK</button>`, true);
    }
  },

  // ── 去買菜 ──
  renderGo() {
    const lists = Store.data.lists;
    const cards = lists.map(l => {
      const done = l.items.filter(i => i.checked).length;
      return `<div class="list-card" onclick="Shopping.start('${l.id}')">
        <div class="info">
          <div class="name">${esc(l.name)}</div>
          <div class="meta">${l.items.length} ${T('itemsUnit')}${done ? ` ・ ✅ ${done}/${l.items.length}` : ''}</div>
        </div>
        <button class="go-btn">${T('goStart')}</button>
      </div>`;
    }).join('');
    $('#view-go').innerHTML = `<h1>${T('goTitle')}</h1>
      ${cards || `<div class="empty-hint"><span class="big">🛒</span>${T('noLists')}</div>`}`;
  },

  // ── 設定 ──
  renderSettings() {
    const s = Store.data.settings;
    const seg = (val, label) =>
      `<button class="${s.lang === val ? 'active' : ''}" onclick="App.setLang('${val}')">${label}</button>`;
    const toggle = (key) =>
      `<button class="toggle ${s[key] ? 'on' : ''}" onclick="App.toggleSetting('${key}')"></button>`;
    $('#view-settings').innerHTML = `<h1>${T('tabSettings')}</h1>
      <div class="setting-group">
        <div class="setting-row">
          <span class="label">${T('settLang')}</span>
          <div class="segmented">${seg('zh', T('langZh'))}${seg('en', T('langEn'))}${seg('both', T('langBoth'))}</div>
        </div>
      </div>
      <div class="setting-group">
        <div class="setting-row"><span class="label">🔊 ${T('settTts')}</span>${toggle('tts')}</div>
        <div class="setting-row"><span class="label">🎵 ${T('settSfx')}</span>${toggle('sfx')}</div>
      </div>
      <div class="setting-group">
        <div class="setting-row">
          <span class="label">${T('settVoiceZh')}</span>
          <select class="voice-select" onchange="App.setVoice('voiceZh', this.value)">
            <option value="">${T('voiceDefault')}</option>
            ${Speech.voicesFor('zh').map(v => `<option value="${esc(v.name)}"${s.voiceZh === v.name ? ' selected' : ''}>${esc(v.name)}</option>`).join('')}
          </select>
        </div>
        <div class="setting-row">
          <span class="label">${T('settVoiceEn')}</span>
          <select class="voice-select" onchange="App.setVoice('voiceEn', this.value)">
            <option value="">${T('voiceDefault')}</option>
            ${Speech.voicesFor('en').map(v => `<option value="${esc(v.name)}"${s.voiceEn === v.name ? ' selected' : ''}>${esc(v.name)}</option>`).join('')}
          </select>
        </div>
      </div>
      <button class="big-btn secondary" onclick="App.testVoice()">${T('testVoice')}</button>
      <div class="setting-group" style="margin-top:14px">
        <div class="setting-row"><span class="label">🏆 ${T('settTrips')}</span><b>${Store.data.trips}</b></div>
      </div>
      <p class="modal-hint" style="text-align:center">${T('dataNote')}</p>`;
  },

  setLang(v) { Store.data.settings.lang = v; Store.save(); this.render(); },
  toggleSetting(k) { Store.data.settings[k] = !Store.data.settings[k]; Store.save(); this.render(); },
  setVoice(key, name) {
    Store.data.settings[key] = name;
    Store.save();
    if (key === 'voiceEn') Speech.say('Apple', 'en-US');
    else Speech.say('蘋果', 'zh-TW');
  },
  testVoice() {
    const on = Store.data.settings.tts;
    Store.data.settings.tts = true;
    Speech.speakItem({ zh: '蘋果', en: 'Apple' });
    Store.data.settings.tts = on;
    Speech.ding();
  },
};

// 品名比對內建圖庫（匯入與自訂新增共用）
function matchCatalog(name) {
  const q = name.toLowerCase();
  return CATALOG.find(c => c.zh === name || c.en.toLowerCase() === q)
    || CATALOG.find(c => q.includes(c.zh.toLowerCase()) || c.zh.toLowerCase().includes(q))
    || CATALOG.find(c => c.en.toLowerCase().includes(q))
    || null;
}

// 點擊其他地方時收起搜尋建議
document.addEventListener('click', e => {
  if (!e.target.closest('.add-box')) {
    const box = $('#suggestions');
    if (box) { box.classList.add('hidden'); }
  }
});

App.init();
