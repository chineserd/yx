/* 學生與教師原型共用同一瀏覽器的寫後指導資料。正式跨設備同步需接服務端。 */
(() => {
  const prefix = 'essay-after:post-guidance:v1:';
  const anchorFallback = { 6: '還有一件事件，就是塞北送來了一盒酥', 7: '最令我欣赏的是這個事件' };
  const sampleRevisions = {
    0: '他出自《三國演義》中的《楊修之死》，雖然他最後因為恃才放曠被曹操斬殺了，但我欣賞的正是他的才智。',
    2: '曹操因見碗中雞肋，遂以「雞肋」為夜間口令。楊修聞之，便喚隨行軍士收拾行裝，準備回程。',
    5: '楊修的悲劇讓我反思：才華固然是利器，但若無謙遜與審慎，便容易傷人傷己。今後我會學習他的敏銳，也提醒自己謹慎表達。',
    6: '另一件事是塞北進貢一盒酥。楊修從盒上「一合酥」三字看出曹操的心意，並與眾人分食。',
    7: '我尤其欣賞楊修解讀花園門上「活」字的機敏，卻也看見他鋒芒太露的一面。'
  };
  const notes = () => essayData.notes.map((note, index) => ({ ...note, index, anchor: anchorFallback[index] || note.quote, sample: sampleRevisions[index] || note.quote })).filter(note => !note.good);
  const key = id => prefix + encodeURIComponent(id || 'W001');
  const empty = () => ({ decisions: {}, previewText: '', saved: false, savedAt: '' });
  function writtenFixture() {
    const decisions = {};
    notes().forEach((note, index) => {
      decisions[note.index] = index === 0
        ? { status: 'modified', text: sampleRevisions[note.index] }
        : { status: 'ignored', text: '' };
    });
    return { decisions, previewText: compose({ decisions }), saved: true, savedAt: '2026-12-03T09:44:00+08:00' };
  }
  function load(id) {
    try {
      const raw = localStorage.getItem(key(id));
      if (!raw && id === 'W098') return writtenFixture();
      const value = JSON.parse(raw || 'null');
      return value && typeof value === 'object' ? { ...empty(), ...value, decisions: value.decisions || {} } : empty();
    } catch { return id === 'W098' ? writtenFixture() : empty(); }
  }
  function save(id, state) {
    localStorage.setItem(key(id), JSON.stringify(state));
    window.dispatchEvent(new CustomEvent('postguidancechange', { detail: id }));
  }
  function clear(id) {
    localStorage.removeItem(key(id));
    window.dispatchEvent(new CustomEvent('postguidancechange', { detail: id }));
  }
  function compose(state) {
    return essayData.paragraphs.map(paragraph => {
      let result = paragraph;
      notes().forEach(note => {
        const decision = state.decisions[note.index];
        if (decision?.status === 'modified' && result.includes(note.anchor)) result = result.replace(note.anchor, decision.text);
      });
      return result;
    }).join('\n\n');
  }
  const counts = state => {
    const values = notes().map(note => state.decisions[note.index]?.status);
    return { total: values.length, processed: values.filter(Boolean).length, modified: values.filter(value => value === 'modified').length, ignored: values.filter(value => value === 'ignored').length };
  };
  window.PostGuidanceStore = { notes, load, save, clear, compose, counts };
})();
