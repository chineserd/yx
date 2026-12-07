(() => {
  const entries = [...document.querySelectorAll('.prd-toc a[href^="#"]')];
  const sections = entries.map(link => document.getElementById(link.hash.slice(1))).filter(Boolean);
  function updateCurrent() {
    let current = sections[0]?.id;
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= 90) current = section.id;
    }
    for (const link of entries) {
      const active = link.hash === `#${current}`;
      link.classList.toggle('current', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  window.addEventListener('scroll', updateCurrent, { passive: true });
  window.addEventListener('hashchange', updateCurrent);
  updateCurrent();
})();
