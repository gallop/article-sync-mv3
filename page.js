(() => {
  function e(e) {
    0 == $("#syncd-pannel").length &&
      $("body").append(
        '\n<div id="syncd-pannel" style="background:#111;position: fixed;\nuser-select: none;\nbottom: 30px;\nright: 12px;\nleft: initial;\nwidth: 306px;\nheight: 45px;\nborder: 0px;\nz-index: 2147483646;\nclip: auto;\ncolor: white;\nfont-size: 14px;\ndisplay: none;">\n<div>\n  <div style="position: absolute;\n  left: 10px;\n  width: 240px;\n  height: 20px;\n  line-height: 20px;\n  text-align:left;\n  overflow: hidden;\n  cursor: pointer;\n  top: 12px;" id="syncd-title">正在查找文章...</div>\n  <div id="closebtn" style="position: absolute;\n  cursor: pointer;\n  right: 10px;\n  top: 10px;"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="#f4f4f4" xmlns:xlink="http://www.w3.org/1999/xlink">\n  <path d="M5.69999 5L5 5.70004L11.3 12.0001L5 18.3L5.69999 19L12 12.7L18.3 19L19 18.3L12.7 12.0001L19 5.70004L18.3 5.00012L12 11.3L5.69999 5Z"></path>\n</svg></div>\n</div>\n</div>\n',
      ),
      $("#closebtn").click(function () {
        $("#syncd-pannel").remove();
      });
    var t = chrome.runtime.getURL("view.html"),
      n = navigator.userAgent.match(/Chrome\/(\d+)/),
      i = (n && parseInt(n[1], 10)) || 0;
    if ($(".wechatsync-viewer").length)
      (r = $(".wechatsync-viewer")), (o = $(".wechatsync-viewer iframe"));
    else {
      console.log("add viwer");
      var o,
        r,
        a = document.createElement("div"),
        c = a.createShadowRoot
          ? a.createShadowRoot()
          : a.webkitCreateShadowRoot
            ? a.webkitCreateShadowRoot()
            : a,
        l = document.createElement("div");
      (o = $(
        '<iframe src="' + t + '" name="' + window.location.href + '"></iframe>',
      )).css({ width: "100%", height: "100%", border: "none" }),
        $(l)
          .css({
            position: "fixed",
            width: "100%",
            height: "100%",
            top: 0,
            left: 0,
            background: "rgb(251, 251, 251)",
            zIndex: "2147483647",
            display: "block",
            padding: 0,
            border: "none",
            margin: 0,
          })
          .append(o),
        (r = $(l)).css("display", "none"),
        $(c).append($(l)),
        $("body").append(r),
        $(l).addClass("wechatsync-viewer");
    }
    function d() {
      !(function () {
        try {
          var e = new Readability(document.cloneNode(!0)).parse();
          console.log("adoptableArticle", e);
        } catch (e) {
          console.log("Readability.error", e);
        }
        var t = $(ReaderArticleFinderJS.adoptableArticle().outerHTML);
        function n(e) {
          if (!e) return null;
          var t = e.src,
            n = $(e);
          return (
            n.attr("data-src") && (t = n.attr("data-src")),
            t.indexOf("data:image") > -1 && (t = null),
            t
          );
        }
        t.find("a").each(function (e, t) {
          t.setAttribute("href", t.href),
            ("" != t.target && "_self" != t.target.toLowerCase()) ||
              t.setAttribute("target", "_top");
        }),
          t.find("img").each(function (e, t) {
            console.log("img.src", t.src, t), t.setAttribute("src", t.src);
            var n = t.getAttribute("src");
            n
              ? n.indexOf("data:image/svg+xml") > -1 &&
                null != t.getAttribute("data-actualsrc") &&
                t.setAttribute("src", t.getAttribute("data-actualsrc"))
              : (null != t.getAttribute("data-actualsrc") &&
                  t.setAttribute("src", t.getAttribute("data-actualsrc")),
                null != t.getAttribute("_src") &&
                  (console.log("use _src"),
                  t.setAttribute("src", t.getAttribute("_src")))),
              console.log("after", t);
          });
        var i = {
          article: t[0].outerHTML,
          url: window.location.href,
          leadingImage: n(ReaderArticleFinderJS.leadingImage),
          mainImage: n(ReaderArticleFinderJS.mainImageNode()),
          pageNumber: ReaderArticleFinderJS.pageNumber,
          description: ReaderArticleFinderJS.pageDescription(),
          nextPage: ReaderArticleFinderJS.nextPageURL(),
          title: ReaderArticleFinderJS.articleTitle(),
          rtl: !ReaderArticleFinderJS.articleIsLTR(),
        };
        console.log("", o, o[0], ReaderArticleFinderJS.adoptableArticle(), i),
          o[0].contentWindow.postMessage(JSON.stringify(i), "*");
      })(),
        r.css("display", "block"),
        o[0].contentWindow.postMessage(
          JSON.stringify({ method: "openPannel" }),
          "*",
        );
    }
    function s(e, t) {
      var n = 0,
        i = setInterval(function () {
          if (n > 20) return e && e(), clearInterval(i);
          ReaderArticleFinderJS.isReaderModeAvailable() &&
            (clearInterval(i), t && t()),
            n++;
        }, 1e3);
    }
    function g() {
      var e = null;
      try {
        (e = new Readability(document.cloneNode(!0)).parse()),
          console.log("adoptableArticle", e);
      } catch (e) {
        console.log("Readability.error", e);
      }
      return e;
    }
    if (
      ($("#syncd-title").click(function () {
        d();
      }),
      e)
    )
      if (ReaderArticleFinderJS.isReaderModeAvailable())
        s(
          function () {},
          function () {
            d();
          },
        );
      else if (null != g()) {
        setTimeout(function () {
          var e, t, n;
          (e = g()),
            (t = $(e.content)),
            (n = {
              article: e.content,
              url: window.location.href,
              leadingImage: t.find("img").eq(0).attr("src"),
              mainImage: t.find("img").eq(0).attr("src"),
              pageNumber: 1,
              description: e.excerpt,
              nextPage: 0,
              title: document.title,
              rtl: !1,
            }),
            console.log("", o, o[0], n),
            o[0].contentWindow.postMessage(JSON.stringify(n), "*"),
            r.css("display", "block"),
            o[0].contentWindow.postMessage(
              JSON.stringify({ method: "openPannel" }),
              "*",
            );
        }, 1e3);
      } else {
        var u = $("article");
        if (u.length) {
          setTimeout(function () {
            var e;
            (e = {
              article: u[0].outerHTML,
              url: window.location.href,
              leadingImage: u.find("img").attr("src"),
              mainImage: u.find("img").attr("src"),
              pageNumber: 1,
              description: $("meta[name=description]").attr("content"),
              nextPage: 0,
              title: document.title,
              rtl: !1,
            }),
              console.log("", o, o[0], e),
              o[0].contentWindow.postMessage(JSON.stringify(e), "*"),
              r.css("display", "block"),
              o[0].contentWindow.postMessage(
                JSON.stringify({ method: "openPannel" }),
                "*",
              );
          }, 1e3);
        } else alert("无法识别到文章");
      }
    else
      $("#syncd-pannel").show(),
        s(
          function () {
            $("#syncd-title").html("未找到"),
              setTimeout(function () {
                $("#syncd-pannel").remove();
              }, 2e3);
          },
          function () {
            $("#syncd-title").html(ReaderArticleFinderJS.articleTitle());
          },
        );
    window.addEventListener("message", function (e) {
      try {
        "closeMe" == JSON.parse(e.data).method && r.css("display", "none");
      } catch (e) {}
    }),
      chrome.runtime.onMessage.addListener(function (e, t, n) {
        console.log("page.js revice", e),
          o[0].contentWindow.postMessage(JSON.stringify(e), "*");
      });
  }
  console.log("page.js", ReaderArticleFinderJS, "Readability", Readability),
    window.location.href.indexOf("mp.weixin.qq.com/cgi-bin/appmsg") > -1 &&
      window.addEventListener("message", function (e) {
        try {
          "GoTemplateCenter" == JSON.parse(e.data).method &&
            window.open(chrome.runtime.getURL("templates.html"));
        } catch (e) {
          console.log("page listner", e);
        }
      });
  var t = {
    fetchArticle: function (t, n, i) {
      e(!0);
    },
  };
  chrome.runtime.onMessage.addListener(function (e, n, i) {
    e.method && t[e.method](e, n, i);
  }),
    console.log("discuz_cache"),
    window.location.href.indexOf("loaddraft") > -1 ||
    (document.referrer && document.referrer.indexOf("loaddraft") > -1)
      ? (function e() {
          if (window.frames["uchome-ifrHtmlEditor"] || window.e_iframe) {
            chrome.runtime.sendMessage(
              { action: "getCache", name: "discuz_cache" },
              function (e) {
                var t,
                  n = JSON.parse(e.result.discuz_cache);
                console.log("getCache return", e);
                try {
                  (t = n),
                    console.log("extractPage", t),
                    document.querySelector("#subject")
                      ? (console.log("set title"),
                        (document.querySelector("#subject").value = t.title))
                      : console.log("no title"),
                    window.e_iframe
                      ? (window.e_iframe.contentWindow.document.body.innerHTML =
                          t.content)
                      : console.log("not frame"),
                    window.frames["uchome-ifrHtmlEditor"] &&
                      ((document.querySelector("#title").value = t.title),
                      (window.frames[
                        "uchome-ifrHtmlEditor"
                      ].window.frames.HtmlEditor.document.body.innerHTML =
                        t.content));
                } catch (e) {
                  console.log("extractPage.error", e);
                }
              },
            );
          } else console.log("not found;"), setTimeout(e, 500);
        })()
      : console.log("skip");
})();
(() => {
    function e(e) {
      0 == $("#syncd-pannel").length &&
        $("body").append(
          '\n<div id="syncd-pannel" style="background:#111;position: fixed;\nuser-select: none;\nbottom: 30px;\nright: 12px;\nleft: initial;\nwidth: 306px;\nheight: 45px;\nborder: 0px;\nz-index: 2147483646;\nclip: auto;\ncolor: white;\nfont-size: 14px;\ndisplay: none;">\n<div>\n  <div style="position: absolute;\n  left: 10px;\n  width: 240px;\n  height: 20px;\n  line-height: 20px;\n  text-align:left;\n  overflow: hidden;\n  cursor: pointer;\n  top: 12px;" id="syncd-title">正在查找文章...</div>\n  <div id="closebtn" style="position: absolute;\n  cursor: pointer;\n  right: 10px;\n  top: 10px;"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="#f4f4f4" xmlns:xlink="http://www.w3.org/1999/xlink">\n  <path d="M5.69999 5L5 5.70004L11.3 12.0001L5 18.3L5.69999 19L12 12.7L18.3 19L19 18.3L12.7 12.0001L19 5.70004L18.3 5.00012L12 11.3L5.69999 5Z"></path>\n</svg></div>\n</div>\n</div>\n',
        ),
        $("#closebtn").click(function () {
          $("#syncd-pannel").remove();
        });
      var t = chrome.runtime.getURL("view.html"),
        n = navigator.userAgent.match(/Chrome\/(\d+)/),
        i = (n && parseInt(n[1], 10)) || 0;
      if ($(".wechatsync-viewer").length)
        (r = $(".wechatsync-viewer")), (o = $(".wechatsync-viewer iframe"));
      else {
        console.log("add viwer");
        var o,
          r,
          a = document.createElement("div"),
          c = a.createShadowRoot
            ? a.createShadowRoot()
            : a.webkitCreateShadowRoot
              ? a.webkitCreateShadowRoot()
              : a,
          l = document.createElement("div");
        (o = $(
          '<iframe src="' + t + '" name="' + window.location.href + '"></iframe>',
        )).css({ width: "100%", height: "100%", border: "none" }),
          $(l)
            .css({
              position: "fixed",
              width: "100%",
              height: "100%",
              top: 0,
              left: 0,
              background: "rgb(251, 251, 251)",
              zIndex: "2147483647",
              display: "block",
              padding: 0,
              border: "none",
              margin: 0,
            })
            .append(o),
          (r = $(l)).css("display", "none"),
          $(c).append($(l)),
          $("body").append(r),
          $(l).addClass("wechatsync-viewer");
      }
      function d() {
        !(function () {
          try {
            var e = new Readability(document.cloneNode(!0)).parse();
            console.log("adoptableArticle", e);
          } catch (e) {
            console.log("Readability.error", e);
          }
          var t = $(ReaderArticleFinderJS.adoptableArticle().outerHTML);
          function n(e) {
            if (!e) return null;
            var t = e.src,
              n = $(e);
            return (
              n.attr("data-src") && (t = n.attr("data-src")),
              t.indexOf("data:image") > -1 && (t = null),
              t
            );
          }
          t.find("a").each(function (e, t) {
            t.setAttribute("href", t.href),
              ("" != t.target && "_self" != t.target.toLowerCase()) ||
                t.setAttribute("target", "_top");
          }),
            t.find("img").each(function (e, t) {
              console.log("img.src", t.src, t), t.setAttribute("src", t.src);
              var n = t.getAttribute("src");
              n
                ? n.indexOf("data:image/svg+xml") > -1 &&
                  null != t.getAttribute("data-actualsrc") &&
                  t.setAttribute("src", t.getAttribute("data-actualsrc"))
                : (null != t.getAttribute("data-actualsrc") &&
                    t.setAttribute("src", t.getAttribute("data-actualsrc")),
                  null != t.getAttribute("_src") &&
                    (console.log("use _src"),
                    t.setAttribute("src", t.getAttribute("_src")))),
                console.log("after", t);
            });
          var i = {
            article: t[0].outerHTML,
            url: window.location.href,
            leadingImage: n(ReaderArticleFinderJS.leadingImage),
            mainImage: n(ReaderArticleFinderJS.mainImageNode()),
            pageNumber: ReaderArticleFinderJS.pageNumber,
            description: ReaderArticleFinderJS.pageDescription(),
            nextPage: ReaderArticleFinderJS.nextPageURL(),
            title: ReaderArticleFinderJS.articleTitle(),
            rtl: !ReaderArticleFinderJS.articleIsLTR(),
          };
          console.log("", o, o[0], ReaderArticleFinderJS.adoptableArticle(), i),
            o[0].contentWindow.postMessage(JSON.stringify(i), "*");
        })(),
          r.css("display", "block"),
          o[0].contentWindow.postMessage(
            JSON.stringify({ method: "openPannel" }),
            "*",
          );
      }
      function s(e, t) {
        var n = 0,
          i = setInterval(function () {
            if (n > 20) return e && e(), clearInterval(i);
            ReaderArticleFinderJS.isReaderModeAvailable() &&
              (clearInterval(i), t && t()),
              n++;
          }, 1e3);
      }
      function g() {
        var e = null;
        try {
          (e = new Readability(document.cloneNode(!0)).parse()),
            console.log("adoptableArticle", e);
        } catch (e) {
          console.log("Readability.error", e);
        }
        return e;
      }
      if (
        ($("#syncd-title").click(function () {
          d();
        }),
        e)
      )
        if (ReaderArticleFinderJS.isReaderModeAvailable())
          s(
            function () {},
            function () {
              d();
            },
          );
        else if (null != g()) {
          setTimeout(function () {
            var e, t, n;
            (e = g()),
              (t = $(e.content)),
              (n = {
                article: e.content,
                url: window.location.href,
                leadingImage: t.find("img").eq(0).attr("src"),
                mainImage: t.find("img").eq(0).attr("src"),
                pageNumber: 1,
                description: e.excerpt,
                nextPage: 0,
                title: document.title,
                rtl: !1,
              }),
              console.log("", o, o[0], n),
              o[0].contentWindow.postMessage(JSON.stringify(n), "*"),
              r.css("display", "block"),
              o[0].contentWindow.postMessage(
                JSON.stringify({ method: "openPannel" }),
                "*",
              );
          }, 1e3);
        } else {
          var u = $("article");
          if (u.length) {
            setTimeout(function () {
              var e;
              (e = {
                article: u[0].outerHTML,
                url: window.location.href,
                leadingImage: u.find("img").attr("src"),
                mainImage: u.find("img").attr("src"),
                pageNumber: 1,
                description: $("meta[name=description]").attr("content"),
                nextPage: 0,
                title: document.title,
                rtl: !1,
              }),
                console.log("", o, o[0], e),
                o[0].contentWindow.postMessage(JSON.stringify(e), "*"),
                r.css("display", "block"),
                o[0].contentWindow.postMessage(
                  JSON.stringify({ method: "openPannel" }),
                  "*",
                );
            }, 1e3);
          } else alert("无法识别到文章");
        }
      else
        $("#syncd-pannel").show(),
          s(
            function () {
              $("#syncd-title").html("未找到"),
                setTimeout(function () {
                  $("#syncd-pannel").remove();
                }, 2e3);
            },
            function () {
              $("#syncd-title").html(ReaderArticleFinderJS.articleTitle());
            },
          );
      window.addEventListener("message", function (e) {
        try {
          "closeMe" == JSON.parse(e.data).method && r.css("display", "none");
        } catch (e) {}
      }),
        chrome.runtime.onMessage.addListener(function (e, t, n) {
          console.log("page.js revice", e),
            o[0].contentWindow.postMessage(JSON.stringify(e), "*");
        });
    }
    console.log("page.js", ReaderArticleFinderJS, "Readability", Readability),
      window.location.href.indexOf("mp.weixin.qq.com/cgi-bin/appmsg") > -1 &&
        window.addEventListener("message", function (e) {
          try {
            "GoTemplateCenter" == JSON.parse(e.data).method &&
              window.open(chrome.runtime.getURL("templates.html"));
          } catch (e) {
            console.log("page listner", e);
          }
        });
    var t = {
      fetchArticle: function (t, n, i) {
        e(!0);
      },
    };
    chrome.runtime.onMessage.addListener(function (e, n, i) {
      e.method && t[e.method](e, n, i);
    }),
      console.log("discuz_cache"),
      window.location.href.indexOf("loaddraft") > -1 ||
      (document.referrer && document.referrer.indexOf("loaddraft") > -1)
        ? (function e() {
            if (window.frames["uchome-ifrHtmlEditor"] || window.e_iframe) {
              chrome.runtime.sendMessage(
                { action: "getCache", name: "discuz_cache" },
                function (e) {
                  var t,
                    n = JSON.parse(e.result.discuz_cache);
                  console.log("getCache return", e);
                  try {
                    (t = n),
                      console.log("extractPage", t),
                      document.querySelector("#subject")
                        ? (console.log("set title"),
                          (document.querySelector("#subject").value = t.title))
                        : console.log("no title"),
                      window.e_iframe
                        ? (window.e_iframe.contentWindow.document.body.innerHTML =
                            t.content)
                        : console.log("not frame"),
                      window.frames["uchome-ifrHtmlEditor"] &&
                        ((document.querySelector("#title").value = t.title),
                        (window.frames[
                          "uchome-ifrHtmlEditor"
                        ].window.frames.HtmlEditor.document.body.innerHTML =
                          t.content));
                  } catch (e) {
                    console.log("extractPage.error", e);
                  }
                },
              );
            } else console.log("not found;"), setTimeout(e, 500);
          })()
        : console.log("skip");
  })();
  
