(function () {
  function reportHeight() {
    const panel = document.querySelector("#essay-settings-panel");
    if (!panel || !window.parent || window.parent === window) return;
    const height = Math.max(480, Math.ceil(panel.getBoundingClientRect().bottom + 24));
    window.parent.postMessage({ type: "primary-essay-teaching-settings-height", height }, window.location.origin);
  }
  const observer = new MutationObserver(reportHeight);
  observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "class"] });
  window.addEventListener("load", reportHeight);
  window.addEventListener("resize", reportHeight);
  setTimeout(reportHeight, 250);
})();
