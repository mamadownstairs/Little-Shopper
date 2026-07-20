// 發音（Web Speech API）與音效（WebAudio 合成，不需音檔）
const Speech = {
  ctx: null,

  ensureCtx() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!this.ctx) this.ctx = new AC();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },

  tone(freq, start, dur, vol) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const t = ctx.currentTime + start;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  },

  ding() {
    if (!Store.data.settings.sfx || !this.ensureCtx()) return;
    this.tone(880, 0, 0.18, 0.25);
    this.tone(1318, 0.09, 0.25, 0.22);
  },

  undo() {
    if (!Store.data.settings.sfx || !this.ensureCtx()) return;
    this.tone(440, 0, 0.15, 0.18);
  },

  fanfare() {
    if (!Store.data.settings.sfx || !this.ensureCtx()) return;
    [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, i * 0.13, 0.3, 0.25));
  },

  say(text, lang) {
    if (!text || !('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = 0.9;
    speechSynthesis.speak(u);
  },

  // 依語言設定念出品項名稱（雙語模式：先中文再英文）
  speakItem(item) {
    if (!Store.data.settings.tts) return;
    const lang = Store.data.settings.lang;
    speechSynthesis.cancel();
    if (lang === 'en') this.say(item.en || item.zh, 'en-US');
    else if (lang === 'both') { this.say(item.zh, 'zh-TW'); if (item.en && item.en !== item.zh) this.say(item.en, 'en-US'); }
    else this.say(item.zh, 'zh-TW');
  },

  praise() {
    if (!Store.data.settings.tts) return;
    const lang = Store.data.settings.lang;
    speechSynthesis.cancel();
    if (lang === 'en') this.say('Great job! All done!', 'en-US');
    else this.say('你好棒！全部買完了！', 'zh-TW');
  },
};
