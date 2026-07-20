// 小孩購物模式：大卡片勾選、購物車進度、完成慶祝、家長鎖
const Shopping = {
  listId: null,
  celebrated: false,

  start(listId) {
    const list = Store.getList(listId);
    if (!list || !list.items.length) return;
    this.listId = listId;
    this.celebrated = list.items.every(i => i.checked); // 已完成的清單不重複慶祝
    Speech.ensureCtx(); // 在使用者手勢中先解鎖音訊
    this.render();
    $('#shopping').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  },

  exit() {
    $('#shopping').classList.add('hidden');
    $('#shopping').innerHTML = '';
    document.body.style.overflow = '';
    this.listId = null;
    App.render();
  },

  sortedItems(list) {
    return [...list.items].sort((a, b) => catOrder(a.cat) - catOrder(b.cat));
  },

  render() {
    const list = Store.getList(this.listId);
    const items = this.sortedItems(list);
    const cards = items.map(i => {
      const sub = itemSubName(i);
      return `<button class="kcard${i.checked ? ' checked' : ''}" id="kcard-${i.id}" onclick="Shopping.tap('${i.id}')">
        ${i.qty > 1 ? `<span class="kqty">×${i.qty}</span>` : ''}
        ${thumbHTML(i, 'kimg')}
        <span class="kname">${esc(itemName(i))}</span>
        ${sub ? `<span class="kname-en">${esc(sub)}</span>` : ''}
        <span class="kcheck">✅</span>
      </button>`;
    }).join('');
    $('#shopping').innerHTML = `
      <div class="khead">
        <div class="khead-top">
          <button class="klock-btn" onclick="Shopping.requestExit()">🔒</button>
          <span class="ktitle">${esc(list.name)}</span>
          <button class="ksound-btn" onclick="Shopping.toggleSound()">${Store.data.settings.tts ? '🔊' : '🔇'}</button>
          <span class="kcount" id="kcount"></span>
        </div>
        <div class="ktrack">
          <div class="rail"></div>
          <div class="fill" id="kfill"></div>
          <span class="kflag">🏁</span>
          <span class="kcart" id="kcart">🛒</span>
        </div>
      </div>
      <div class="kgrid">${cards}</div>`;
    this.updateProgress(false);
  },

  toggleSound() {
    Store.data.settings.tts = !Store.data.settings.tts;
    Store.save();
    const btn = document.querySelector('.ksound-btn');
    if (btn) btn.textContent = Store.data.settings.tts ? '🔊' : '🔇';
  },

  tap(itemId) {
    const list = Store.getList(this.listId);
    const item = list.items.find(i => i.id === itemId);
    item.checked = !item.checked;
    Store.save();
    const card = $('#kcard-' + itemId);
    card.classList.toggle('checked', item.checked);
    if (item.checked) {
      Speech.ding();
      Speech.speakItem(item);
    } else {
      Speech.undo();
      this.celebrated = false;
    }
    this.updateProgress(true);
  },

  updateProgress(animateDone) {
    const list = Store.getList(this.listId);
    const total = list.items.length;
    const done = list.items.filter(i => i.checked).length;
    const pct = total ? done / total : 0;
    $('#kcount').textContent = `${done} / ${total}`;
    $('#kfill').style.width = `calc(${(pct * 100).toFixed(1)}% - 4px)`;
    $('#kcart').style.left = `${(3 + pct * 91).toFixed(1)}%`;
    if (animateDone && done === total && total > 0 && !this.celebrated) {
      this.celebrated = true;
      Store.data.trips += 1;
      Store.save();
      setTimeout(() => this.celebrate(), 550);
    }
  },

  celebrate() {
    const lang = Store.data.settings.lang;
    const title = lang === 'en' ? 'Mission Complete!' : '任務完成！';
    const msg = lang === 'en' ? "You're a super helper! 🌟" : '你是最棒的小幫手！🌟';
    const btn = lang === 'en' ? '🔒 Done' : '🔒 完成';
    const colors = ['#FF8A3D', '#4CAF50', '#42A5F5', '#FFD54F', '#EF5350', '#AB47BC'];
    const confetti = Array.from({ length: 60 }, () => {
      const c = colors[Math.floor(Math.random() * colors.length)];
      const left = (Math.random() * 100).toFixed(1);
      const dur = (2.2 + Math.random() * 2).toFixed(2);
      const delay = (Math.random() * 0.9).toFixed(2);
      const size = (8 + Math.random() * 8).toFixed(0);
      return `<span class="confetti" style="left:${left}%;background:${c};width:${size}px;height:${size}px;animation-duration:${dur}s;animation-delay:${delay}s"></span>`;
    }).join('');
    const el = document.createElement('div');
    el.className = 'celebrate';
    el.innerHTML = `${confetti}
      <span class="big-emoji">🎉</span>
      <h2>${title}</h2>
      <p>${msg}</p>
      <button class="big-btn" onclick="Shopping.requestExit()">${btn}</button>`;
    document.body.appendChild(el);
    Speech.fanfare();
    setTimeout(() => Speech.praise(), 700);
  },

  // ── 家長鎖：答對一題乘法才能離開 ──
  requestExit() {
    const a = 4 + Math.floor(Math.random() * 6);
    const b = 4 + Math.floor(Math.random() * 6);
    const answer = a * b;
    const options = new Set([answer]);
    while (options.size < 3) {
      const wrong = answer + (Math.floor(Math.random() * 11) - 5);
      if (wrong > 0 && wrong !== answer) options.add(wrong);
    }
    const shuffled = [...options].sort(() => Math.random() - 0.5);
    const lang = Store.data.settings.lang;
    const title = lang === 'en' ? 'Ask a grown-up to unlock 🔒' : '請爸爸媽媽來開鎖 🔒';
    const sub = lang === 'en' ? 'Answer to leave shopping mode' : '答對才能離開購物模式';
    openModal(`<h3>${title}</h3>
      <div class="lock-q">${a} × ${b} = ?</div>
      <div class="lock-choices" id="lock-choices">
        ${shuffled.map(v => `<button onclick="Shopping.tryUnlock(${v},${answer})">${v}</button>`).join('')}
      </div>
      <div class="lock-sub">${sub}</div>`, true);
  },

  tryUnlock(value, answer) {
    if (value === answer) {
      closeModal();
      document.querySelectorAll('.celebrate').forEach(e => e.remove());
      this.exit();
    } else {
      const el = $('#lock-choices');
      el.classList.remove('shake');
      void el.offsetWidth; // 重新觸發動畫
      el.classList.add('shake');
    }
  },
};
