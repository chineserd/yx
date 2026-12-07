(() => {
  if (window.parent === window || new URLSearchParams(location.search).get('teacher') !== '1') return;

  document.documentElement.classList.add('teacher-embedded');
  let init = null;
  let applied = false;
  let readySent = false;
  let startRequested = false;
  let displaySent = false;
  let lastState = '';

  window.addEventListener('message', event => {
    if (event.source !== window.parent || event.origin !== location.origin || event.data?.type !== 'teacher-guide-init') return;
    init = event.data;
  });

  setInterval(() => {
    const guide = window.__teacherGuide;
    if (!guide) return;
    const topicField = document.getElementById('writing-topic');
    if (topicField) topicField.readOnly = true;
    if (!readySent) {
      window.parent.postMessage({ type: 'teacher-guide-ready' }, location.origin);
      readySent = true;
    }
    if (!init) return;
    if (!applied) {
      const draft = init.draft && init.draft.topic === init.topic
        ? { ...init.draft, stage: init.view === 'result' || init.draft.stage === 'comic' ? 'result' : init.draft.stage }
        : null;
      if ((!draft || draft.stage === 'topic') && !guide.supportsTopic(init.topic)) {
        window.parent.postMessage({ type: 'teacher-guide-unavailable' }, location.origin);
        applied = true;
        return;
      }
      guide.dispatch(draft ? { type: 'restore', draft } : { type: 'reset', topic: init.topic });
      if (draft && init.result?.blueprint?.thesis && guide.setThesis) guide.setThesis(init.result.blueprint.thesis);
      if (draft && draft.stage !== 'topic') location.hash = '#/guide';
      else startRequested = true;
      applied = true;
      return;
    }
    if (guide.draft?.topic !== init.topic) return;
    if (startRequested) {
      const startButton = document.querySelector('form[aria-label="作文題目"] button[type="submit"]');
      if (startButton) {
        startRequested = false;
        startButton.click();
      }
      return;
    }
    if (!displaySent && guide.draft.stage !== 'topic' && location.hash === '#/guide') {
      window.parent.postMessage({ type: 'teacher-guide-display' }, location.origin);
      displaySent = true;
    }
    if (!displaySent) return;
    const serialized = JSON.stringify(guide.draft);
    if (serialized === lastState) return;
    lastState = serialized;
    let blueprint = null;
    if (guide.draft.stage === 'result' || guide.draft.stage === 'comic') {
      try { blueprint = { ...guide.blueprint(), thesis: guide.thesis || init.result?.blueprint?.thesis || '' }; } catch { /* Keep the original draft. */ }
    }
    window.parent.postMessage({ type: 'teacher-guide-state', topic: init.topic, draft: guide.draft, blueprint }, location.origin);
  }, 200);
})();
