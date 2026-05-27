(function () {
  if (typeof msg_desc !== "undefined") {
    document.body.setAttribute("data-ct", typeof ct !== "undefined" ? ct : "");
    document.body.setAttribute("data-nickname", typeof nickname !== "undefined" ? nickname : "");
    document.body.setAttribute("data-msg_desc", msg_desc || "");
    document.body.setAttribute("data-msg_title", typeof msg_title !== "undefined" ? msg_title : "");
    document.body.setAttribute(
      "data-msg_cdn_url",
      typeof msg_cdn_url !== "undefined" ? msg_cdn_url : ""
    );
  }
})();
