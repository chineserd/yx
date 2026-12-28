(() => {
  const phone = document.querySelector('.phone');
  function fit() {
    if (document.body.classList.contains('embed-preview')) { phone.style.zoom = 1; return; }
    const compact = window.innerWidth <= 650;
    const availableHeight = window.innerHeight - (compact ? 160 : 92);
    const availableWidth = window.innerWidth - (compact ? 16 : window.innerWidth <= 1120 ? 428 : 244);
    phone.style.zoom = Math.min(1, availableHeight / 844, availableWidth / 390);
  }
  window.addEventListener('resize', fit);
  const cards = Array.from(document.querySelectorAll('.poster-thumb-btn'));
  function update() {
    const posters = PosterContent.read();
    cards.forEach((card, index) => {
      const poster = posters.find(item => item.id === index + 1);
      if (!poster) return;
      const image = index === 0 && window.SharePopupConfig?.posterImage ? window.SharePopupConfig.posterImage : poster.image;
      card.dataset.poster = image;
      card.dataset.title = poster.title;
      card.querySelector('img').src = image;
    });
    const selected = cards.find(card => card.classList.contains('selected'));
    if (selected) document.getElementById('selectedPoster').src = selected.dataset.poster;
  }
  window.addEventListener('poster-selection', update);
  window.addEventListener('storage', event => { if (event.key === PosterContent.key) update(); });
  window.addEventListener('focus', update);
  update();
  fit();
})();
