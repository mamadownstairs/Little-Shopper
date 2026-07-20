// 資料存取：全部存在此裝置的 localStorage，每支手機各自獨立
const Store = {
  KEY: 'kid-shopper-v1',
  data: null,

  load() {
    try { this.data = JSON.parse(localStorage.getItem(this.KEY)); } catch (e) { this.data = null; }
    if (!this.data || typeof this.data !== 'object') this.data = {};
    if (!Array.isArray(this.data.lists)) this.data.lists = [];
    this.data.settings = Object.assign(
      { lang: 'zh', tts: true, sfx: true, voiceZh: '', voiceEn: '' },
      this.data.settings || {}
    );
    if (typeof this.data.trips !== 'number') this.data.trips = 0; // 完成採買次數
    return this.data;
  },

  save() {
    localStorage.setItem(this.KEY, JSON.stringify(this.data));
  },

  uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  },

  getList(id) {
    return this.data.lists.find(l => l.id === id) || null;
  },
};
