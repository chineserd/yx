(function () {
  const root = document.getElementById("compositionBankPage");
  if (!root) return;

  const frame = document.createElement("iframe");
  frame.title = "作文題庫";
  frame.className = "shared-composition-bank";
  let resizeObserver;
  frame.addEventListener("load", () => {
    resizeObserver?.disconnect();
    const application = frame.contentDocument?.getElementById("root");
    if (!application) return;
    resizeObserver = new ResizeObserver(() => {
      frame.style.height = `${Math.max(400, application.scrollHeight)}px`;
    });
    resizeObserver.observe(application);
  });

  const show = () => {
    const active = location.hash.startsWith("#/backend/composition-bank");
    root.hidden = !active;
    if (!active) return;
    if (!frame.isConnected) {
      frame.src = "../chinese-optimizations-dec/?surface=guidance-bank";
      root.append(frame);
    }
    ["writingPublishEntry", "writingPublishPage", "writingTaskManagementList", "writingTaskManagementDetail", "studentWritingReport"]
      .forEach(id => document.getElementById(id)?.setAttribute("hidden", ""));
    document.getElementById("writingBreadcrumb")?.setAttribute("hidden", "");
    document.querySelector(".admin-title")?.setAttribute("hidden", "");
    document.querySelectorAll("#writingMenuItems a").forEach(link => {
      if (link.getAttribute("href") === "#/backend/composition-bank") link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  };
  window.addEventListener("hashchange", () => setTimeout(show, 0));
  window.addEventListener("previewview", event => {
    if (event.detail === "backend") setTimeout(show, 0);
  });
  show();
})();