(() => {
  const PANEL_ID = "wechatsync-mv3-panel";

  function showToast(message) {
    const id = "wechatsync-mv3-page-toast";
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement("div");
      el.id = id;
      el.style.cssText =
        "position:fixed;right:16px;bottom:16px;z-index:2147483647;max-width:360px;padding:10px 12px;border-radius:6px;background:#111827;color:#fff;font-size:13px;line-height:1.45;box-shadow:0 8px 24px rgba(0,0,0,.28);font-family:Arial,sans-serif";
      document.documentElement.appendChild(el);
    }
    el.textContent = "文章同步助手：" + message;
    clearTimeout(window.__wechatsyncMv3PageTimer);
    window.__wechatsyncMv3PageTimer = setTimeout(() => {
      const current = document.getElementById(id);
      current && current.remove();
    }, 5000);
  }

  function sendMessage(message) {
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(message, resolve);
      } catch (error) {
        showToast("扩展已重新加载，请刷新当前页面后重试");
        console.warn("文章同步助手扩展上下文已失效", error);
        resolve(null);
      }
    });
  }

  function getMetaContent(keys) {
    for (const key of keys) {
      const selector = `meta[property="${key}"],meta[name="${key}"]`;
      const el = document.querySelector(selector);
      const value = el && el.getAttribute("content");
      if (value) {
        return value.trim();
      }
    }
    return "";
  }

  function getPageTitle(fallback) {
    return (
      getMetaContent(["og:title", "twitter:title"]) ||
      fallback ||
      document.title ||
      ""
    ).trim();
  }

  function getPageDescription(fallback) {
    return (
      getMetaContent(["og:description", "description", "twitter:description"]) ||
      fallback ||
      ""
    ).trim();
  }

  function normalizeImageUrl(src) {
    if (!src) {
      return "";
    }
    const value = String(src).trim();
    if (!value || value.indexOf("data:") === 0 || value.indexOf("blob:") === 0) {
      return "";
    }
    try {
      return new URL(value, location.href).href;
    } catch (error) {
      if (value.indexOf("//") === 0) {
        return location.protocol + value;
      }
      return value;
    }
  }

  function getImageSource(img) {
    const names = [
      "data-src",
      "data-original",
      "data-actualsrc",
      "data-lazy-src",
      "data-url",
      "_src",
      "src"
    ];
    for (const name of names) {
      const src = normalizeImageUrl(img.getAttribute(name));
      if (src) {
        return src;
      }
    }
    const srcset = img.getAttribute("srcset") || img.getAttribute("data-srcset");
    if (srcset) {
      const first = srcset.split(",")[0].trim().split(/\s+/)[0];
      return normalizeImageUrl(first);
    }
    return "";
  }

  function normalizeArticleHtml(html) {
    const wrapper = document.createElement("div");
    wrapper.innerHTML = html || "";
    wrapper.querySelectorAll("img").forEach((img) => {
      const src = getImageSource(img);
      if (src) {
        img.setAttribute("src", src);
      }
      img.removeAttribute("srcset");
      img.removeAttribute("data-srcset");
      img.removeAttribute("data-src");
      img.removeAttribute("data-original");
      img.removeAttribute("data-actualsrc");
      img.removeAttribute("data-lazy-src");
      img.removeAttribute("_src");
    });
    return wrapper.innerHTML;
  }

  function getFirstImage(html, root) {
    const metaImage = normalizeImageUrl(
      getMetaContent(["og:image", "og:image:url", "twitter:image", "twitter:image:src"])
    );
    if (metaImage) {
      return metaImage;
    }
    const wrapper = document.createElement("div");
    wrapper.innerHTML = html || "";
    const image = wrapper.querySelector("img") || (root && root.querySelector("img"));
    return image ? getImageSource(image) : "";
  }

  function extractArticle() {
    try {
      if (typeof Readability !== "undefined") {
        const parsed = new Readability(document.cloneNode(true)).parse();
        if (parsed && parsed.content) {
          const content = normalizeArticleHtml(parsed.content);
          return {
            title: getPageTitle(parsed.title),
            content: content,
            desc: getPageDescription(parsed.excerpt),
            thumb: getFirstImage(content),
            link: location.href
          };
        }
      }
    } catch (error) {
      console.warn("MV3 Readability extract failed", error);
    }

    const article = document.querySelector("article") || document.querySelector("main") || document.body;
    const content = normalizeArticleHtml(article ? article.innerHTML : document.body.innerHTML);
    const desc = document.querySelector('meta[name="description"]');
    return {
      title: getPageTitle(document.title),
      content: content,
      desc: getPageDescription(desc ? desc.getAttribute("content") || "" : ""),
      thumb: getFirstImage(content, article),
      link: location.href
    };
  }

  const ACCOUNT_ORDER = {
    weixin: 1,
    zhihu: 2,
    weibo: 3,
    toutiao: 4,
    bilibili: 5,
    csdn: 6,
    juejin: 7
  };
  const activeTaskPanels = new Map();
  // the panel that is currently open, so that it can be refreshed when accounts change elsewhere
  let livePanel = null;

  function isTaskRunning(accountsNode) {
    return Array.from(activeTaskPanels.values()).some((tracked) => tracked.accountsNode === accountsNode);
  }

  // an account added in another tab (the add-account page) shows up in the open panel without reopening it
  if (chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      const target = livePanel;
      if (areaName !== "local" || !changes.accounts || !target || !target.accountsNode.isConnected) {
        return;
      }
      if (isTaskRunning(target.accountsNode)) {
        return;
      }
      target.refresh();
    });
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getAccountKey(account) {
    return [
      account.type || "",
      account.uid || account.id || account.userId || "",
      account.title || account.blogName || account.displayName || ""
    ].join(":");
  }

  function sortAccounts(accounts) {
    return (accounts || []).slice().sort((left, right) => {
      const leftOrder = ACCOUNT_ORDER[left.type] || 999;
      const rightOrder = ACCOUNT_ORDER[right.type] || 999;
      if (leftOrder !== rightOrder) {
        return leftOrder - rightOrder;
      }
      return getAccountKey(left).localeCompare(getAccountKey(right));
    });
  }

  function syncCheckedKeys(accountsNode, selectedKeys) {
    Array.from(accountsNode.querySelectorAll('input[name="wechatsync-account"]')).forEach((input) => {
      if (!input.dataset.accountKey) {
        return;
      }
      if (input.checked) {
        selectedKeys.add(input.dataset.accountKey);
      } else {
        selectedKeys.delete(input.dataset.accountKey);
      }
    });
  }

  function buildAccountRow(account, selectedKeys) {
    const icon = account.icon || account.avatar || chrome.runtime.getURL("images/wordpress.ico");
    const title = account.title || account.blogName || account.displayName || account.type;
    const key = getAccountKey(account);
    const checked = selectedKeys.has(key) ? " checked" : "";
    return `
      <label style="display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid #f1f5f9;cursor:pointer">
        <input type="checkbox" name="wechatsync-account" data-account-key="${escapeHtml(key)}" style="margin:0"${checked}>
        <img src="${escapeHtml(icon)}" style="width:20px;height:20px;object-fit:contain" />
        <span style="font-size:13px;color:#111827">${escapeHtml(title)}</span>
        <span style="margin-left:auto;font-size:12px;color:#64748b">${escapeHtml(account.displayName || account.type)}</span>
      </label>
    `;
  }

  function renderTaskStatus(task, accountsNode, statusNode) {
    if (!task || !task.accounts) {
      return;
    }
    accountsNode.innerHTML = task.accounts
      .map((account) => {
        const icon = account.icon || account.avatar || chrome.runtime.getURL("images/wordpress.ico");
        const title = account.title || account.blogName || account.displayName || account.type;
        const detail = account.msg && account.msg !== "同步完成" ? escapeHtml(account.msg) : "";
        const message =
          account.status === "done" && account.editResp && account.editResp.draftLink
            ? `<span style="color:#16a34a">同步成功</span><a href="${account.editResp.draftLink}" target="_blank" style="margin-left:8px;color:#2563eb;text-decoration:none">查看草稿</a>${detail ? `<div style="margin-top:4px;color:#475569">${detail}</div>` : ""}`
            : account.status === "failed"
              ? `<span style="color:#dc2626">同步失败：${escapeHtml(account.error || account.msg || "未知错误")}</span>`
              : `<span style="color:#64748b">${escapeHtml(account.msg || "同步中...")}</span>`;
        return `
          <div style="display:flex;align-items:flex-start;gap:8px;padding:8px 0;border-bottom:1px solid #f1f5f9">
            <img src="${icon}" style="width:20px;height:20px;object-fit:contain;margin-top:1px" />
            <div style="min-width:0;flex:1">
              <div style="font-size:13px;color:#111827">${title}</div>
              <div style="font-size:12px;margin-top:3px;line-height:1.45;word-break:break-word">${message}</div>
            </div>
          </div>
        `;
      })
      .join("");
    statusNode.textContent =
      task.status === "done"
        ? "同步完成"
        : task.status === "failed"
          ? "部分或全部平台同步失败"
          : "同步中...";
    statusNode.style.color = task.status === "failed" ? "#dc2626" : "#64748b";
  }

  function isTerminalTask(task) {
    return task && (task.status === "done" || task.status === "failed");
  }

  async function refreshTaskStatus(guid, accountsNode, statusNode) {
    const response = await sendMessage({ action: "getTask", guid: guid });
    const task = response && response.result;
    if (task) {
      renderTaskStatus(task, accountsNode, statusNode);
    }
    return task;
  }

  function finishTrackedTask(guid) {
    const tracked = activeTaskPanels.get(guid);
    if (tracked && tracked.timer) {
      clearInterval(tracked.timer);
    }
    activeTaskPanels.delete(guid);
  }

  function pollTask(guid, accountsNode, statusNode) {
    let times = 0;
    const timer = setInterval(async () => {
      times += 1;
      if (!accountsNode.isConnected || !statusNode.isConnected) {
        finishTrackedTask(guid);
        return;
      }
      const task = await refreshTaskStatus(guid, accountsNode, statusNode);
      if (isTerminalTask(task)) {
        finishTrackedTask(guid);
        return;
      }
      if (times >= 300) {
        const finalTask = await refreshTaskStatus(guid, accountsNode, statusNode).catch(() => null);
        if (isTerminalTask(finalTask)) {
          finishTrackedTask(guid);
        } else {
          finishTrackedTask(guid);
          statusNode.textContent = "等待超时，请稍后在平台草稿箱确认";
          statusNode.style.color = "#dc2626";
        }
      }
    }, 1000);
    activeTaskPanels.set(guid, { accountsNode, statusNode, timer });
    refreshTaskStatus(guid, accountsNode, statusNode).then((task) => {
      if (isTerminalTask(task)) {
        finishTrackedTask(guid);
      }
    });
    return timer;
  }

  function emptyArticle() {
    return {
      title: "",
      desc: "",
      thumb: "",
      content: "",
      link: location.href
    };
  }

  function renderArticleSummary(panel, article) {
    const thumbNode = panel.querySelector("#wechatsync-mv3-article-thumb");
    const titleNode = panel.querySelector("#wechatsync-mv3-article-title");
    const descNode = panel.querySelector("#wechatsync-mv3-article-desc");
    if (thumbNode) {
      thumbNode.innerHTML = article.thumb
        ? `<img src="${article.thumb}" style="width:72px;height:54px;object-fit:cover;border-radius:4px;background:#f1f5f9" />`
        : "";
    }
    if (titleNode) {
      titleNode.textContent = article.title || "未命名文章";
    }
    if (descNode) {
      descNode.textContent = article.desc || location.href;
    }
  }

  function renderAccounts(accounts, accountsNode, submitButton, selectedKeys) {
    syncCheckedKeys(accountsNode, selectedKeys);
    const usableAccounts = sortAccounts(
      (accounts || []).filter((account) => !account.supportTypes || account.supportTypes.indexOf("html") > -1)
    );
    accountsNode.innerHTML = usableAccounts.length
      ? usableAccounts.map((account) => buildAccountRow(account, selectedKeys)).join("")
      : '<div style="font-size:13px;color:#dc2626;padding:8px 0">没有识别到可同步账号。请先登录目标平台，或点击下方按钮添加 WordPress / Typecho 站点。</div>';
    submitButton.disabled = !usableAccounts.length;
    submitButton.style.background = usableAccounts.length ? "#2563eb" : "#94a3b8";
    return usableAccounts;
  }

  async function openPanel() {
    let article = emptyArticle();
    let usableAccounts = [];
    const selectedAccountKeys = new Set();

    let panel = document.getElementById(PANEL_ID);
    if (panel) {
      panel.remove();
    }

    panel = document.createElement("div");
    panel.id = PANEL_ID;
    panel.style.cssText =
      "position:fixed;right:20px;top:20px;z-index:2147483647;width:380px;max-width:calc(100vw - 40px);max-height:calc(100vh - 40px);overflow:auto;background:#fff;border:1px solid #dbe3ef;border-radius:8px;box-shadow:0 18px 56px rgba(15,23,42,.28);font-family:Arial,sans-serif;color:#111827";
    panel.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid #e5e7eb">
        <strong style="font-size:15px">同步当前文章</strong>
        <button type="button" id="wechatsync-mv3-close" style="margin-left:auto;border:0;background:transparent;font-size:22px;line-height:1;cursor:pointer;color:#64748b">&times;</button>
      </div>
      <div style="padding:14px 16px">
        <div style="display:flex;gap:10px;margin-bottom:12px">
          <div id="wechatsync-mv3-article-thumb"></div>
          <div style="min-width:0">
            <div id="wechatsync-mv3-article-title" style="font-size:14px;font-weight:700;line-height:1.4;word-break:break-word">正在读取文章...</div>
            <div id="wechatsync-mv3-article-desc" style="font-size:12px;color:#64748b;margin-top:4px;line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${location.href}</div>
          </div>
        </div>
        <div style="font-size:13px;font-weight:700;margin:10px 0 6px">选择同步平台</div>
        <div id="wechatsync-mv3-accounts">
          <div style="font-size:13px;color:#64748b;padding:8px 0">正在加载账号...</div>
        </div>
        <div style="margin-top:8px">
          <button type="button" id="wechatsync-mv3-add-account" style="border:0;background:transparent;padding:0;font-size:12px;color:#2563eb;cursor:pointer">添加 WordPress / Typecho 站点</button>
        </div>
        <div id="wechatsync-mv3-status" style="font-size:12px;color:#64748b;margin-top:10px;min-height:18px"></div>
        <button type="button" id="wechatsync-mv3-submit" disabled style="width:100%;margin-top:12px;border:0;border-radius:6px;background:#94a3b8;color:white;height:36px;font-size:14px;cursor:pointer">同步</button>
      </div>
    `;
    document.documentElement.appendChild(panel);
    showToast("同步面板已打开");

    const accountsNode = panel.querySelector("#wechatsync-mv3-accounts");
    const submitButton = panel.querySelector("#wechatsync-mv3-submit");
    panel.querySelector("#wechatsync-mv3-close").addEventListener("click", () => {
      for (const [guid, tracked] of activeTaskPanels) {
        if (tracked.accountsNode && panel.contains(tracked.accountsNode)) {
          finishTrackedTask(guid);
        }
      }
      if (livePanel && livePanel.accountsNode === accountsNode) {
        livePanel = null;
      }
      panel.remove();
    });
    accountsNode.addEventListener("change", (event) => {
      const input = event.target;
      if (!input || input.name !== "wechatsync-account" || !input.dataset.accountKey) {
        return;
      }
      if (input.checked) {
        selectedAccountKeys.add(input.dataset.accountKey);
      } else {
        selectedAccountKeys.delete(input.dataset.accountKey);
      }
    });
    Promise.resolve().then(() => {
      article = extractArticle();
      renderArticleSummary(panel, article);
    });
    const render = (accounts) => {
      usableAccounts = renderAccounts(accounts, accountsNode, submitButton, selectedAccountKeys);
      return usableAccounts;
    };
    // an answer requested before the last account change may not contain that change yet
    let accountRevision = 0;
    const loadAccounts = (action) => {
      const requestedAt = accountRevision;
      return sendMessage({ action }).then((accounts) =>
        requestedAt === accountRevision ? accounts : sendMessage({ action: "getCachedAccount" })
      );
    };
    livePanel = {
      accountsNode,
      refresh() {
        accountRevision += 1;
        return loadAccounts("getCachedAccount")
          .then((accounts) => {
            if (Array.isArray(accounts) && accountsNode.isConnected) {
              render(accounts);
            }
          })
          .catch(() => null);
      }
    };
    loadAccounts("getCachedAccount").then((accounts) => {
      if (accounts && accounts.length) {
        render(accounts);
      }
    });
    loadAccounts("getAccount").then(render);
    panel.querySelector("#wechatsync-mv3-add-account").addEventListener("click", async () => {
      const status = panel.querySelector("#wechatsync-mv3-status");
      const response = await sendMessage({ action: "openAddAccountPage" });
      const opened = !!(response && response.result);
      status.textContent = opened
        ? "已在新标签页打开添加账号页，添加后这里的列表会自动更新。"
        : "打开添加账号页失败，请重试。";
      status.style.color = opened ? "#64748b" : "#dc2626";
    });
    panel.querySelector("#wechatsync-mv3-submit").addEventListener("click", async () => {
      syncCheckedKeys(accountsNode, selectedAccountKeys);
      const accountByKey = new Map(usableAccounts.map((account) => [getAccountKey(account), account]));
      const selectedAccounts = Array.from(selectedAccountKeys).map((key) => accountByKey.get(key)).filter(Boolean);
      const status = panel.querySelector("#wechatsync-mv3-status");
      if (!selectedAccounts.length) {
        status.textContent = "请至少选择一个平台";
        status.style.color = "#dc2626";
        return;
      }
      status.textContent = "正在提交同步任务...";
      status.style.color = "#64748b";
      const guid = await sendMessage({
        action: "addTask",
        task: {
          post: {
            title: article.title,
            content: article.content,
            post_title: article.title,
            post_content: article.content,
            post_thumbnail: article.thumb,
            thumb: article.thumb,
            desc: article.desc,
            link: article.link
          },
          accounts: selectedAccounts
        }
      });
      status.textContent = guid ? "任务已提交，等待同步结果..." : "任务提交失败";
      if (guid) {
        pollTask(guid, accountsNode, status);
      }
    });
  }

  chrome.runtime.onMessage.addListener((message) => {
    if (message && message.method === "taskUpdate" && message.task && message.task.guid) {
      const tracked = activeTaskPanels.get(message.task.guid);
      if (tracked && tracked.accountsNode.isConnected && tracked.statusNode.isConnected) {
        renderTaskStatus(message.task, tracked.accountsNode, tracked.statusNode);
        if (isTerminalTask(message.task)) {
          finishTrackedTask(message.task.guid);
        }
      }
      return;
    }
    if (
      message &&
      (message.action === "openMv3SyncPanel" || message.method === "fetchArticle")
    ) {
      openPanel().catch((error) => {
        console.error("MV3 panel failed", error);
        showToast("同步面板打开失败：" + (error && error.message ? error.message : String(error)));
      });
    }
  });
})();
  
