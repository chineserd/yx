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
  function sampleRevision(entries) {
    const notes = entries.map(([category, anchor, comment], index) => ({ index, category, anchor, comment }));
    const decisions = Object.fromEntries(entries.map(([, , , revised], index) => [
      index, revised ? { status: 'modified', text: revised } : { status: 'ignored', text: '' }
    ]));
    return {
      notes, decisions, saved: true,
      previewText: entries.map(([, anchor, , revised]) => revised || anchor).join('\n\n')
    };
  }
  const completedExamples = {
    '我的一天': sampleRevision([
      ['內容層面', '放學後，我看見校門外有很多人。', '補寫當時的聲音或景象，交代這一天有甚麼特別。', '放學鈴一響，我走到校門口。雨點敲着簷篷，同學們撐開五顏六色的雨傘，我卻摸不到書包裏的傘。'],
      ['表達層面', '小敏把傘移到我頭頂，自己的校服袖口卻濕了一大片。', '可以補寫一句對話，讓讀者更了解二人的反應。'],
      ['結構層面', '這是我難忘的一天。', '結尾回扣放學時的經歷，具體寫出這一天帶來的改變。', '回家後，我把自己的雨傘放進書包。第二天要是有人忘了帶傘，我也想像小敏一樣，向他挪近一步。']
    ]),
    '我最喜歡的故事人物': sampleRevision([
      ['內容層面', '我最喜歡《西遊記》裏的孫悟空，因為他很厲害。', '說明你欣賞的是他哪一種特質。', '我最喜歡《西遊記》裏的孫悟空。他的本領固然令人佩服，我更欣賞的是他遇到困難時肯動腦筋。'],
      ['表達層面', '三借芭蕉扇時，孫悟空幾次借扇受阻，仍一次又一次回到火焰山。', '可補寫他每次折返時採取了甚麼行動。'],
      ['結構層面', '總之，孫悟空是我最喜歡的人物。', '用自己的經歷回應開首提出的特質。', '下次我遇到解不開的難題時，也想學孫悟空先換一個方法，再試一次。這正是我喜歡他的原因。']
    ])
  };
  function isFinalRevision(state) {
    if (!state?.saved || typeof state.previewText !== 'string' || !state.previewText.trim()) return false;
    const decisions = (state.notes || notes()).map(note => state.decisions[note.index]);
    return decisions.some(item => item?.status === 'modified' && item.text?.trim()) &&
      decisions.every(item => item?.status === 'ignored' || item?.status === 'modified' && item.text?.trim());
  }
  function teacherRevision(task, writingId) {
    if (!task?.postGuidanceEnabled) return null;
    if (task.id === 'T001' && writingId === 'W001') {
      const state = load(writingId);
      return isFinalRevision(state) ? state : null;
    }
    if (writingId !== 'W002') return null;
    if (task.id === 'T001') return completedExamples['我最喜歡的故事人物'];
    if (task.id === 'T1798194990626' && task.title.replace(/[《》]/g, '').trim() === '我的一天') return completedExamples['我的一天'];
    return null;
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
  window.PostGuidanceStore = { notes, load, save, clear, compose, counts, teacherRevision };
})();
