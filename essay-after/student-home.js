(() => {
  const setTaskState = state => {
    document.querySelectorAll('[data-home-task-state]').forEach(button => {
      const active = button.dataset.homeTaskState === state;
      button.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('[data-home-task-panel]').forEach(panel => {
      panel.hidden = panel.dataset.homeTaskPanel !== state;
    });
  };
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-home-task-state]');
    if (button) {
      setTaskState(button.dataset.homeTaskState);
      return;
    }
    const abilityButton = event.target.closest('.tablet-ability-tabs button');
    if (!abilityButton) return;
    abilityButton.parentElement.querySelectorAll('button').forEach(item => {
      const active = item === abilityButton;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    const shape = document.querySelector('.ability-chart svg path[fill="#b8cdf8aa"]');
    if (shape) shape.setAttribute('d', abilityButton.textContent.includes('白話') ? 'M180 130 262 130 230 194 146 186 90 140Z' : 'M180 160 236 150 220 188 132 204 115 148Z');
  });
  window.addEventListener('previewview', event => {
    if (event.detail === 'student-learning') setTaskState('expired');
  });
})();
