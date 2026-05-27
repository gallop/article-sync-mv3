(function () {
  if (window.__articleSyncToutiaoDraftHelper) {
    return;
  }
  window.__articleSyncToutiaoDraftHelper = true;

  function getParams() {
    try {
      return new URLSearchParams(window.location.search || "");
    } catch (error) {
      return new URLSearchParams("");
    }
  }

  function normalizeText(value) {
    return String(value || "").replace(/\s+/g, "");
  }

  function removeHelperParams() {
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete("article_sync_continue");
      url.searchParams.delete("article_sync_title");
      window.history.replaceState({}, document.title, url.toString());
    } catch (error) {}
  }

  function findContinueButton(expectedTitle) {
    const nodes = Array.from(document.querySelectorAll("button,a,.byte-btn,.semi-button"));
    const bodyText = normalizeText(document.body && document.body.innerText);
    const titleText = normalizeText(expectedTitle);
    if (titleText && bodyText && !bodyText.includes(titleText)) {
      return null;
    }
    return nodes.find((node) => {
      const text = normalizeText(node.innerText || node.textContent);
      const disabled =
        node.disabled ||
        node.getAttribute("aria-disabled") === "true" ||
        /\bdisabled\b/i.test(node.className || "");
      return !disabled && text.includes("继续编辑");
    });
  }

  function run() {
    const params = getParams();
    if (params.get("article_sync_continue") !== "1") {
      return;
    }
    const expectedTitle = params.get("article_sync_title") || "";
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      const button = findContinueButton(expectedTitle);
      if (button) {
        window.clearInterval(timer);
        button.click();
        removeHelperParams();
        return;
      }
      if (Date.now() - startedAt > 20000) {
        window.clearInterval(timer);
        removeHelperParams();
      }
    }, 300);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run, { once: true });
  } else {
    run();
  }
})();
