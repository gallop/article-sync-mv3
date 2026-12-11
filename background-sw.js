const STORAGE_KEYS = {
  accounts: "accounts",
  tasks: "tasks",
  mv3State: "mv3_state",
  debugLogs: "mv3_debug_logs",
  publicAccountsCache: "public_accounts_cache"
};

const HEADER_RULE_START_ID = 1000;
const HEADER_RULES = [
  {
    urlFilter: "||bizapi.csdn.net/",
    origin: "https://editor.csdn.net",
    referer: "https://editor.csdn.net/",
    excludedInitiatorDomains: [
      "csdn.net",
      "app-blog.csdn.net",
      "editor.csdn.net",
      "mp.csdn.net",
      "blog.csdn.net",
      "www.csdn.net"
    ]
  },
  {
    urlFilter: "||imgservice.csdn.net/direct/v1.0/image/upload",
    origin: "https://editor.csdn.net",
    referer: "https://editor.csdn.net/",
    excludedInitiatorDomains: [
      "csdn.net",
      "app-blog.csdn.net",
      "editor.csdn.net",
      "mp.csdn.net",
      "blog.csdn.net",
      "www.csdn.net"
    ]
  },
  {
    urlFilter: "||i.cnblogs.com/",
    origin: "https://i.cnblogs.com",
    referer: "https://i.cnblogs.com/"
  },
  {
    urlFilter: "||api.juejin.cn/",
    origin: "https://juejin.cn",
    referer: "https://juejin.cn/"
  },
  {
    urlFilter: "||gateway.segmentfault.com/",
    origin: "https://segmentfault.com",
    referer: "https://segmentfault.com/"
  },
  {
    urlFilter: "||baijiahao.baidu.com/",
    origin: "https://baijiahao.baidu.com",
    referer: "https://baijiahao.baidu.com/"
  },
  {
    urlFilter: "||mp.dayu.com/",
    origin: "https://mp.dayu.com",
    referer: "https://mp.dayu.com/"
  },
  {
    urlFilter: "||www.douban.com/",
    origin: "https://www.douban.com",
    referer: "https://www.douban.com"
  },
  {
    urlFilter: "||www.imooc.com/article",
    origin: "https://www.imooc.com",
    referer: "https://www.imooc.com/"
  },
  {
    urlFilter: "||my.oschina.net/u",
    origin: "https://my.oschina.net",
    referer: "https://my.oschina.net/"
  },
  {
    urlFilter: "||mp.sohu.com/mpbp",
    origin: "https://mp.sohu.com",
    referer: "https://mp.sohu.com/"
  },
  {
    urlFilter: "||mp.xueqiu.com/xq/statuses",
    origin: "https://mp.xueqiu.com",
    referer: "https://mp.xueqiu.com"
  },
  {
    urlFilter: "||www.yuque.com/api/",
    origin: "https://www.yuque.com",
    referer: "https://www.yuque.com/dashboard"
  },
  {
    urlFilter: "||mp.weixin.qq.com/cgi-bin",
    origin: "https://mp.weixin.qq.com",
    referer: "https://mp.weixin.qq.com/cgi-bin/appmsg"
  },
  {
    urlFilter: "||mp.toutiao.com/mp",
    origin: "https://mp.toutiao.com",
    referer: "https://mp.toutiao.com/profile_v4/graphic/publish"
  },
  {
    urlFilter: "||mp.toutiao.com/tools",
    origin: "https://mp.toutiao.com",
    referer: "https://mp.toutiao.com/profile_v4/graphic/publish"
  },
  {
    urlFilter: "||card.weibo.com/",
    origin: "https://card.weibo.com",
    referer: "https://card.weibo.com/"
  },
  {
    urlFilter: "||zhuanlan.zhihu.com/api/",
    origin: "https://zhuanlan.zhihu.com",
    referer: "https://zhuanlan.zhihu.com/"
  },
  {
    urlFilter: "||api.bilibili.com/x/article/",
    origin: "https://member.bilibili.com",
    referer: "https://member.bilibili.com/platform/upload/text"
  }
];

const guid = () =>
  "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (ch) => {
    const value = (Math.random() * 16) | 0;
    return (ch === "x" ? value : (value & 0x3) | 0x8).toString(16);
  });

const storageGet = (keys) =>
  new Promise((resolve) => chrome.storage.local.get(keys, resolve));

const storageSet = (items) =>
  new Promise((resolve) => chrome.storage.local.set(items, resolve));

const updateDynamicRules = (options) =>
  new Promise((resolve, reject) => {
    if (!chrome.declarativeNetRequest) {
      resolve(false);
      return;
    }
    chrome.declarativeNetRequest.updateDynamicRules(options, () => {
      const error = chrome.runtime.lastError;
      if (error) {
        reject(new Error(error.message));
        return;
      }
      resolve(true);
    });
  });

const removeAllContextMenus = () =>
  new Promise((resolve) => chrome.contextMenus.removeAll(resolve));

const createNotification = (id, options) =>
  new Promise((resolve) => {
    if (!chrome.notifications) {
      resolve(false);
      return;
    }
    chrome.notifications.create(id, options, () => resolve(true));
  });

async function debugLog(message, details = {}, visible = false) {
  const entry = {
    time: new Date().toISOString(),
    message,
    details
  };
  console.log("[MV3 DEBUG]", entry);
  try {
    const data = await storageGet([STORAGE_KEYS.debugLogs]);
    const logs = parseStoredJson(data[STORAGE_KEYS.debugLogs], []);
    logs.push(entry);
    while (logs.length > 80) {
      logs.shift();
    }
    await storageSet({ [STORAGE_KEYS.debugLogs]: logs });
  } catch (error) {
    console.warn("debugLog storage failed", error);
  }
  if (visible) {
    await createNotification(`debug_${Date.now()}`, {
      type: "basic",
      iconUrl: "icon.png",
      title: "文章同步助手调试",
      message: message.slice(0, 180)
    });
  }
}

function parseStoredJson(value, fallback) {
  if (Array.isArray(value) || (value && typeof value === "object")) {
    return value;
  }
  if (typeof value !== "string" || value.trim() === "") {
    return fallback;
  }
  try {
    return JSON.parse(value);
  } catch (error) {
    console.warn("Failed to parse stored JSON", error);
    return fallback;
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function withTimeout(promise, timeoutMs, message) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(message)), timeoutMs))
  ]);
}

const createTab = (options) =>
  new Promise((resolve, reject) => {
    chrome.tabs.create(options, (tab) => {
      const error = chrome.runtime.lastError;
      if (error) {
        reject(new Error(error.message));
        return;
      }
      resolve(tab);
    });
  });

const getTab = (tabId) =>
  new Promise((resolve, reject) => {
    chrome.tabs.get(tabId, (tab) => {
      const error = chrome.runtime.lastError;
      if (error) {
        reject(new Error(error.message));
        return;
      }
      resolve(tab);
    });
  });

const queryTabs = (queryInfo) =>
  new Promise((resolve, reject) => {
    chrome.tabs.query(queryInfo, (tabs) => {
      const error = chrome.runtime.lastError;
      if (error) {
        reject(new Error(error.message));
        return;
      }
      resolve(tabs || []);
    });
  });

const removeTab = (tabId) =>
  new Promise((resolve) => {
    chrome.tabs.remove(tabId, () => resolve(!chrome.runtime.lastError));
  });

async function waitForTabComplete(tabId, timeoutMs = 20000, label = "页面") {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    const tab = await getTab(tabId);
    if (tab.status === "complete") {
      return tab;
    }
    await sleep(300);
  }
  throw new Error(`${label}加载超时`);
}

async function getAccounts() {
  const data = await storageGet([STORAGE_KEYS.accounts]);
  const storedAccounts = parseStoredJson(data[STORAGE_KEYS.accounts], []);
  const publicAccounts = await getPublicAccounts();
  return enrichAccounts(mergeAccounts(storedAccounts, publicAccounts));
}

async function getCachedAccounts() {
  const data = await storageGet([STORAGE_KEYS.accounts, STORAGE_KEYS.publicAccountsCache]);
  const storedAccounts = parseStoredJson(data[STORAGE_KEYS.accounts], []);
  const publicAccounts = parseStoredJson(data[STORAGE_KEYS.publicAccountsCache], []);
  return enrichAccounts(mergeAccounts(storedAccounts, publicAccounts));
}

async function getTasks() {
  const data = await storageGet([STORAGE_KEYS.tasks]);
  return parseStoredJson(data[STORAGE_KEYS.tasks], []);
}

async function setTasks(tasks) {
  await storageSet({ [STORAGE_KEYS.tasks]: tasks });
  await updateBadge(tasks);
}

async function updateBadge(tasks) {
  const waitCount = tasks.filter((task) => task && task.status === "wait").length;
  await chrome.action.setBadgeText({ text: waitCount ? String(waitCount) : "" });
  await chrome.action.setBadgeBackgroundColor({ color: "#d93025" });
}

function enrichAccounts(accounts) {
  return accounts.map((account) => {
    if (!account || typeof account !== "object") {
      return account;
    }
    if (account.type === "wordpress" && !account.icon) {
      return { ...account, icon: chrome.runtime.getURL("images/wordpress.ico") };
    }
    if (account.type === "typecho" && !account.icon) {
      return { ...account, icon: chrome.runtime.getURL("images/typecho.ico") };
    }
    if (account.type === "toutiao") {
      return { ...account, icon: chrome.runtime.getURL("images/toutiao.svg") };
    }
    return account;
  });
}

function mergeAccounts(storedAccounts, publicAccounts) {
  const result = [];
  const seen = new Set();
  for (const account of [...(publicAccounts || []), ...(storedAccounts || [])]) {
    if (!account || !account.type) {
      continue;
    }
    const key = `${account.type}:${account.uid || account.id || account.blogName || ""}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    result.push(account);
  }
  return result;
}

async function addTask(rawTask, sender) {
  const task = {
    ...rawTask,
    status: "wait",
    guid: rawTask && rawTask.guid ? rawTask.guid : guid(),
    createdAt: Date.now(),
    mv3Pending: true,
    senderTabId: sender && sender.tab ? sender.tab.id : null
  };
  const tasks = await getTasks();
  tasks.push(task);
  while (tasks.length > 25) {
    tasks.shift();
  }
  await setTasks(tasks);
  processTask(task.guid).catch((error) => {
    console.error("processTask failed", error);
  });
  return task;
}

async function setTaskStatus(taskGuid, patch) {
  const tasks = await getTasks();
  const nextTasks = tasks.map((task) =>
    task && task.guid === taskGuid ? { ...task, ...patch, updatedAt: Date.now() } : task
  );
  await setTasks(nextTasks);
  return nextTasks.find((task) => task && task.guid === taskGuid) || null;
}

async function notifyTask(task) {
  if (!task || !task.senderTabId) {
    return;
  }
  try {
    await chrome.tabs.sendMessage(task.senderTabId, {
      method: "taskUpdate",
      task
    });
  } catch (error) {
    console.warn("notifyTask skipped", error);
  }
}

function escapeXml(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function unescapeXml(value) {
  return String(value == null ? "" : value)
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&amp;/g, "&");
}

async function fetchText(url, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeout || 8000);
  const { timeout: _timeout, ...fetchOptions } = options;
  const response = await fetch(url, {
    credentials: "include",
    ...fetchOptions,
    signal: fetchOptions.signal || controller.signal,
    headers: {
      ...(fetchOptions.headers || {})
    }
  }).finally(() => clearTimeout(timeout));
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`${url} ${response.status}: ${text.slice(0, 200)}`);
  }
  return text;
}

async function fetchJson(url, options = {}) {
  const text = await fetchText(url, options);
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`${url} returned non-JSON response`);
  }
}

async function fetchBlob(url, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeout || 15000);
  const { timeout: _timeout, ...fetchOptions } = options;
  const response = await fetch(url, {
    credentials: "include",
    ...fetchOptions,
    signal: fetchOptions.signal || controller.signal,
    headers: {
      ...(fetchOptions.headers || {})
    }
  }).finally(() => clearTimeout(timeout));
  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(`${url} ${response.status}: ${text.slice(0, 200)}`);
  }
  return response.blob();
}

function formBody(values) {
  const body = new URLSearchParams();
  Object.entries(values || {}).forEach(([key, value]) => {
    body.append(key, value == null ? "" : String(value));
  });
  return body;
}

function textFromHtml(html) {
  return String(html || "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .trim();
}

function basicHtmlToMarkdown(html) {
  return String(html || "")
    .replace(/<img\b[^>]*>/gi, (tag) => {
      const src =
        getHtmlAttribute(tag, "data-src") ||
        getHtmlAttribute(tag, "data-original") ||
        getHtmlAttribute(tag, "data-actualsrc") ||
        getHtmlAttribute(tag, "src");
      const alt = getHtmlAttribute(tag, "alt") || "image";
      return src ? `\n\n![${alt}](${src})\n\n` : "";
    })
    .replace(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi, "\n\n# $1\n\n")
    .replace(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi, "\n\n## $1\n\n")
    .replace(/<h3\b[^>]*>([\s\S]*?)<\/h3>/gi, "\n\n### $1\n\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<\/div>/gi, "\n")
    .replace(/<\/li>/gi, "\n")
    .replace(/<li\b[^>]*>/gi, "- ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .split("\n")
    .map((line) => unescapeXml(line).trimEnd())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function getHtmlMeta(html, key) {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const first = new RegExp(
    `<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']*)["'][^>]*>`,
    "i"
  );
  const second = new RegExp(
    `<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["']${escaped}["'][^>]*>`,
    "i"
  );
  const match = String(html || "").match(first) || String(html || "").match(second);
  return match ? unescapeXml(match[1]) : "";
}

function getJsValue(source, key) {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(`${escaped}\\s*[:=]\\s*["']([^"']+)["']`, "i"),
    new RegExp(`["']${escaped}["']\\s*:\\s*["']([^"']+)["']`, "i"),
    new RegExp(`\\[["']${escaped}["']\\]\\s*=\\s*["']([^"']+)["']`, "i")
  ];
  const match = patterns.map((pattern) => String(source || "").match(pattern)).find(Boolean);
  return match ? match[1] : "";
}

function getJsScalarValue(source, key) {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const stringValue = getJsValue(source, key);
  if (stringValue) {
    return stringValue;
  }
  const patterns = [
    new RegExp(`${escaped}\\s*[:=]\\s*(\\d+)`, "i"),
    new RegExp(`["']${escaped}["']\\s*:\\s*(\\d+)`, "i")
  ];
  const match = patterns.map((pattern) => String(source || "").match(pattern)).find(Boolean);
  return match ? match[1] : "";
}

function getHtmlAttribute(tag, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = String(tag || "").match(new RegExp(`\\s${escaped}\\s*=\\s*(["'])(.*?)\\1`, "i"));
  return match ? unescapeXml(match[2]) : "";
}

function setHtmlAttribute(tag, name, value) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const safeValue = escapeXml(value);
  const pattern = new RegExp(`(\\s${escaped}\\s*=\\s*)(["'])(.*?)\\2`, "i");
  if (pattern.test(tag)) {
    return String(tag).replace(pattern, `$1"${safeValue}"`);
  }
  return String(tag).replace(/<img\b/i, `<img ${name}="${safeValue}"`);
}

async function hmacSha256Base64(secret, message) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return btoa(String.fromCharCode(...new Uint8Array(signature)));
}

function getCookie(details) {
  return new Promise((resolve) => {
    if (!chrome.cookies) {
      resolve(null);
      return;
    }
    chrome.cookies.get(details, resolve);
  });
}

function decodeCookieValue(value) {
  try {
    return decodeURIComponent(value || "");
  } catch (error) {
    return value || "";
  }
}

function publicAccountMeta(type, meta) {
  return {
    type,
    supportTypes: ["html"],
    ...meta
  };
}

function serializeXmlRpcValue(value) {
  if (value === null || value === undefined) {
    return "<string></string>";
  }
  if (typeof value === "boolean") {
    return `<boolean>${value ? 1 : 0}</boolean>`;
  }
  if (typeof value === "number" && Number.isInteger(value)) {
    return `<int>${value}</int>`;
  }
  if (typeof value === "number") {
    return `<double>${value}</double>`;
  }
  if (Array.isArray(value)) {
    return `<array><data>${value
      .map((item) => `<value>${serializeXmlRpcValue(item)}</value>`)
      .join("")}</data></array>`;
  }
  if (typeof value === "object") {
    return `<struct>${Object.keys(value)
      .filter((key) => value[key] !== undefined)
      .map(
        (key) =>
          `<member><name>${escapeXml(key)}</name><value>${serializeXmlRpcValue(
            value[key]
          )}</value></member>`
      )
      .join("")}</struct>`;
  }
  return `<string>${escapeXml(value)}</string>`;
}

async function xmlRpcCall(url, methodName, params) {
  const text = await xmlRpcCallRaw(url, methodName, params);
  return parseXmlRpcResponse(text);
}

async function xmlRpcCallRaw(url, methodName, params) {
  const body = `<?xml version="1.0"?><methodCall><methodName>${escapeXml(
    methodName
  )}</methodName><params>${params
    .map((param) => `<param><value>${serializeXmlRpcValue(param)}</value></param>`)
    .join("")}</params></methodCall>`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "text/xml"
    },
    body
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`XML-RPC ${response.status}: ${text.slice(0, 300)}`);
  }
  return text;
}

function parseXmlRpcResponse(xml) {
  if (/<fault>/.test(xml)) {
    const fault = parseXmlRpcStruct(xml);
    throw new Error(fault.faultString || "XML-RPC fault");
  }
  const valueMatch = xml.match(/<param>\s*<value>([\s\S]*)<\/value>\s*<\/param>/);
  if (!valueMatch) {
    return null;
  }
  return parseXmlRpcValue(valueMatch[1]);
}

function parseXmlRpcStruct(xml) {
  const result = {};
  const memberPattern =
    /<member>\s*<name>([\s\S]*?)<\/name>\s*<value>([\s\S]*?)<\/value>\s*<\/member>/g;
  let match;
  while ((match = memberPattern.exec(xml))) {
    result[unescapeXml(match[1])] = parseXmlRpcValue(match[2]);
  }
  return result;
}

function parseXmlRpcValue(xml) {
  const trimmed = xml.trim();
  if (trimmed.includes("<array>")) {
    return parseXmlRpcArray(trimmed);
  }
  if (trimmed.includes("<struct>")) {
    return parseXmlRpcStruct(trimmed);
  }
  const stringMatch = trimmed.match(/<string>([\s\S]*?)<\/string>/);
  if (stringMatch) {
    return unescapeXml(stringMatch[1]);
  }
  const intMatch = trimmed.match(/<(?:int|i4)>([\s\S]*?)<\/(?:int|i4)>/);
  if (intMatch) {
    return parseInt(intMatch[1], 10);
  }
  const doubleMatch = trimmed.match(/<double>([\s\S]*?)<\/double>/);
  if (doubleMatch) {
    return parseFloat(doubleMatch[1]);
  }
  const booleanMatch = trimmed.match(/<boolean>([\s\S]*?)<\/boolean>/);
  if (booleanMatch) {
    return booleanMatch[1] === "1";
  }
  const dateMatch = trimmed.match(/<dateTime\.iso8601>([\s\S]*?)<\/dateTime\.iso8601>/);
  if (dateMatch) {
    return unescapeXml(dateMatch[1]);
  }
  return unescapeXml(trimmed.replace(/<[^>]+>/g, ""));
}

function parseXmlRpcArray(xml) {
  const dataMatch = xml.match(/<data>([\s\S]*?)<\/data>/);
  if (!dataMatch) {
    return [];
  }
  const values = [];
  const valuePattern = /<value>([\s\S]*?)<\/value>/g;
  let match;
  while ((match = valuePattern.exec(dataMatch[1]))) {
    values.push(parseXmlRpcValue(match[1]));
  }
  return values;
}

function createWordpressDriver(account) {
  const params = (account && account.params) || {};
  const wpUrl = String(params.wpUrl || "").replace(/\/+$/, "");
  const wpUser = params.wpUser || "";
  const wpPwd = params.wpPwd || "";
  const isTypecho = account.type === "typecho";
  if (!wpUrl || !wpUser || !wpPwd) {
    throw new Error("WordPress/Typecho account params are incomplete");
  }
  const rpcUrl = isTypecho ? `${wpUrl}/action/xmlrpc` : `${wpUrl}/xmlrpc.php`;

  return {
    async getMetaData() {
      const xml = await xmlRpcCallRaw(rpcUrl, "wp.getUsersBlogs", [wpUser, wpPwd]);
      if (/<fault>/.test(xml)) {
        parseXmlRpcResponse(xml);
      }
      const blogNameMatch = xml.match(
        /<name>blogName<\/name>\s*<value>\s*<string>([\s\S]*?)<\/string>\s*<\/value>/
      );
      const urlMatch = xml.match(
        /<name>url<\/name>\s*<value>\s*<string>([\s\S]*?)<\/string>\s*<\/value>/
      );
      return {
        blogName: blogNameMatch ? unescapeXml(blogNameMatch[1]) : wpUrl,
        url: urlMatch ? unescapeXml(urlMatch[1]) : wpUrl
      };
    },
    async addPost(post) {
      if (isTypecho) {
        return { status: "success", post_id: "1" };
      }
      const postId = await xmlRpcCall(rpcUrl, "wp.newPost", [
        0,
        wpUser,
        wpPwd,
        post
      ]);
      return { status: "success", post_id: postId };
    },
    async editPost(postId, post) {
      if (isTypecho) {
        const createdId = await xmlRpcCall(rpcUrl, "metaWeblog.newPost", [
          0,
          wpUser,
          wpPwd,
          {
            title: post.post_title,
            description: String(post.post_content || "").trim()
          },
          false
        ]);
        return {
          status: "success",
          post_id: createdId,
          draftLink: `${wpUrl}?p=${createdId}`
        };
      }
      await xmlRpcCall(rpcUrl, "wp.editPost", [0, wpUser, wpPwd, postId, post]);
      return {
        status: "success",
        post_id: postId,
        draftLink: `${wpUrl}?p=${postId}`
      };
    }
  };
}

function createCsdnDriver() {
  async function getCookieMeta() {
    const urls = ["https://www.csdn.net", "https://blog.csdn.net", "https://mp.csdn.net"];
    let userNameCookie = null;
    let userNickCookie = null;
    let auCookie = null;
    for (const url of urls) {
      userNameCookie = userNameCookie || (await getCookie({ url, name: "UserName" }));
      userNickCookie = userNickCookie || (await getCookie({ url, name: "UserNick" }));
      auCookie = auCookie || (await getCookie({ url, name: "AU" }));
    }
    const userName = decodeCookieValue(userNameCookie && userNameCookie.value);
    if (!userName) {
      throw new Error("CSDN 未登录或账号 Cookie 不存在");
    }
    const nickName = decodeCookieValue(userNickCookie && userNickCookie.value) || userName;
    const avatarKey = decodeCookieValue((auCookie && auCookie.value) || userName);
    const avatar = `https://avatar.csdn.net/${avatarKey.split("").join("/")}/2_${userName}.jpg`;
    return {
      csdnid: userName,
      username: nickName,
      avatarurl: avatar
    };
  }

  async function buildSignature(path) {
    const nonce = guid();
    const signText = `POST\n*/*\n\napplication/json\n\nx-ca-key:203803574\nx-ca-nonce:${nonce}\n${path}`;
    return {
      "Content-Type": "application/json",
      "x-ca-key": "203803574",
      "x-ca-nonce": nonce,
      "x-ca-signature": await hmacSha256Base64(
        "9znpamsyl2c7cdrr9sas0le9vbc3r6ba",
        signText
      ),
      "x-ca-signature-headers": "x-ca-key,x-ca-nonce"
    };
  }

  async function acquireCsdnEditorTab() {
    const patterns = [
      "https://mp.csdn.net/mp_blog/creation/editor*",
      "https://mp.csdn.net/*",
      "https://editor.csdn.net/*"
    ];
    for (const url of patterns) {
      const tabs = await queryTabs({ url });
      const tab = tabs.find((item) => item && item.id && !item.discarded);
      if (tab) {
        if (tab.status !== "complete") {
          await waitForTabComplete(tab.id, 25000, "CSDN 编辑器页面");
        }
        return { tab, shouldRemove: false };
      }
    }
    const tab = await createTab({
      url: "https://mp.csdn.net/mp_blog/creation/editor",
      active: false
    });
    await waitForTabComplete(tab.id, 25000, "CSDN 编辑器页面");
    return { tab, shouldRemove: true };
  }

  function normalizeCsdnArticleId(value) {
    if (!value) {
      return "";
    }
    const text = String(value);
    const exact = text.match(/^\d{5,}$/);
    if (exact) {
      return exact[0];
    }
    const match =
      text.match(/[?&]articleId=(\d{5,})/) ||
      text.match(/[?&]article_id=(\d{5,})/) ||
      text.match(/\/article\/details\/(\d{5,})/) ||
      text.match(/\/editor\/(\d{5,})/) ||
      text.match(/\/md\/?\?articleId=(\d{5,})/);
    return match ? match[1] : "";
  }

  function getCsdnImageExtension(url, blob) {
    const type = String((blob && blob.type) || "").toLowerCase();
    const mimeExt = {
      "image/jpeg": "jpg",
      "image/jpg": "jpg",
      "image/png": "png",
      "image/gif": "gif",
      "image/webp": "webp",
      "image/bmp": "bmp"
    };
    if (mimeExt[type]) {
      return mimeExt[type];
    }
    try {
      const parsed = new URL(url);
      const queryExt = parsed.searchParams.get("wx_fmt") || parsed.searchParams.get("format") || "";
      const ext = String(queryExt || (parsed.pathname.match(/\.([a-z0-9]+)$/i) || [])[1] || "").toLowerCase();
      if (["jpg", "jpeg", "png", "gif", "webp", "bmp"].includes(ext)) {
        return ext === "jpeg" ? "jpg" : ext;
      }
    } catch (error) {
      return "";
    }
    return "";
  }

  function isCsdnImageUrl(url) {
    try {
      const hostname = new URL(url).hostname;
      return /(^|\.)csdn(img)?\.(cn|net)$/.test(hostname) || /(^|\.)csdnimg\.cn$/.test(hostname);
    } catch (error) {
      return false;
    }
  }

  async function requestCsdnUpload(ext) {
    const commonHeaders = {
      Accept: "application/json, text/plain, */*",
      "x-image-app": "direct_blog",
      "x-image-suffix": ext,
      "x-image-dir": "direct"
    };
    const uploadRequests = [
      {
        url:
          "https://imgservice.csdn.net/direct/v1.0/image/upload" +
          `?type=blog_picture&rtype=blog_picture&x-image-template=&x-image-app=direct_blog&x-image-dir=direct&x-image-suffix=${encodeURIComponent(ext)}`,
        headers: commonHeaders
      },
      {
        url:
          "https://imgservice.csdn.net/direct/v1.0/image/upload" +
          `?type=blog&rtype=markdown&x-image-template=&x-image-app=direct_blog&x-image-dir=direct&x-image-suffix=${encodeURIComponent(ext)}`,
        headers: commonHeaders
      },
      {
        url: "https://imgservice.csdn.net/direct/v1.0/image/upload?watermark=&type=blog&rtype=markdown",
        headers: commonHeaders
      },
      {
        url:
          "https://imgservice.csdn.net/direct/v1.0/image/upload" +
          `?watermark=&type=blog&rtype=markdown&x-image-template=standard&x-image-app=direct_blog&x-image-dir=direct&x-image-suffix=${encodeURIComponent(ext)}`,
        headers: {
          ...commonHeaders,
          "x-image-template": "standard"
        }
      },
      {
        url:
          "https://imgservice.csdn.net/direct/v1.0/image/upload" +
          `?watermark=&type=blog&rtype=markdown&app=direct_blog&dir=direct&suffix=${encodeURIComponent(ext)}`,
        headers: commonHeaders
      }
    ];
    const errors = [];
    for (const request of uploadRequests) {
      try {
        const result = await fetchJson(request.url, {
          method: "GET",
          headers: request.headers,
          timeout: 15000
        });
        const data = result.data || result;
        if (isValidCsdnUploadAuth(data)) {
          return data;
        }
        errors.push(result.msg || result.message || JSON.stringify(result).slice(0, 200));
      } catch (error) {
        errors.push(error && error.message ? error.message : String(error));
      }
    }
    throw new Error(`CSDN 图片上传授权获取失败：${errors.filter(Boolean).join("；") || "接口未返回上传凭证"}`);
  }

  async function requestCsdnUploadFromEditor(ext) {
    let tab = null;
    let shouldRemoveTab = false;
    try {
      const acquired = await acquireCsdnEditorTab();
      tab = acquired.tab;
      shouldRemoveTab = acquired.shouldRemove;
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        world: "MAIN",
        args: [ext],
        func: async (fileExt) => {
          const headers = {
            Accept: "application/json, text/plain, */*",
            "x-image-app": "direct_blog",
            "x-image-suffix": fileExt,
            "x-image-dir": "direct"
          };
          const requests = [
            "https://imgservice.csdn.net/direct/v1.0/image/upload" +
              `?type=blog_picture&rtype=blog_picture&x-image-template=&x-image-app=direct_blog&x-image-dir=direct&x-image-suffix=${encodeURIComponent(fileExt)}`,
            "https://imgservice.csdn.net/direct/v1.0/image/upload" +
              `?type=blog&rtype=markdown&x-image-template=&x-image-app=direct_blog&x-image-dir=direct&x-image-suffix=${encodeURIComponent(fileExt)}`,
            "https://imgservice.csdn.net/direct/v1.0/image/upload?watermark=&type=blog&rtype=markdown",
            "https://imgservice.csdn.net/direct/v1.0/image/upload" +
              `?watermark=&type=blog&rtype=markdown&x-image-template=standard&x-image-app=direct_blog&x-image-dir=direct&x-image-suffix=${encodeURIComponent(fileExt)}`
          ];
          const errors = [];
          for (const url of requests) {
            try {
              const response = await fetch(url, {
                method: "GET",
                credentials: "include",
                headers
              });
              const text = await response.text();
              let result = null;
              try {
                result = JSON.parse(text);
              } catch (error) {
                result = null;
              }
              const data = result && (result.data || result);
              if (
                response.ok &&
                data &&
                data.host &&
                data.filePath &&
                data.policy &&
                data.signature &&
                (data.accessId || data.AccessKeyId)
              ) {
                return { ok: true, data };
              }
              errors.push(
                result
                  ? result.msg || result.message || JSON.stringify(result).slice(0, 200)
                  : `${response.status}: ${text.slice(0, 120)}`
              );
            } catch (error) {
              errors.push(error && error.message ? error.message : String(error));
            }
          }
          return {
            ok: false,
            error: errors.filter(Boolean).join("；") || "接口未返回上传凭证",
            href: location.href,
            origin: location.origin
          };
        }
      });
      const result = results && results[0] && results[0].result;
      if (result && result.ok && result.data) {
        return result.data;
      }
      throw new Error(
        `CSDN 页面态图片上传授权获取失败：${(result && result.error) || "无返回"}${
          result && result.origin ? `（页面：${result.origin}）` : ""
        }`
      );
    } finally {
      if (shouldRemoveTab && tab && tab.id) {
        await removeTab(tab.id);
      }
    }
  }

  async function requestCsdnUploadWithFallback(ext) {
    try {
      return await requestCsdnUpload(ext);
    } catch (error) {
      return requestCsdnUploadFromEditor(ext);
    }
  }

  async function blobToDataUrl(blob) {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let binary = "";
    const chunkSize = 0x8000;
    for (let index = 0; index < bytes.length; index += chunkSize) {
      binary += String.fromCharCode.apply(null, bytes.subarray(index, index + chunkSize));
    }
    return `data:${blob.type || "image/png"};base64,${btoa(binary)}`;
  }

  async function uploadCsdnImageFromEditor(blob, ext) {
    let tab = null;
    let shouldRemoveTab = false;
    try {
      const dataUrl = await blobToDataUrl(blob);
      const acquired = await acquireCsdnEditorTab();
      tab = acquired.tab;
      shouldRemoveTab = acquired.shouldRemove;
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        world: "MAIN",
        args: [dataUrl, ext, blob.type || `image/${ext}`],
        func: async (imageDataUrl, fileExt, mimeType) => {
          function sleepInPage(ms) {
            return new Promise((resolve) => setTimeout(resolve, ms));
          }

          function withTimeoutInPage(promise, timeoutMs, message) {
            return Promise.race([
              promise,
              new Promise((_, reject) => setTimeout(() => reject(new Error(message)), timeoutMs))
            ]);
          }

          function withTimeout(promise, ms, message) {
            return Promise.race([
              promise,
              new Promise((_, reject) => setTimeout(() => reject(new Error(message)), ms))
            ]);
          }

          function loadExternalScript(src) {
            return new Promise((resolve, reject) => {
              const existed = Array.from(document.scripts).some((script) => script.src === src);
              if (existed) {
                resolve();
                return;
              }
              const script = document.createElement("script");
              script.src = src;
              script.async = false;
              script.onload = () => resolve();
              script.onerror = () => reject(new Error(`脚本加载失败：${src}`));
              (document.head || document.documentElement).appendChild(script);
            });
          }

          async function ensureCsdnUploadScripts() {
            if (!window.jQuery) {
              await loadExternalScript("https://g.csdnimg.cn/lib/jquery/1.12.4/jquery.min.js");
            }
            if (!window.csdn || !window.csdn.httpGateway || !window.csdn.axios) {
              await loadExternalScript("https://g.csdnimg.cn/csdn-http/1.0.2/csdn-http.js");
            }
            if (!window.csdn || !window.csdn.upload || !window.csdn.upload.uploadImg) {
              await loadExternalScript("https://g.csdnimg.cn/csdn-upload/2.0.1/csdn-upload.js");
            }
          }

          async function waitForCsdnUpload() {
            const startedAt = Date.now();
            while (Date.now() - startedAt < 20000) {
              const upload = window.csdn && window.csdn.upload;
              if (upload && upload.uploadImg) {
                return upload;
              }
              await sleepInPage(300);
            }
            return null;
          }

          function dataUrlToBlob(dataUrl) {
            const parts = String(dataUrl || "").split(",");
            const meta = parts[0] || "";
            const base64 = parts.slice(1).join(",");
            const typeMatch = meta.match(/data:([^;]+)/i);
            const contentType = typeMatch && typeMatch[1] ? typeMatch[1] : "image/png";
            const binary = atob(base64);
            const bytes = new Uint8Array(binary.length);
            for (let index = 0; index < binary.length; index += 1) {
              bytes[index] = binary.charCodeAt(index);
            }
            return new Blob([bytes], { type: contentType });
          }

          function getCsdnUploadState() {
            return {
              href: location.href,
              readyState: document.readyState,
              hasJquery: Boolean(window.jQuery),
              hasCsdn: Boolean(window.csdn),
              hasHttpGateway: Boolean(window.csdn && window.csdn.httpGateway),
              hasAxiosFactory: Boolean(window.csdn && window.csdn.axios),
              hasUpload: Boolean(window.csdn && window.csdn.upload),
              hasUploadImg: Boolean(window.csdn && window.csdn.upload && window.csdn.upload.uploadImg)
            };
          }

          function isLikelyImageUrl(value) {
            if (typeof value !== "string" || !/^https?:\/\//i.test(value)) {
              return false;
            }
            try {
              const parsed = new URL(value);
              return /\.(jpe?g|png|gif|webp|bmp|heif)(\?|#|$)/i.test(parsed.pathname);
            } catch (error) {
              return false;
            }
          }

          function findUrl(value) {
            if (!value) {
              return "";
            }
            if (typeof value === "string") {
              return isLikelyImageUrl(value) ? value : "";
            }
            if (Array.isArray(value)) {
              for (const item of value) {
                const found = findUrl(item);
                if (found) {
                  return found;
                }
              }
              return "";
            }
            if (typeof value === "object") {
              const data = value.data && typeof value.data === "object" ? value.data : null;
              const direct =
                (data && (data.imageUrl || data.url || data.imgUrl || data.src || data.location)) ||
                value.imageUrl ||
                value.url ||
                value.imgUrl ||
                value.src ||
                value.location;
              if (isLikelyImageUrl(direct)) {
                return direct;
              }
              for (const key of Object.keys(value)) {
                if (/^(config|request|headers|status|statusText|callbackUrl|callbackURL|host)$/i.test(key)) {
                  continue;
                }
                const found = findUrl(value[key]);
                if (found) {
                  return found;
                }
              }
            }
            return "";
          }

          try {
            await ensureCsdnUploadScripts();
          } catch (error) {
            return {
              ok: false,
              error: error && error.message ? error.message : String(error),
              state: getCsdnUploadState()
            };
          }
          const upload = await waitForCsdnUpload();
          if (!upload) {
            return {
              ok: false,
              error: "CSDN 上传组件未加载",
              state: getCsdnUploadState()
            };
          }
          const imageBlob =
            upload.dataURItoBlob && typeof upload.dataURItoBlob === "function"
              ? upload.dataURItoBlob(imageDataUrl)
              : dataUrlToBlob(imageDataUrl);
          const file = new File([imageBlob], `cover.${fileExt}`, {
            type: mimeType || imageBlob.type || `image/${fileExt}`
          });
          try {
            const result = await withTimeout(
              upload.uploadImg({
                file,
                appName: "direct_blog",
                imageTemplate: "",
                imageDir: "direct",
                currentLine: "external"
              }),
              30000,
              "CSDN 官方上传组件执行超时"
            );
            const uploadedUrl = findUrl(result);
            return uploadedUrl
              ? { ok: true, url: uploadedUrl }
              : {
                  ok: false,
                  error: `CSDN 上传完成但未返回图片地址：${JSON.stringify(result, (_key, value) => {
                    if (value instanceof HTMLElement || value instanceof Node) {
                      return "[DOM Node]";
                    }
                    if (typeof value === "function") {
                      return "[Function]";
                    }
                    return value;
                  }).slice(0, 300)}`
                };
          } catch (error) {
            return {
              ok: false,
              error: error && error.message ? error.message : String(error),
              state: getCsdnUploadState()
            };
          }
        }
      });
      const result = results && results[0] && results[0].result;
      if (result && result.ok && result.url) {
        return result.url;
      }
      throw new Error(`CSDN 页面态图片上传失败：${(result && result.error) || "无返回"}`);
    } finally {
      if (shouldRemoveTab && tab && tab.id) {
        await removeTab(tab.id);
      }
    }
  }

  function isValidCsdnUploadAuth(data) {
    return Boolean(
      data &&
        data.host &&
        data.filePath &&
        data.policy &&
        data.signature &&
        (data.accessId || data.AccessKeyId)
    );
  }

  function appendCsdnUploadFormFields(form, upload) {
    const accessKeyId = upload.accessId || upload.AccessKeyId || "";
    const callbackUrl = upload.callbackUrl || upload.callbackURL || "";
    const isObsUpload =
      /myhuaweicloud\.com/i.test(upload.host || "") || Boolean(upload.callbackBody || callbackUrl);
    const callbackBody =
      upload.callbackBody ||
      JSON.stringify({
        rtype: "$(x:rtype)",
        watermark: "$(x:watermark)",
        templateName: "$(x:templateName)",
        filePath: "$(x:filePath)",
        isAudit: "$(x:isAudit)",
        "x-image-app": "$(x:x-image-app)",
        type: "$(x:type)",
        "x-image-suffix": "$(x:x-image-suffix)",
        username: "$(x:username)"
      });
    form.append("key", upload.filePath);
    form.append("policy", upload.policy);
    form.append("signature", upload.signature);
    if (!isObsUpload && upload.callback) {
      form.append("callback", upload.callback);
    }
    if (isObsUpload && callbackUrl) {
      form.append("callbackUrl", callbackUrl);
    }
    if (isObsUpload) {
      form.append("callbackBody", callbackBody);
      form.append("callbackBodyType", upload.callbackBodyType || "application/json");
    }
    if (accessKeyId) {
      form.append(isObsUpload ? "AccessKeyId" : "OSSAccessKeyId", accessKeyId);
    }
    form.append("success_action_status", "200");
    if (isObsUpload) {
      form.append("x:rtype", upload.rtype || upload["x:rtype"] || "blog_picture");
      form.append("x:filePath", upload.filePath);
      form.append("x:isAudit", String(upload.isAudit || upload["x:isAudit"] || 1));
      form.append("x:x-image-app", upload.imageApp || upload["x:x-image-app"] || "direct_blog");
      form.append(
        "x:x-image-suffix",
        upload.imageSuffix || upload["x:x-image-suffix"] || getCsdnImageExtension(upload.filePath) || "png"
      );
      form.append("x:type", upload.type || upload["x:type"] || "blog_picture");
      form.append("x:watermark", upload.watermark || upload["x:watermark"] || "");
      form.append("x:templateName", upload.templateName || upload["x:templateName"] || "");
      if (upload.username || upload["x:username"]) {
        form.append("x:username", upload.username || upload["x:username"]);
      }
    }
  }

  function getCsdnUploadedImageUrl(upload, responseText, result) {
    const data = result && (result.data || result);
    const url =
      (data && (data.imageUrl || data.url || data.imgUrl || data.src)) ||
      (result && (result.imageUrl || result.url || result.imgUrl || result.src));
    if (url) {
      return url;
    }
    const xmlLocation = responseText && responseText.match(/<Location>([\s\S]*?)<\/Location>/i);
    if (xmlLocation && xmlLocation[1]) {
      return xmlLocation[1].replace(/&amp;/g, "&");
    }
    if (upload.url) {
      return upload.url;
    }
    if (upload.imageUrl) {
      return upload.imageUrl;
    }
    return "";
  }

  async function uploadCsdnImage(url) {
    if (!url) {
      return "";
    }
    if (isCsdnImageUrl(url)) {
      return url;
    }
    const blob = await fetchBlob(url, {
      headers: {
        Referer: new URL(url).origin + "/"
      },
      timeout: 20000
    });
    const ext = getCsdnImageExtension(url, blob);
    if (!ext) {
      throw new Error("CSDN 封面上传失败：不支持的图片格式");
    }
    try {
      const upload = await requestCsdnUploadWithFallback(ext);
      const form = new FormData();
      appendCsdnUploadFormFields(form, upload);
      form.append("file", blob, `cover.${ext}`);
      const response = await fetch(upload.host, {
        method: "POST",
        credentials: "omit",
        body: form
      });
      const text = await response.text();
      let result = null;
      try {
        result = JSON.parse(text);
      } catch (error) {
        result = null;
      }
      const uploadedUrl = getCsdnUploadedImageUrl(upload, text, result);
      if (!response.ok || !uploadedUrl || (result && result.code != null && result.code !== 200 && result.code !== 0)) {
        throw new Error(`CSDN 封面上传失败：${(result && (result.msg || result.message)) || text.slice(0, 120)}`);
      }
      return uploadedUrl;
    } catch (error) {
      return uploadCsdnImageFromEditor(blob, ext);
    }
  }

  return {
    async getMetaData() {
      let user = null;
      try {
        const result = await fetchJson("https://me.csdn.net/api/user/show");
        user = result.data || result;
      } catch (error) {
        user = await getCookieMeta();
      }
      if (!user || !user.csdnid) {
        throw new Error("CSDN 未登录或账号信息不可用");
      }
      return publicAccountMeta("csdn", {
        uid: user.csdnid,
        title: user.username || "CSDN",
        avatar: user.avatarurl || "",
        displayName: "CSDN",
        home: "https://mp.csdn.net/",
        icon: "https://g.csdnimg.cn/static/logo/favicon32.ico"
      });
    },
    async addPost() {
      return { status: "success", post_id: "" };
    },
    async editPost(postId, post) {
      const path = "/blog-console-api/v1/postedit/saveArticle";
      const markdown = post.markdown || basicHtmlToMarkdown(post.post_content);
      const coverUrl = post.post_thumbnail || post.thumb || "";
      let uploadedCoverUrl = "";
      let coverUploadWarning = "";
      if (coverUrl) {
        try {
          uploadedCoverUrl = await uploadCsdnImage(coverUrl);
        } catch (error) {
          coverUploadWarning = error && error.message ? error.message : String(error);
        }
      }
      const body = {
        article_id: postId || "",
        id: postId || "",
        articleedittype: 1,
        authorized_status: false,
        content: post.post_content || "",
        cover_images: uploadedCoverUrl ? [uploadedCoverUrl] : [],
        cover_type: uploadedCoverUrl ? 1 : 0,
        Description: String(post.desc || textFromHtml(post.post_content)).slice(0, 200),
        markdowncontent: markdown,
        not_auto_saved: "1",
        original_link: "",
        readType: "public",
        reason: "",
        source: "pc_mdeditor",
        status: 2,
        tags: "",
        title: post.post_title || "",
        type: "original",
        visible_range: 0
      };
      const response = await fetchJson(`https://bizapi.csdn.net${path}`, {
        method: "POST",
        headers: await buildSignature(path),
        body: JSON.stringify(body)
      });
      if (response.code !== 200 && response.code !== 0) {
        throw new Error(response.msg || response.message || "CSDN 草稿保存失败");
      }
      const data = response.data || {};
      const rawId =
        data.id ||
        data.articleId ||
        data.article_id ||
        data.articleid ||
        response.id ||
        response.articleId ||
        response.article_id ||
        postId;
      const id =
        normalizeCsdnArticleId(rawId) ||
        normalizeCsdnArticleId(data.url) ||
        normalizeCsdnArticleId(response.url);
      if (!id) {
        throw new Error("CSDN 草稿保存成功但未返回文章 ID，请在 CSDN 草稿箱确认");
      }
      return {
        status: "success",
        post_id: id,
        draftLink: `https://mp.csdn.net/mp_blog/creation/editor/${id}`,
        msg: coverUploadWarning
          ? `草稿已保存，封面未上传：${coverUploadWarning}`
          : "草稿已保存"
      };
    }
  };
}

function createJuejinDriver(account = {}) {
  const imageUploadCache = new Map();
  const imageReplacementMap = new Map();
  const temporaryJuejinDraftIds = new Set();
  let juejinPasteUploadTab = null;

  function randomUuid() {
    return `${Date.now()}${Math.random().toString(16).slice(2)}`;
  }

  function getImageSourceFromTag(tag) {
    return (
      getHtmlAttribute(tag, "src") ||
      getHtmlAttribute(tag, "data-src") ||
      getHtmlAttribute(tag, "data-original") ||
      getHtmlAttribute(tag, "data-actualsrc") ||
      getHtmlAttribute(tag, "data-lazy-src") ||
      getHtmlAttribute(tag, "_src")
    );
  }

  function getImageUploadSourceFromTag(tag) {
    return (
      getHtmlAttribute(tag, "data-src") ||
      getHtmlAttribute(tag, "data-original") ||
      getHtmlAttribute(tag, "data-actualsrc") ||
      getHtmlAttribute(tag, "data-lazy-src") ||
      getHtmlAttribute(tag, "_src") ||
      getHtmlAttribute(tag, "src")
    );
  }

  function rememberImageReplacement(source, uploaded) {
    if (!source || !uploaded || source === uploaded) {
      return;
    }
    const normalized = source.indexOf("//") === 0 ? `https:${source}` : source;
    [source, normalized, escapeXml(source), escapeXml(normalized)].forEach((key) => {
      if (key) {
        imageReplacementMap.set(key, uploaded);
      }
    });
  }

  function replaceKnownImageUrls(text) {
    let nextText = String(text || "");
    for (const [source, uploaded] of imageReplacementMap) {
      nextText = nextText.split(source).join(uploaded);
    }
    return nextText;
  }

  function replaceJuejinImageAttributes(tag, url) {
    return ["src", "data-src", "data-original", "data-actualsrc", "data-lazy-src", "_src", "srcset", "data-srcset"].reduce(
      (nextTag, name) => setHtmlAttribute(nextTag, name, url),
      tag
    );
  }

  function isJuejinImage(url) {
    return /^https?:\/\/(?:p\d+-juejin\.byteimg\.com|lf\d+-cdn-tos\.bytescm\.com|lf\d+-web-assets\.juejin\.cn)\//i.test(
      url || ""
    );
  }

  function getImageExtension(url, blob) {
    const mimeMap = {
      "image/jpeg": "jpg",
      "image/jpg": "jpg",
      "image/png": "png",
      "image/gif": "gif",
      "image/webp": "webp",
      "image/bmp": "bmp"
    };
    const byMime = mimeMap[(blob && blob.type) || ""];
    if (byMime) {
      return byMime;
    }
    try {
      const pathname = new URL(url).pathname;
      const match = pathname.match(/\.([a-z0-9]+)$/i);
      return match ? match[1].toLowerCase() : "jpg";
    } catch (error) {
      return "jpg";
    }
  }

  async function getJuejinUserId() {
    if (account && account.uid) {
      return account.uid;
    }
    const result = await fetchJson("https://api.juejin.cn/user_api/v1/user/get");
    const user = result.data || {};
    return user.user_id || "";
  }

  async function acquireJuejinEditorTab() {
    const patterns = ["https://juejin.cn/editor/drafts*", "https://juejin.cn/editor/*"];
    for (const url of patterns) {
      const tabs = await queryTabs({ url });
      const tab = tabs.find((item) => item && item.id && !item.discarded);
      if (tab) {
        if (tab.status !== "complete") {
          await waitForTabComplete(tab.id, 25000, "掘金编辑器页面");
        }
        return { tab, shouldRemove: false };
      }
    }
    const tab = await createTab({
      url: "https://juejin.cn/editor/drafts/new",
      active: false
    });
    await waitForTabComplete(tab.id, 25000, "掘金编辑器页面");
    return { tab, shouldRemove: true };
  }

  async function blobToDataUrl(blob) {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let binary = "";
    const chunkSize = 0x8000;
    for (let index = 0; index < bytes.length; index += chunkSize) {
      binary += String.fromCharCode.apply(null, bytes.subarray(index, index + chunkSize));
    }
    return `data:${blob.type || "image/jpeg"};base64,${btoa(binary)}`;
  }

  async function getJuejinPasteUploadTab() {
    if (juejinPasteUploadTab && juejinPasteUploadTab.id) {
      try {
        const tab = await getTab(juejinPasteUploadTab.id);
        if (tab && !tab.discarded) {
          if (tab.status !== "complete") {
            await waitForTabComplete(tab.id, 25000, "掘金编辑器页面");
          }
          return tab;
        }
      } catch (error) {
        juejinPasteUploadTab = null;
      }
    }
    juejinPasteUploadTab = await createTab({
      url: "https://juejin.cn/editor/drafts/new",
      active: false
    });
    await waitForTabComplete(juejinPasteUploadTab.id, 25000, "掘金编辑器页面");
    return juejinPasteUploadTab;
  }

  async function closeJuejinPasteUploadTab() {
    const tab = juejinPasteUploadTab;
    juejinPasteUploadTab = null;
    if (tab && tab.id) {
      try {
        await removeTab(tab.id);
      } catch (error) {
        // The tab may already be closed by the browser or user.
      }
    }
  }

  function rememberTemporaryJuejinDraft(draftId) {
    if (draftId) {
      temporaryJuejinDraftIds.add(String(draftId));
    }
  }

  async function deleteJuejinDraft(draftId) {
    if (!draftId) {
      return false;
    }
    const payloads = [{ draft_id: String(draftId) }, { id: String(draftId) }];
    for (const body of payloads) {
      try {
        await fetchJson("https://api.juejin.cn/content_api/v1/article_draft/delete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          timeout: 10000
        });
        return true;
      } catch (error) {
        // Try the next known payload shape.
      }
    }
    return false;
  }

  async function cleanupTemporaryJuejinDrafts(keepDraftId) {
    const ids = Array.from(temporaryJuejinDraftIds).filter(
      (draftId) => draftId && String(draftId) !== String(keepDraftId || "")
    );
    temporaryJuejinDraftIds.clear();
    for (const draftId of ids) {
      await deleteJuejinDraft(draftId);
    }
  }

  async function uploadImageBlobFromEditor(blob, sourceUrl) {
    const ext = getImageExtension(sourceUrl, blob);
    const dataUrl = await blobToDataUrl(blob);
    const tab = await getJuejinPasteUploadTab();
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      world: "MAIN",
      args: [dataUrl, `image.${ext}`, blob.type || `image/${ext}`],
      func: async (imageDataUrl, fileName, mimeType) => {
          function sleepInPage(ms) {
            return new Promise((resolve) => setTimeout(resolve, ms));
          }

          function dataUrlToBlob(dataUrl) {
            const parts = String(dataUrl || "").split(",");
            const meta = parts[0] || "";
            const base64 = parts.slice(1).join(",");
            const typeMatch = meta.match(/data:([^;]+)/i);
            const contentType = typeMatch && typeMatch[1] ? typeMatch[1] : "image/jpeg";
            const binary = atob(base64);
            const bytes = new Uint8Array(binary.length);
            for (let index = 0; index < binary.length; index += 1) {
              bytes[index] = binary.charCodeAt(index);
            }
            return new Blob([bytes], { type: contentType });
          }

          function isUploadedJuejinImage(url) {
            return /^https?:\/\/(?:p\d+-juejin\.byteimg\.com|lf\d+-cdn-tos\.bytescm\.com)\//i.test(
              url || ""
            );
          }

          function findUploadedImageUrl(value) {
            const matches = String(value || "").match(
              /https?:\/\/(?:p\d+-juejin\.byteimg\.com|lf\d+-cdn-tos\.bytescm\.com)\/[^\s"'<>)]*/gi
            );
            if (!matches || !matches.length) {
              return "";
            }
            return matches.find(isUploadedJuejinImage) || "";
          }

          function collectEditorText() {
            const parts = [];
            document
              .querySelectorAll("textarea,input")
              .forEach((node) => parts.push(node.value || ""));
            document
              .querySelectorAll(".cm-content,.CodeMirror-code,.bytemd-editor,[contenteditable='true']")
              .forEach((node) => parts.push(node.innerText || "", node.textContent || ""));
            return parts.join("\n");
          }

          function findPasteTarget() {
            const selectors = [
              ".CodeMirror textarea",
              ".bytemd-editor .CodeMirror textarea",
              ".cm-content",
              "textarea",
              "[contenteditable='true']",
              ".ProseMirror"
            ];
            for (const selector of selectors) {
              const node = document.querySelector(selector);
              if (node) {
                return node;
              }
            }
            return document.activeElement || document.body;
          }

          function dispatchEditorInput(node) {
            node.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "deleteContent" }));
            node.dispatchEvent(new Event("change", { bubbles: true }));
          }

          function clearEditorContent(target) {
            const codeMirror = document.querySelector(".CodeMirror");
            if (codeMirror && codeMirror.CodeMirror && typeof codeMirror.CodeMirror.setValue === "function") {
              codeMirror.CodeMirror.setValue("");
              return true;
            }
            const textareas = Array.from(document.querySelectorAll("textarea"));
            if (textareas.length) {
              textareas.forEach((node) => {
                node.value = "";
                dispatchEditorInput(node);
              });
              return true;
            }
            const editable = document.querySelector("[contenteditable='true'],.cm-content,.ProseMirror") || target;
            if (editable && editable !== document.body) {
              editable.textContent = "";
              dispatchEditorInput(editable);
              return true;
            }
            return false;
          }

          async function waitForPasteTarget() {
            const startedAt = Date.now();
            while (Date.now() - startedAt < 30000) {
              const target = findPasteTarget();
              if (target && target !== document.body) {
                return target;
              }
              await sleepInPage(500);
            }
            return findPasteTarget();
          }

          function dispatchPaste(target, file) {
            const dataTransfer = new DataTransfer();
            dataTransfer.items.add(file);
            if (typeof target.focus === "function") {
              target.focus();
            }
            if (typeof target.click === "function") {
              target.click();
            }
            let event;
            try {
              event = new ClipboardEvent("paste", {
                bubbles: true,
                cancelable: true,
                clipboardData: dataTransfer
              });
              if (!event.clipboardData || !event.clipboardData.files.length) {
                throw new Error("ClipboardEvent clipboardData unavailable");
              }
            } catch (error) {
              event = new Event("paste", { bubbles: true, cancelable: true });
              Object.defineProperty(event, "clipboardData", { value: dataTransfer });
            }
            return target.dispatchEvent(event);
          }

          const blob = dataUrlToBlob(imageDataUrl);
          const file = new File([blob], fileName, { type: mimeType || blob.type || "image/jpeg" });
          const target = await waitForPasteTarget();
          if (!target) {
            return { ok: false, error: "掘金编辑器未加载" };
          }
          clearEditorContent(target);
          await sleepInPage(200);
          const before = collectEditorText();
          try {
            dispatchPaste(target, file);
            const startedAt = Date.now();
            while (Date.now() - startedAt < 45000) {
              const text = collectEditorText();
              const diffText = before && text.indexOf(before) >= 0 ? text.replace(before, "") : text;
              const url = findUploadedImageUrl(diffText) || findUploadedImageUrl(text);
              if (url) {
                clearEditorContent(target);
                return { ok: true, url };
              }
              await sleepInPage(500);
            }
            return { ok: false, error: "掘金粘贴上传未返回图片地址" };
          } catch (error) {
            return { ok: false, error: error && error.message ? error.message : String(error) };
          }
      }
    });
    const result = results && results[0] && results[0].result;
    if (result && result.ok && result.url && isJuejinImage(result.url)) {
      return result.url;
    }
    throw new Error((result && result.error) || "掘金页面态图片上传失败");
  }

  async function getJuejinImageUrl(uri) {
    if (!uri || /^https?:\/\//i.test(uri)) {
      return uri || "";
    }
    const result = await fetchJson(
      `https://api.juejin.cn/imagex/v2/get_img_url?uri=${encodeURIComponent(uri)}&img_type=private`,
      { timeout: 20000 }
    );
    return (
      (result.data && (result.data.main_url || result.data.url)) ||
      result.main_url ||
      result.url ||
      ""
    );
  }

  async function uploadRemoteImage(src) {
    if (!src || /^blob:/i.test(src)) {
      return "";
    }
    if (isJuejinImage(src)) {
      return src;
    }
    const normalized = src.indexOf("//") === 0 ? `https:${src}` : src;
    if (imageUploadCache.has(normalized)) {
      const uploaded = imageUploadCache.get(normalized);
      rememberImageReplacement(src, uploaded);
      rememberImageReplacement(normalized, uploaded);
      return uploaded;
    }
    try {
      const blob = await fetchBlob(normalized, {
        headers: /^https?:\/\//i.test(normalized) ? { Referer: new URL(normalized).origin + "/" } : {},
        timeout: 15000
      });
      const uploaded = await withTimeout(
        uploadImageBlobFromEditor(blob, normalized),
        60000,
        "掘金页面态图片上传超时"
      );
      if (uploaded && isJuejinImage(uploaded)) {
        imageUploadCache.set(normalized, uploaded);
        rememberImageReplacement(src, uploaded);
        rememberImageReplacement(normalized, uploaded);
        return uploaded;
      }
    } catch (error) {
      // Fall through to Juejin's remote-url importer as a secondary path.
    }
    const result = await fetchJson(`https://juejin.cn/image/urlSave?aid=2608&uuid=${randomUuid()}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: normalized,
        version: "2.0",
        imgType: "private"
      }),
      timeout: 10000
    });
    const saved = (result.data && (result.data.uri || result.data.url || result.data)) || result.uri || result.url || "";
    const imageUrl = await getJuejinImageUrl(saved);
    if (!imageUrl || !isJuejinImage(imageUrl)) {
      throw new Error("掘金图片转存后仍是外链，已拒绝写入草稿");
    }
    imageUploadCache.set(normalized, imageUrl);
    rememberImageReplacement(src, imageUrl);
    rememberImageReplacement(normalized, imageUrl);
    return imageUrl;
  }

  async function uploadRemoteImageByUrlSave(src) {
    if (!src || /^data:|^blob:/i.test(src)) {
      return "";
    }
    if (isJuejinImage(src)) {
      return src;
    }
    const normalized = src.indexOf("//") === 0 ? `https:${src}` : src;
    if (imageUploadCache.has(normalized)) {
      return imageUploadCache.get(normalized);
    }
    const result = await fetchJson(`https://juejin.cn/image/urlSave?aid=2608&uuid=${randomUuid()}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: normalized,
        version: "2.0",
        imgType: "private"
      }),
      timeout: 10000
    });
    const saved = (result.data && (result.data.uri || result.data.url || result.data)) || result.uri || result.url || "";
    const imageUrl = await getJuejinImageUrl(saved);
    if (!imageUrl || !isJuejinImage(imageUrl)) {
      return "";
    }
    imageUploadCache.set(normalized, imageUrl);
    return imageUrl;
  }

  async function rewriteMarkdownImagesForJuejin(text) {
    const source = String(text || "");
    const pattern = /(!\[[^\]]*]\()([^)]+)(\))/g;
    let cursor = 0;
    let output = "";
    let match;
    while ((match = pattern.exec(source))) {
      const imageUrl = (match[2] || "").trim();
      output += source.slice(cursor, match.index);
      cursor = match.index + match[0].length;
      if (!imageUrl || /^data:|^blob:/i.test(imageUrl)) {
        output += match[0];
        continue;
      }
      try {
        const uploaded = await uploadRemoteImage(imageUrl);
        output += uploaded ? `${match[1]}${uploaded}${match[3]}` : match[0];
      } catch (error) {
        output += match[0];
      }
    }
    return output + source.slice(cursor);
  }

  async function rewriteImagesForJuejin(html) {
    const source = String(html || "");
    const imgPattern = /<img\b[^>]*>/gi;
    let cursor = 0;
    let output = "";
    let match;
    const stats = { total: 0, uploaded: 0, failed: 0 };
    while ((match = imgPattern.exec(source))) {
      const tag = match[0];
      const src = getImageUploadSourceFromTag(tag);
      output += source.slice(cursor, match.index);
      cursor = match.index + tag.length;
      if (!src) {
        output += tag;
        continue;
      }
      stats.total += 1;
      try {
        const uploaded = await uploadRemoteImage(src);
        if (uploaded) {
          stats.uploaded += 1;
          rememberImageReplacement(src, uploaded);
          output += replaceJuejinImageAttributes(tag, uploaded);
        } else {
          stats.failed += 1;
          output += tag;
        }
      } catch (error) {
        stats.failed += 1;
        output += tag;
      }
    }
    const rewrittenHtml = await rewriteMarkdownImagesForJuejin(output + source.slice(cursor));
    return {
      html: replaceKnownImageUrls(rewrittenHtml),
      stats
    };
  }

  function countJuejinSourceImages(html) {
    const source = String(html || "");
    const htmlImages = (source.match(/<img\b[^>]*>/gi) || []).length;
    const markdownImages = (source.match(/!\[[^\]]*]\([^)]+\)/g) || []).length;
    return htmlImages + markdownImages;
  }

  async function pasteArticleToJuejinMarkdown(post) {
    const html = String((post && post.post_content) || "");
    if (!html.trim()) {
      return "";
    }
    const expectedImages = countJuejinSourceImages(html);
    const plainText = textFromHtml(html);
    const tab = await getJuejinPasteUploadTab();
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      world: "MAIN",
      args: [html, plainText, expectedImages],
      func: async (articleHtml, articleText, imageCount) => {
        function sleepInPage(ms) {
          return new Promise((resolve) => setTimeout(resolve, ms));
        }

        function isJuejinImageUrl(url) {
          return /^https?:\/\/(?:p\d+-juejin\.byteimg\.com|lf\d+-cdn-tos\.bytescm\.com)\//i.test(
            url || ""
          );
        }

        function hasExternalBlockedImage(text) {
          return /https?:\/\/(?:mmbiz\.qpic\.cn|mmbiz\.qlogo\.cn|mmbizurl\.cn)\//i.test(text || "");
        }

        function countUploadedImages(text) {
          const matches = String(text || "").match(
            /https?:\/\/(?:p\d+-juejin\.byteimg\.com|lf\d+-cdn-tos\.bytescm\.com)\/[^\s"'<>)]*/gi
          );
          if (!matches || !matches.length) {
            return 0;
          }
          return new Set(matches.filter(isJuejinImageUrl)).size;
        }

        function getDraftIdFromLocation() {
          const match = String(location.href || "").match(/\/editor\/drafts\/([^/?#]+)/i);
          return match && match[1] && match[1] !== "new" ? match[1] : "";
        }

        function collectEditorText() {
          const codeMirror = document.querySelector(".CodeMirror");
          if (codeMirror && codeMirror.CodeMirror && typeof codeMirror.CodeMirror.getValue === "function") {
            return codeMirror.CodeMirror.getValue() || "";
          }
          const textareaValues = Array.from(document.querySelectorAll("textarea"))
            .map((node) => node.value || "")
            .filter((value) => value.trim());
          if (textareaValues.length) {
            return textareaValues.sort((left, right) => right.length - left.length)[0];
          }
          const contentValues = Array.from(
            document.querySelectorAll(".cm-content,.CodeMirror-code,[contenteditable='true'],.ProseMirror")
          )
            .map((node) => node.innerText || node.textContent || "")
            .filter((value) => value.trim());
          return contentValues.sort((left, right) => right.length - left.length)[0] || "";
        }

        function findPasteTarget() {
          const selectors = [
            ".CodeMirror textarea",
            ".bytemd-editor .CodeMirror textarea",
            ".cm-content",
            "textarea",
            "[contenteditable='true']",
            ".ProseMirror"
          ];
          for (const selector of selectors) {
            const node = document.querySelector(selector);
            if (node) {
              return node;
            }
          }
          return document.activeElement || document.body;
        }

        function dispatchEditorInput(node) {
          node.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "deleteContent" }));
          node.dispatchEvent(new Event("change", { bubbles: true }));
        }

        function clearEditorContent(target) {
          const codeMirror = document.querySelector(".CodeMirror");
          if (codeMirror && codeMirror.CodeMirror && typeof codeMirror.CodeMirror.setValue === "function") {
            codeMirror.CodeMirror.setValue("");
            return true;
          }
          const textareas = Array.from(document.querySelectorAll("textarea"));
          if (textareas.length) {
            textareas.forEach((node) => {
              node.value = "";
              dispatchEditorInput(node);
            });
            return true;
          }
          const editable = document.querySelector("[contenteditable='true'],.cm-content,.ProseMirror") || target;
          if (editable && editable !== document.body) {
            editable.textContent = "";
            dispatchEditorInput(editable);
            return true;
          }
          return false;
        }

        async function waitForPasteTarget() {
          const startedAt = Date.now();
          while (Date.now() - startedAt < 30000) {
            const target = findPasteTarget();
            if (target && target !== document.body) {
              return target;
            }
            await sleepInPage(500);
          }
          return findPasteTarget();
        }

        function dispatchArticlePaste(target) {
          const dataTransfer = new DataTransfer();
          dataTransfer.setData("text/html", articleHtml || "");
          dataTransfer.setData("text/plain", articleText || "");
          if (typeof target.focus === "function") {
            target.focus();
          }
          if (typeof target.click === "function") {
            target.click();
          }
          let event;
          try {
            event = new ClipboardEvent("paste", {
              bubbles: true,
              cancelable: true,
              clipboardData: dataTransfer
            });
            if (!event.clipboardData || !event.clipboardData.getData("text/html")) {
              throw new Error("ClipboardEvent html unavailable");
            }
          } catch (error) {
            event = new Event("paste", { bubbles: true, cancelable: true });
            Object.defineProperty(event, "clipboardData", { value: dataTransfer });
          }
          return target.dispatchEvent(event);
        }

        const target = await waitForPasteTarget();
        if (!target) {
          return { ok: false, error: "掘金编辑器未加载" };
        }
        clearEditorContent(target);
        await sleepInPage(300);
        dispatchArticlePaste(target);

        const startedAt = Date.now();
        let bestText = "";
        let stableText = "";
        let stableCount = 0;
        while (Date.now() - startedAt < 45000) {
          const text = collectEditorText();
          if (text && text.trim().length > bestText.trim().length) {
            bestText = text;
          }
          if (text && text === stableText) {
            stableCount += 1;
          } else {
            stableText = text;
            stableCount = 0;
          }
          const uploadedCount = countUploadedImages(text);
          const contentReady = text.trim().length >= Math.min(80, String(articleText || "").trim().length || 1);
          const noBlockedImages = !hasExternalBlockedImage(text);
          const enoughImages = !imageCount || uploadedCount >= imageCount || uploadedCount > 0;
          const stableEnough = stableCount >= 2 && Date.now() - startedAt > 2500;
          if (contentReady && noBlockedImages && (enoughImages || stableEnough)) {
            return { ok: true, markdown: text, uploadedCount, draftId: getDraftIdFromLocation() };
          }
          await sleepInPage(500);
        }

        if (bestText.trim() && !hasExternalBlockedImage(bestText)) {
          return {
            ok: true,
            markdown: bestText,
            uploadedCount: countUploadedImages(bestText),
            draftId: getDraftIdFromLocation(),
            partial: true
          };
        }
        return { ok: false, error: "掘金整篇粘贴未完成图片转存" };
      }
    });
    const result = results && results[0] && results[0].result;
    if (result && result.ok && result.markdown && !/mmbiz\.qpic\.cn|mmbiz\.qlogo\.cn|mmbizurl\.cn/i.test(result.markdown)) {
      rememberTemporaryJuejinDraft(result.draftId);
      return {
        markdown: result.markdown.trim(),
        draftId: result.draftId || ""
      };
    }
    throw new Error((result && result.error) || "掘金整篇粘贴转换失败");
  }

  async function saveJuejinDraft(draftId, post, markdown, coverImage) {
    const payload = {
      brief_content: "",
      category_id: "0",
      cover_image: coverImage || "",
      edit_type: 10,
      html_content: "deprecated",
      link_url: "",
      mark_content: markdown,
      tag_ids: [],
      title: post.post_title || ""
    };
    if (draftId) {
      const updatePayload = {
        ...payload,
        id: String(draftId),
        draft_id: String(draftId)
      };
      try {
        const response = await fetchJson(
          "https://api.juejin.cn/content_api/v1/article_draft/update",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(updatePayload)
          }
        );
        const id = (response.data && (response.data.id || response.data.draft_id)) || draftId;
        return { id };
      } catch (error) {
        // If the editor API changed, create a regular draft and clean the temporary one later.
      }
    }
    const response = await fetchJson(
      "https://api.juejin.cn/content_api/v1/article_draft/create",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }
    );
    const id = response.data && (response.data.id || response.data.draft_id);
    if (!id) {
      throw new Error("掘金草稿创建失败");
    }
    return { id };
  }

  function htmlToMarkdown(html) {
    return String(html || "")
      .replace(/<img\b[^>]*>/gi, (tag) => {
        const src = getImageSourceFromTag(tag);
        const alt = getHtmlAttribute(tag, "alt") || "image";
        return src ? `\n\n![${alt}](${src})\n\n` : "";
      })
      .replace(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi, "\n\n# $1\n\n")
      .replace(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi, "\n\n## $1\n\n")
      .replace(/<h3\b[^>]*>([\s\S]*?)<\/h3>/gi, "\n\n### $1\n\n")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>/gi, "\n\n")
      .replace(/<\/div>/gi, "\n")
      .replace(/<\/li>/gi, "\n")
      .replace(/<li\b[^>]*>/gi, "- ")
      .replace(/<[^>]+>/g, "")
      .replace(/&nbsp;/g, " ")
      .split("\n")
      .map((line) => unescapeXml(line).trimEnd())
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  return {
    async getMetaData() {
      const result = await fetchJson("https://api.juejin.cn/user_api/v1/user/get");
      const user = result.data || {};
      if (!user.user_id) {
        throw new Error("掘金未登录或账号信息不可用");
      }
      return publicAccountMeta("juejin", {
        uid: user.user_id,
        title: user.user_name || "掘金",
        avatar: user.avatar_large || "",
        displayName: "掘金",
        home: "https://juejin.cn/editor/drafts",
        icon: "https://juejin.cn/favicon.ico"
      });
    },
    async addPost() {
      return { status: "success", post_id: "" };
    },
    async editPost(postId, post) {
      let createdDraftId = "";
      try {
        let rewriteResult = { stats: { failed: 0 } };
        let markdown = "";
        let pastedDraftId = "";
        let usedArticlePaste = false;
        try {
          const pasted = await withTimeout(
            pasteArticleToJuejinMarkdown(post),
            150000,
            "掘金整篇粘贴转换超时"
          );
          markdown = pasted.markdown || "";
          pastedDraftId = pasted.draftId || "";
          usedArticlePaste = true;
        } catch (error) {
          rewriteResult = await rewriteImagesForJuejin(post.post_content || "");
          markdown = replaceKnownImageUrls(htmlToMarkdown(rewriteResult.html));
        }
        const coverImage = post.post_thumbnail || post.thumb
          ? await (usedArticlePaste ? uploadRemoteImageByUrlSave : uploadRemoteImage)(
              post.post_thumbnail || post.thumb
            ).catch(() => "")
          : "";
        const saved = await saveJuejinDraft(pastedDraftId, post, markdown, coverImage);
        const id = saved.id;
        createdDraftId = id;
        return {
          status: "success",
          post_id: id,
          draftLink: `https://juejin.cn/editor/drafts/${id}`,
          msg:
            rewriteResult.stats && rewriteResult.stats.failed
              ? `草稿已保存，${rewriteResult.stats.failed} 张图片未上传成功`
              : "草稿已保存"
        };
      } finally {
        await closeJuejinPasteUploadTab();
        await cleanupTemporaryJuejinDrafts(createdDraftId);
      }
    }
  };
}

function createZhihuDriver() {
  async function getZhihuHeaders() {
    const cookie =
      (await getCookie({ url: "https://zhuanlan.zhihu.com", name: "_xsrf" })) ||
      (await getCookie({ url: "https://www.zhihu.com", name: "_xsrf" }));
    const headers = {
      "Content-Type": "application/json",
      Accept: "application/json, text/plain, */*",
      "X-Requested-With": "fetch"
    };
    if (cookie && cookie.value) {
      headers["X-Xsrftoken"] = cookie.value;
    }
    return headers;
  }

  function getImageSourceFromTag(tag) {
    return (
      getHtmlAttribute(tag, "data-src") ||
      getHtmlAttribute(tag, "data-original") ||
      getHtmlAttribute(tag, "data-actualsrc") ||
      getHtmlAttribute(tag, "data-lazy-src") ||
      getHtmlAttribute(tag, "_src") ||
      getHtmlAttribute(tag, "src")
    );
  }

  async function uploadRemoteImage(src) {
    if (!src || /^data:|^blob:/i.test(src)) {
      return "";
    }
    if (/^https?:\/\/pic\d+\.zhimg\.com\//i.test(src)) {
      return src;
    }
    const headers = await getZhihuHeaders();
    delete headers["Content-Type"];
    const result = await fetchJson("https://zhuanlan.zhihu.com/api/uploaded_images", {
      method: "POST",
      headers,
      body: formBody({
        url: src,
        source: "article"
      }),
      timeout: 20000
    });
    return result.src || result.url || (result.data && (result.data.src || result.data.url)) || "";
  }

  async function rewriteImagesForZhihu(html) {
    const source = String(html || "");
    const imgPattern = /<img\b[^>]*>/gi;
    let cursor = 0;
    let output = "";
    let match;
    while ((match = imgPattern.exec(source))) {
      const tag = match[0];
      const src = getImageSourceFromTag(tag);
      output += source.slice(cursor, match.index);
      cursor = match.index + tag.length;
      if (!src) {
        output += tag;
        continue;
      }
      try {
        const uploaded = await uploadRemoteImage(src);
        output += uploaded ? setHtmlAttribute(tag, "src", uploaded) : tag;
      } catch (error) {
        console.warn("Zhihu image upload skipped", src, error && error.message ? error.message : error);
        output += tag;
      }
    }
    return output + source.slice(cursor);
  }

  return {
    async getMetaData() {
      const result = await fetchJson(
        "https://www.zhihu.com/api/v4/me?include=account_status%2Cis_bind_phone%2Cis_force_renamed%2Cemail%2Crenamed_fullname"
      );
      if (!result.id) {
        throw new Error("知乎未登录或账号信息不可用");
      }
      return publicAccountMeta("zhihu", {
        uid: result.id,
        title: result.name || "知乎",
        avatar: result.avatar_url || "",
        displayName: "知乎",
        home: "https://zhuanlan.zhihu.com/write",
        icon: "https://static.zhihu.com/heifetz/favicon.ico"
      });
    },
    async addPost() {
      return { status: "success", post_id: "" };
    },
    async editPost(postId, post) {
      const content = await rewriteImagesForZhihu(post.post_content || "");
      let titleImage = "";
      if (post.thumb) {
        try {
          titleImage = await uploadRemoteImage(post.thumb);
        } catch (error) {
          console.warn("Zhihu title image upload skipped", error && error.message ? error.message : error);
        }
      }
      const draft = await fetchJson("https://zhuanlan.zhihu.com/api/articles/drafts", {
        method: "POST",
        headers: await getZhihuHeaders(),
        body: JSON.stringify({ title: post.post_title || "" })
      });
      const id = draft.id || (draft.data && draft.data.id);
      if (!id) {
        throw new Error(draft.message || draft.error || "知乎草稿创建失败");
      }
      await fetchText(`https://zhuanlan.zhihu.com/api/articles/${id}/draft`, {
        method: "PATCH",
        headers: await getZhihuHeaders(),
        body: JSON.stringify({
          title: post.post_title || "",
          content,
          isTitleImageFullScreen: false,
          titleImage
        })
      });
      return {
        status: "success",
        post_id: id,
        draftLink: `https://zhuanlan.zhihu.com/p/${id}/edit`
      };
    }
  };
}

function createBilibiliDriver() {
  const supportedImageTypes = {
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "image/heif": "heif",
    "image/heic": "heif"
  };

  const extensionTypes = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    gif: "image/gif",
    heif: "image/heif",
    heic: "image/heif"
  };

  function getImageSourceFromTag(tag) {
    return (
      getHtmlAttribute(tag, "src") ||
      getHtmlAttribute(tag, "data-src") ||
      getHtmlAttribute(tag, "data-original") ||
      getHtmlAttribute(tag, "data-actualsrc") ||
      getHtmlAttribute(tag, "data-lazy-src") ||
      getHtmlAttribute(tag, "_src")
    );
  }

  function normalizeBilibiliImageUrl(url) {
    if (!url) {
      return "";
    }
    if (url.indexOf("//") === 0) {
      return `https:${url}`;
    }
    return url;
  }

  function isBilibiliImage(url) {
    return /^https?:\/\/(?:i\d\.hdslb\.com|.*\.bilibili\.com)\//i.test(url || "");
  }

  function getImageMime(url, blob) {
    const type = String((blob && blob.type) || "").toLowerCase();
    if (supportedImageTypes[type]) {
      return type === "image/jpg" ? "image/jpeg" : type;
    }
    try {
      const parsed = new URL(url);
      const queryExt =
        parsed.searchParams.get("wx_fmt") ||
        parsed.searchParams.get("format") ||
        parsed.searchParams.get("imageMogr2/format") ||
        "";
      if (extensionTypes[String(queryExt).toLowerCase()]) {
        return extensionTypes[String(queryExt).toLowerCase()];
      }
      const path = parsed.pathname;
      const ext = (path.match(/\.([a-z0-9]+)$/i) || [])[1];
      return extensionTypes[String(ext || "").toLowerCase()] || "";
    } catch (error) {
      return "";
    }
  }

  async function convertImageToPng(blob) {
    if (typeof createImageBitmap !== "function" || typeof OffscreenCanvas === "undefined") {
      throw new Error("当前浏览器不支持图片格式转换");
    }
    const bitmap = await createImageBitmap(blob);
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const context = canvas.getContext("2d");
    context.drawImage(bitmap, 0, 0);
    bitmap.close && bitmap.close();
    return canvas.convertToBlob({ type: "image/png" });
  }

  async function uploadImageBlob(blob, csrf, ext) {
    const form = new FormData();
    form.append("binary", blob, `article.${ext}`);
    form.append("csrf", csrf);
    const result = await fetchJson("https://api.bilibili.com/x/article/creative/article/upcover", {
      method: "POST",
      body: form,
      timeout: 30000
    });
    if (result.code !== 0 || !result.data || !result.data.url) {
      throw new Error(result.message || "Bilibili 图片上传失败");
    }
    return normalizeBilibiliImageUrl(result.data.url);
  }

  async function uploadImage(src, csrf) {
    if (!src || /^data:|^blob:/i.test(src)) {
      throw new Error("Bilibili 图片链接无效");
    }
    if (isBilibiliImage(src)) {
      return src;
    }
    const blob = await fetchBlob(src, { timeout: 20000 });
    const mime = getImageMime(src, blob);
    if (mime) {
      const uploadBlob =
        blob.type === mime ? blob : new Blob([await blob.arrayBuffer()], { type: mime });
      const ext = supportedImageTypes[mime] || "jpg";
      try {
        return await uploadImageBlob(uploadBlob, csrf, ext);
      } catch (error) {
        const message = error && error.message ? error.message : String(error);
        if (message.indexOf("仅支持") === -1) {
          throw error;
        }
      }
    }
    const pngBlob = await convertImageToPng(blob);
    return uploadImageBlob(pngBlob, csrf, "png");
  }

  async function rewriteImagesForBilibili(html, csrf) {
    const source = String(html || "");
    const imgPattern = /<img\b[^>]*>/gi;
    let cursor = 0;
    let output = "";
    const imageUrls = [];
    let match;
    while ((match = imgPattern.exec(source))) {
      const tag = match[0];
      const src = getImageSourceFromTag(tag);
      output += source.slice(cursor, match.index);
      cursor = match.index + tag.length;
      if (!src) {
        output += tag;
        continue;
      }
      try {
        const uploaded = await uploadImage(src, csrf);
        imageUrls.push(uploaded);
        output += setHtmlAttribute(tag, "src", uploaded);
      } catch (error) {
        const message = error && error.message ? error.message : String(error);
        if (message.indexOf("不支持该图片格式") > -1 || message.indexOf("仅支持") > -1) {
          console.warn("Bilibili image skipped", src, message);
          continue;
        }
        throw error;
      }
    }
    return {
      content: output + source.slice(cursor),
      imageUrls
    };
  }

  return {
    async getMetaData() {
      const result = await fetchJson("https://api.bilibili.com/x/web-interface/nav?build=0&mobi_app=web");
      const user = result.data || {};
      if (!user.isLogin || !user.mid) {
        throw new Error("Bilibili 未登录或账号信息不可用");
      }
      return publicAccountMeta("bilibili", {
        uid: user.mid,
        title: user.uname || "Bilibili",
        avatar: user.face || "",
        displayName: "Bilibili",
        home: "https://member.bilibili.com/platform/upload/text",
        icon: "https://www.bilibili.com/favicon.ico"
      });
    },
    async addPost() {
      return { status: "success", post_id: "" };
    },
    async editPost(postId, post) {
      const cookie = await getCookie({ url: "https://www.bilibili.com", name: "bili_jct" });
      const csrf = cookie && cookie.value;
      if (!csrf) {
        throw new Error("Bilibili csrf cookie 不存在，请确认已登录");
      }
      const rewriteResult = await rewriteImagesForBilibili(post.post_content || "", csrf);
      const coverUrl = post.post_thumbnail || post.thumb || "";
      const coverImageUrl = coverUrl ? await uploadImage(coverUrl, csrf) : "";
      const words = textFromHtml(rewriteResult.content || "").replace(/\s+/g, "").length;
      const result = await fetchJson(
        "https://api.bilibili.com/x/article/creative/draft/addupdate",
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
          body: formBody({
            tid: 4,
            title: post.post_title || "",
            save: 0,
            pgc_id: 0,
            content: rewriteResult.content,
            banner_url: coverImageUrl,
            summary: String(post.desc || textFromHtml(rewriteResult.content || "")).slice(0, 120),
            words,
            category: 4,
            list_id: 0,
            reprint: 0,
            tags: "",
            image_urls: coverImageUrl,
            origin_image_urls: coverImageUrl,
            dynamic_intro: "",
            media_id: 0,
            spoiler: 0,
            original: 0,
            csrf
          })
        }
      );
      const id = result.data && (result.data.aid || result.data.id);
      if (!id) {
        throw new Error(result.message || "Bilibili 草稿保存失败");
      }
      return {
        status: "success",
        post_id: id,
        draftLink: `https://member.bilibili.com/platform/upload/text/edit?aid=${id}`
      };
    }
  };
}

function createToutiaoDriver() {
  const editorUrl = "https://mp.toutiao.com/profile_v4/graphic/publish";
  const legacyEditorUrl = "https://mp.toutiao.com/profile_v3/graphic/publish";
  const imageCache = new Map();

  function pickArticleId(payload) {
    const preferredKeys = ["pgc_id", "article_id", "group_id", "item_id", "id"];
    const candidates = [];

    function visit(value) {
      if (!value || typeof value !== "object") {
        return;
      }
      for (const key of preferredKeys) {
        const candidate = value[key];
        if (candidate !== undefined && candidate !== null) {
          candidates.push(String(candidate));
        }
      }
      Object.keys(value).forEach((key) => {
        const child = value[key];
        if (child && typeof child === "object") {
          visit(child);
        }
      });
    }

    visit(payload);
    return candidates.find((candidate) => /^\d{15,}$/.test(candidate)) || "";
  }

  function getToutiaoImageSourceFromTag(tag) {
    return (
      getHtmlAttribute(tag, "data-src") ||
      getHtmlAttribute(tag, "data-original") ||
      getHtmlAttribute(tag, "data-actualsrc") ||
      getHtmlAttribute(tag, "src")
    );
  }

  function normalizeImageUrl(url) {
    if (!url) {
      return "";
    }
    return url.indexOf("//") === 0 ? `https:${url}` : url;
  }

  function getImageExtensionFromUrl(url, mimeType = "") {
    const mimeMatch = String(mimeType || "").match(/image\/([a-z0-9.+-]+)/i);
    if (mimeMatch) {
      return mimeMatch[1].replace("jpeg", "jpg").replace("x-png", "png");
    }
    const cleanUrl = String(url || "").split(/[?#]/)[0];
    const match = cleanUrl.match(/\.([a-z0-9]+)$/i);
    return match ? match[1].toLowerCase().replace("jpeg", "jpg") : "jpg";
  }

  function normalizeToutiaoUploadImage(raw) {
    const image =
      raw && raw.images && raw.images[0]
        ? raw.images[0]
        : raw && raw.data
          ? raw.data
          : raw || {};
    const webUri =
      image.origin_web_uri ||
      image.web_uri ||
      image.uri ||
      image.original ||
      image.object_key ||
      image.id ||
      "";
    const url = image.url || image.display_url || image.download_url || raw.url || "";
    if (!url || !webUri) {
      return null;
    }
    return {
      id: image.id || webUri,
      url,
      uri: webUri,
      origin_uri: webUri,
      origin_web_uri: webUri,
      ic_uri: image.ic_uri || "",
      thumb_width: image.width || image.thumb_width || 0,
      thumb_height: image.height || image.thumb_height || 0
    };
  }

  async function uploadRemoteImageByCatch(src) {
    const result = await fetchJson("https://mp.toutiao.com/tools/catch_picture/", {
      method: "POST",
      timeout: 30000,
      headers: {
        accept: "*/*",
        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
      },
      body: formBody({
        upfile: src,
        version: 2
      })
    });
    const image = result && result.images && result.images[0] ? result.images[0] : null;
    if (!image) {
      throw new Error("头条号远程抓图失败");
    }
    return normalizeToutiaoUploadImage({ images: [image] });
  }

  async function uploadRemoteImageByBlob(src) {
    const blob = await fetchBlob(src, {
      timeout: 30000,
      headers: {
        referer: "",
        referrer: ""
      }
    });
    const ext = getImageExtensionFromUrl(src, blob.type);
    const file = new File([blob], `image.${ext}`, { type: blob.type || `image/${ext}` });
    const form = new FormData();
    form.append("upfile", file);
    const result = await fetchJson(
      "https://mp.toutiao.com/mp/agw/article_material/photo/upload_picture?type=ueditor&pgc_watermark=1&action=uploadimage&encode=utf-8",
      {
        method: "POST",
        timeout: 30000,
        body: form
      }
    );
    const uploadState = String(result.state || result.message || result.msg || "").toLowerCase();
    const uploaded = normalizeToutiaoUploadImage(
      result.data
        ? {
            data: {
              ...result.data,
              origin_web_uri: result.data.original,
              width: result.data.width,
              height: result.data.height
            }
          }
        : result
    );
    if (!/success|ok|成功/.test(uploadState) || !uploaded) {
      throw new Error(
        `头条号图片上传失败：${result.message || result.msg || result.state || "未返回图片信息"}`
      );
    }
    return uploaded;
  }

  async function uploadToutiaoImage(src) {
    const normalized = normalizeImageUrl(src);
    if (!normalized) {
      return null;
    }
    if (imageCache.has(normalized)) {
      return imageCache.get(normalized);
    }
    let image;
    const errors = [];
    try {
      image = await uploadRemoteImageByCatch(normalized);
    } catch (error) {
      errors.push(error && error.message ? error.message : String(error));
      try {
        image = await uploadRemoteImageByBlob(normalized);
      } catch (uploadError) {
        errors.push(uploadError && uploadError.message ? uploadError.message : String(uploadError));
      }
    }
    if (!image || !image.url || !image.uri) {
      throw new Error(`头条号图片上传失败：${normalized}；${errors.filter(Boolean).join("；")}`);
    }
    imageCache.set(normalized, image);
    return image;
  }

  async function uploadToutiaoCoverImage(src) {
    const normalized = normalizeImageUrl(src);
    if (!normalized) {
      return null;
    }
    const errors = [];
    try {
      const image = await uploadRemoteImageByBlob(normalized);
      if (image && image.url && image.uri) {
        imageCache.set(normalized, image);
        return image;
      }
    } catch (error) {
      errors.push(error && error.message ? error.message : String(error));
    }
    try {
      const image = await uploadRemoteImageByCatch(normalized);
      if (image && image.url && image.uri) {
        imageCache.set(normalized, image);
        return image;
      }
    } catch (error) {
      errors.push(error && error.message ? error.message : String(error));
    }
    throw new Error(`头条号封面上传失败：${normalized}；${errors.filter(Boolean).join("；")}`);
  }

  function toToutiaoCover(image, index = 0) {
    if (!image || !image.uri || !image.url) {
      return null;
    }
    return {
      id: index,
      url: image.url,
      uri: image.uri,
      origin_uri: image.origin_uri || image.origin_web_uri || image.uri,
      ic_uri: image.ic_uri || "",
      thumb_width: image.thumb_width || image.width || 0,
      thumb_height: image.thumb_height || image.height || 0
    };
  }

  function stripUnsupportedToutiaoHtml(html) {
    return String(html || "")
      .replace(/<iframe\b[\s\S]*?<\/iframe>/gi, "")
      .replace(/<qqmusic\b[\s\S]*?<\/qqmusic>/gi, "")
      .replace(/<script\b[\s\S]*?<\/script>/gi, "")
      .replace(/<style\b[\s\S]*?<\/style>/gi, "");
  }

  function stripToutiaoImages(html) {
    return String(html || "").replace(/<img\b[^>]*>/gi, "");
  }

  async function prepareToutiaoContent(html) {
    let content = stripUnsupportedToutiaoHtml(html);
    const coverCandidates = [];
    const imageTags = content.match(/<img\b[^>]*>/gi) || [];
    for (const tag of imageTags) {
      const source = normalizeImageUrl(getToutiaoImageSourceFromTag(tag));
      if (!source || /\.svg(?:[?#].*)?$/i.test(source)) {
        content = content.replace(tag, "");
        continue;
      }
      const uploaded = await uploadToutiaoImage(source);
      if (!uploaded) {
        continue;
      }
      coverCandidates.push(uploaded);
      let nextTag = setHtmlAttribute(tag, "src", uploaded.url);
      nextTag = setHtmlAttribute(nextTag, "data-src", uploaded.url);
      nextTag = setHtmlAttribute(nextTag, "web_uri", uploaded.uri);
      nextTag = setHtmlAttribute(nextTag, "origin_web_uri", uploaded.origin_uri || uploaded.uri);
      nextTag = setHtmlAttribute(nextTag, "image_type", "1");
      if (uploaded.thumb_width) {
        nextTag = setHtmlAttribute(nextTag, "img_width", uploaded.thumb_width);
      }
      if (uploaded.thumb_height) {
        nextTag = setHtmlAttribute(nextTag, "img_height", uploaded.thumb_height);
      }
      content = content.replace(tag, nextTag);
    }
    return {
      content,
      coverCandidates
    };
  }

  async function saveToutiaoDraftByApi(post) {
    const prepared = await prepareToutiaoContent((post && (post.post_content || post.content)) || "");
    const title = (post && post.post_title) || "";
    if (!prepared.content.trim()) {
      throw new Error("头条号草稿内容为空，已停止同步");
    }

    const coverSource = normalizeImageUrl((post && (post.post_thumbnail || post.thumb)) || "");
    let coverImage = null;
    if (coverSource && !/\.svg(?:[?#].*)?$/i.test(coverSource)) {
      coverImage = await uploadToutiaoCoverImage(coverSource);
    }
    if (!coverImage && prepared.coverCandidates.length) {
      coverImage = prepared.coverCandidates[0];
    }
    const covers = coverImage ? [toToutiaoCover(coverImage, 0)].filter(Boolean) : [];

    const body = {
      title,
      article_ad_type: 2,
      article_type: 0,
      from_diagnosis: 0,
      origin_debut_check_pgc_normal: 0,
      tree_plan_article: 0,
      save: 0,
      pgc_id: 0,
      content: prepared.content,
      pgc_feed_covers: JSON.stringify(covers),
      cover_type: covers.length ? 1 : 0,
      article_cover_type: covers.length ? 1 : 0
    };
    let result;
    try {
      await fetchText(legacyEditorUrl, { timeout: 30000 });
      result = await fetchJson("https://mp.toutiao.com/mp/agw/article/publish?source=mp&type=article", {
        method: "POST",
        timeout: 30000,
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
        },
        body: formBody(body)
      });
    } catch (error) {
      result = await saveToutiaoDraftInPageContext(body);
    }
    let id = pickArticleId(result);
    if (!isToutiaoSaveSuccess(result, id)) {
      const pageResult = await saveToutiaoDraftInPageContext(body).catch((error) => ({
        error: error && error.message ? error.message : String(error)
      }));
      const pageId = pickArticleId(pageResult);
      if (isToutiaoSaveSuccess(pageResult, pageId)) {
        result = pageResult;
        id = pageId;
      } else {
        throw new Error(describeToutiaoSaveFailure(result, pageResult, body));
      }
    }
    const data = result && result.data;
    if (!data || !id) {
      throw new Error(describeToutiaoSaveFailure(result, null, body));
    }
    return {
      id,
      href: `${legacyEditorUrl}?pgc_id=${encodeURIComponent(id)}`,
      message: covers.length ? "头条号 API 草稿已保存，封面已同步" : "头条号 API 草稿已保存"
    };
  }

  function isToutiaoSaveSuccess(result, id) {
    if (!result || !result.data || !id) {
      return false;
    }
    const code = result.code != null ? Number(result.code) : null;
    const errNo = result.err_no != null ? Number(result.err_no) : null;
    return (code == null || code === 0) && (errNo == null || errNo === 0);
  }

  function describeToutiaoSaveFailure(result, pageResult, body) {
    const message =
      (result && (result.message || result.msg || result.error)) ||
      (pageResult && (pageResult.message || pageResult.msg || pageResult.error)) ||
      "保存失败";
    const details = [];
    if (result) {
      details.push(`service worker 返回：${JSON.stringify(result).slice(0, 500)}`);
    }
    if (pageResult) {
      details.push(`页面上下文返回：${JSON.stringify(pageResult).slice(0, 500)}`);
    }
    if (body) {
      details.push(
        `提交摘要：${JSON.stringify({
          titleLength: String(body.title || "").length,
          contentLength: String(body.content || "").length,
          coverCount: parseStoredJson(body.pgc_feed_covers, []).length
        })}`
      );
    }
    return details.length ? `${message}；${details.join("；")}` : message;
  }

  async function saveToutiaoDraftInPageContext(body) {
    const tab = await createTab({
      url: legacyEditorUrl,
      active: false
    });
    try {
      await waitForTabComplete(tab.id, 30000, "头条号编辑器页面");
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        world: "MAIN",
        args: [body],
        func: async (payload) => {
          const params = new URLSearchParams();
          Object.entries(payload || {}).forEach(([key, value]) => {
            params.append(key, value == null ? "" : String(value));
          });
          const response = await fetch("/mp/agw/article/publish?source=mp&type=article", {
            method: "POST",
            credentials: "include",
            headers: {
              "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
            },
            body: params.toString()
          });
          const text = await response.text();
          let json = null;
          try {
            json = JSON.parse(text);
          } catch (error) {
            json = null;
          }
          if (!response.ok) {
            return {
              error: `${response.status}: ${text.slice(0, 300)}`
            };
          }
          return json || { error: `non-JSON: ${text.slice(0, 300)}` };
        }
      });
      return results && results[0] ? results[0].result : null;
    } finally {
      await removeTab(tab.id).catch(() => false);
    }
  }

  async function pasteArticleToToutiaoEditor(post) {
    const html = stripUnsupportedToutiaoHtml((post && (post.post_content || post.content)) || "");
    const title = (post && post.post_title) || "";
    if (!html.trim()) {
      throw new Error("头条号草稿内容为空，已停止同步");
    }
    const tab = await createTab({
      url: editorUrl,
      active: false
    });
    try {
      await waitForTabComplete(tab.id, 30000, "头条号编辑器页面");
      let results;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
          results = await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            world: "MAIN",
            args: [title, html, textFromHtml(html)],
            func: async (articleTitle, articleHtml, articleText) => {
          function sleepInPage(ms) {
            return new Promise((resolve) => setTimeout(resolve, ms));
          }

          function getDraftIdFromLocation() {
            const params = new URLSearchParams(location.search || "");
            return params.get("pgc_id") || params.get("article_id") || params.get("item_id") || "";
          }

          function getContinueDraftUrl() {
            return `${location.origin}/profile_v4/graphic/publish?article_sync_continue=1&article_sync_title=${encodeURIComponent(
              articleTitle || ""
            )}`;
          }

          function normalizeText(value) {
            return String(value || "").replace(/\s+/g, "");
          }

          function hasBlockedImages() {
            return /https?:\/\/(?:mmbiz\.qpic\.cn|mmbiz\.qlogo\.cn|mmbizurl\.cn)\//i.test(
              document.body ? document.body.innerHTML || "" : ""
            );
          }

          function setNativeValue(node, value) {
            const prototype = Object.getPrototypeOf(node);
            const descriptor =
              Object.getOwnPropertyDescriptor(prototype, "value") ||
              Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value") ||
              Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value");
            if (descriptor && descriptor.set) {
              descriptor.set.call(node, value);
            } else {
              node.value = value;
            }
            node.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: value }));
            node.dispatchEvent(new Event("change", { bubbles: true }));
          }

          function findTitleTarget() {
            const selectors = [
              "textarea[placeholder*='标题']",
              "input[placeholder*='标题']",
              ".article-title textarea",
              ".title textarea",
              ".title-input",
              "[contenteditable='true'][data-placeholder*='标题']",
              "[contenteditable='true'][placeholder*='标题']"
            ];
            for (const selector of selectors) {
              const node = document.querySelector(selector);
              if (node) {
                return node;
              }
            }
            return null;
          }

          function fillTitle() {
            const node = findTitleTarget();
            if (!node || !articleTitle) {
              return false;
            }
            if ("value" in node) {
              setNativeValue(node, articleTitle);
            } else {
              node.focus();
              node.textContent = articleTitle;
              node.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: articleTitle }));
              node.dispatchEvent(new Event("change", { bubbles: true }));
            }
            return true;
          }

          function visibleArea(node) {
            const rect = node.getBoundingClientRect ? node.getBoundingClientRect() : { width: 0, height: 0 };
            return Math.max(0, rect.width) * Math.max(0, rect.height);
          }

          function findNodeByText(pattern) {
            const walker = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_TEXT);
            let current;
            while ((current = walker.nextNode())) {
              if (pattern.test(String(current.nodeValue || ""))) {
                return current.parentElement;
              }
            }
            return null;
          }

          function findEditableAncestor(node) {
            let current = node;
            while (current && current !== document.body) {
              if (
                current.isContentEditable ||
                current.tagName === "TEXTAREA" ||
                current.getAttribute("contenteditable") === "true"
              ) {
                return current;
              }
              current = current.parentElement;
            }
            return null;
          }

          function findEditorNearPlaceholder() {
            const placeholder = findNodeByText(/请输入正文|正文/);
            if (!placeholder) {
              return null;
            }
            const direct = findEditableAncestor(placeholder);
            if (direct) {
              return direct;
            }
            let current = placeholder;
            for (let depth = 0; current && current !== document.body && depth < 8; depth += 1) {
              const editable = current.querySelector(
                "[contenteditable='true'],textarea,.ProseMirror,.public-DraftEditor-content,.ql-editor"
              );
              if (editable && visibleArea(editable) > 0) {
                return editable;
              }
              current = current.parentElement;
            }
            return null;
          }

          function findPasteTarget() {
            const placeholderTarget = findEditorNearPlaceholder();
            if (placeholderTarget) {
              return placeholderTarget;
            }
            return null;
          }

          function clearEditor(target) {
            if (!target) {
              return;
            }
            if ("value" in target) {
              setNativeValue(target, "");
              return;
            }
            target.focus();
            document.execCommand("selectAll", false, null);
            document.execCommand("delete", false, null);
            target.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "deleteContent" }));
          }

          function dispatchArticlePaste(target) {
            const dataTransfer = new DataTransfer();
            dataTransfer.setData("text/html", articleHtml || "");
            dataTransfer.setData("text/plain", articleText || "");
            try {
              target.scrollIntoView({ block: "center", inline: "nearest" });
            } catch (error) {}
            target.focus();
            target.click && target.click();
            let event;
            try {
              event = new ClipboardEvent("paste", {
                bubbles: true,
                cancelable: true,
                clipboardData: dataTransfer
              });
              if (!event.clipboardData || !event.clipboardData.getData("text/html")) {
                throw new Error("ClipboardEvent html unavailable");
              }
            } catch (error) {
              event = new Event("paste", { bubbles: true, cancelable: true });
              Object.defineProperty(event, "clipboardData", { value: dataTransfer });
            }
            target.dispatchEvent(event);
          }

          function insertArticleFallback(target) {
            if (!target) {
              return false;
            }
            target.focus();
            if ("value" in target) {
              setNativeValue(target, articleText || "");
              return true;
            }
            const htmlInserted = document.execCommand("insertHTML", false, articleHtml || "");
            if (htmlInserted) {
              target.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertFromPaste" }));
              target.dispatchEvent(new Event("change", { bubbles: true }));
              return true;
            }
            const textInserted = document.execCommand("insertText", false, articleText || "");
            if (textInserted) {
              target.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
              target.dispatchEvent(new Event("change", { bubbles: true }));
              return true;
            }
            return false;
          }

          function editorTextLength() {
            return collectEditorText().trim().length;
          }

          function collectEditorText() {
            const titleText = normalizeText(articleTitle);
            const values = [];
            const target = findPasteTarget();
            if (target) {
              values.push(target.innerText || target.textContent || target.value || "");
            }
            Array.from(document.querySelectorAll("[contenteditable='true'],textarea,.ProseMirror,.public-DraftEditor-content,.ql-editor"))
              .forEach((node) => {
                const placeholder = String(
                  node.getAttribute("placeholder") ||
                    node.getAttribute("data-placeholder") ||
                    node.getAttribute("aria-label") ||
                    ""
                );
                const value = String(node.innerText || node.textContent || node.value || "");
                if (!/标题/.test(placeholder) && normalizeText(value) !== titleText) {
                  values.push(value);
                }
              });
            return values
              .filter((value) => String(value || "").trim())
              .sort((left, right) => String(right).trim().length - String(left).trim().length)[0] || "";
          }

          function describeNode(node) {
            if (!node) {
              return null;
            }
            const rect = node.getBoundingClientRect ? node.getBoundingClientRect() : {};
            return {
              tag: node.tagName || "",
              className: String(node.className || "").slice(0, 160),
              id: node.id || "",
              placeholder:
                node.getAttribute("placeholder") ||
                node.getAttribute("data-placeholder") ||
                node.getAttribute("aria-label") ||
                "",
              contenteditable: node.getAttribute("contenteditable") || "",
              text: String(node.innerText || node.textContent || node.value || "").trim().slice(0, 80),
              area: Math.round(Math.max(0, rect.width || 0) * Math.max(0, rect.height || 0))
            };
          }

          function collectEditorDiagnostics(target) {
            const nodes = Array.from(
              document.querySelectorAll("[contenteditable='true'],textarea,.ProseMirror,.public-DraftEditor-content,.ql-editor")
            )
              .map(describeNode)
              .filter(Boolean)
              .sort((left, right) => right.area - left.area)
              .slice(0, 8);
            const active = describeNode(document.activeElement);
            return {
              href: location.href,
              target: describeNode(target),
              active,
              nodes,
              bodyText: String(document.body && document.body.innerText || "").trim().slice(0, 300)
            };
          }

          function findSaveButton() {
            const nodes = Array.from(document.querySelectorAll("button,a,.byte-btn,.semi-button,.publish-btn"));
            return nodes.find((node) => {
              const text = String(node.innerText || node.textContent || "").replace(/\s+/g, "");
              const disabled =
                node.disabled ||
                node.getAttribute("aria-disabled") === "true" ||
                /\bdisabled\b/i.test(node.className || "");
              return !disabled && /保存|草稿|存草稿/.test(text) && !/发布/.test(text);
            });
          }

          const startedAt = Date.now();
          let target = null;
          while (Date.now() - startedAt < 30000) {
            fillTitle();
            target = findPasteTarget();
            if (target) {
              break;
            }
            await sleepInPage(500);
          }
          if (!target) {
            return {
              ok: false,
              error: `头条号正文编辑器未定位到，已停止保存：${JSON.stringify(collectEditorDiagnostics(null))}`
            };
          }
          fillTitle();
          clearEditor(target);
          await sleepInPage(300);
          dispatchArticlePaste(target);

          const minLength = Math.min(80, String(articleText || "").trim().length || 1);
          await sleepInPage(1200);
          if (editorTextLength() < minLength) {
            insertArticleFallback(target);
          }
          let bestText = "";
          let stableCount = 0;
          let stableText = "";
          while (Date.now() - startedAt < 70000) {
            fillTitle();
            const text = collectEditorText();
            if (text.trim().length > bestText.trim().length) {
              bestText = text;
            }
            if (text && text === stableText) {
              stableCount += 1;
            } else {
              stableText = text;
              stableCount = 0;
            }
            if (text.trim().length >= minLength && stableCount >= 2) {
              break;
            }
            await sleepInPage(700);
          }
          if (bestText.trim().length < minLength) {
            return {
              ok: false,
              error: `头条号正文未成功粘贴，已停止保存：${JSON.stringify(collectEditorDiagnostics(target))}`
            };
          }

          const button = findSaveButton();
          if (button) {
            button.click();
            await sleepInPage(2500);
          }
          const saveStartedAt = Date.now();
          while (Date.now() - saveStartedAt < 20000) {
            const id = getDraftIdFromLocation();
            if (id || editorTextLength() >= minLength) {
              return {
                ok: true,
                id,
                href: getContinueDraftUrl(),
                message: button ? "头条号页面态粘贴已保存" : "头条号页面态粘贴已完成，等待平台自动保存"
              };
            }
            await sleepInPage(800);
          }
          return {
            ok: editorTextLength() >= minLength,
            id: getDraftIdFromLocation(),
            href: getContinueDraftUrl(),
            message: "头条号页面态粘贴已完成，请在头条号草稿箱确认",
            error: "头条号正文未成功粘贴，已停止保存"
          };
            }
          });
          break;
        } catch (error) {
          const message = error && error.message ? error.message : String(error);
          const canRetry =
            /Frame with ID 0 was removed|The frame was removed|Cannot access contents of url/i.test(message);
          if (!canRetry || attempt === 2) {
            throw error;
          }
          await sleep(1000);
          await waitForTabComplete(tab.id, 30000, "头条号编辑器页面").catch(() => {});
        }
      }
      const result = results && results[0] && results[0].result;
      if (!result || !result.ok) {
        throw new Error((result && result.error) || "头条号页面态粘贴失败");
      }
      await removeTab(tab.id).catch(() => false);
      return result;
    } catch (error) {
      await removeTab(tab.id).catch(() => false);
      throw error;
    }
  }

  return {
    async getMetaData() {
      const result = await fetchJson("https://mp.toutiao.com/mp/agw/media/get_media_info");
      const user = result.data && result.data.user;
      if (!user || !user.id) {
        throw new Error("头条号未登录或账号信息不可用");
      }
      return publicAccountMeta("toutiao", {
        uid: user.id,
        title: user.screen_name || "头条号",
        avatar: user.https_avatar_url || user.avatar_url || "",
        displayName: "头条号",
        home: editorUrl,
        icon: chrome.runtime.getURL("images/toutiao.svg")
      });
    },
    async addPost() {
      return { status: "success", post_id: "" };
    },
    async editPost(postId, post) {
      let pasteResult;
      try {
        pasteResult = await saveToutiaoDraftByApi(post);
      } catch (error) {
        const apiMessage = error && error.message ? error.message : String(error);
        try {
          pasteResult = await pasteArticleToToutiaoEditor(post);
        } catch (pasteError) {
          const pasteMessage = pasteError && pasteError.message ? pasteError.message : String(pasteError);
          throw new Error(`头条号 API 保存失败：${apiMessage}；页面回退也失败：${pasteMessage}`);
        }
        pasteResult.message = `${pasteResult.message || "头条号页面态粘贴已保存"}；封面 API 路径未完成：${apiMessage}`;
      }
      return {
        status: "success",
        post_id: pasteResult.id || postId || "",
        draftLink: pasteResult.href || editorUrl,
        msg: pasteResult.message || "草稿已保存"
      };
    }
  };
}

function createWeiboDriver() {
  async function getMeta() {
    const html = await fetchText("https://card.weibo.com/article/v3/editor");
    const uid = getJsValue(html, "uid") || getJsValue(html, "$CONFIG.uid");
    const title = getJsValue(html, "nick") || getJsValue(html, "nick_name") || "微博";
    if (!uid) {
      throw new Error("微博未登录或账号信息不可用");
    }
    return {
      uid,
      title,
      avatar: getJsValue(html, "avatar_large") || "",
      displayName: "微博",
      home: "https://card.weibo.com/article/v3/editor",
      icon: "https://weibo.com/favicon.ico"
    };
  }

  function buildSaveBody(id, post) {
    return formBody({
      id,
      title: post.post_title || "",
      subtitle: "",
      type: "",
      status: "0",
      publish_at: "",
      error_msg: "",
      error_code: "0",
      collection: "[]",
      free_content: "",
      content: post.post_content || "",
      cover: "",
      summary: "",
      writer: "",
      extra: "null",
      is_word: "0",
      article_recommend: "[]",
      follow_to_read: "1",
      isreward: "1",
      pay_setting: "{\"ispay\":0,\"isvclub\":0}",
      source: "0",
      action: "1",
      content_type: "0",
      save: "1"
    });
  }

  return {
    async getMetaData() {
      return publicAccountMeta("weibo", await getMeta());
    },
    async addPost(post) {
      const meta = await getMeta();
      const result = await fetchJson(
        `https://card.weibo.com/article/v3/aj/editor/draft/create?uid=${encodeURIComponent(meta.uid)}`,
        { method: "POST" }
      );
      const id = result.data && (result.data.id || result.data);
      if (result.code !== "100000" && !id) {
        throw new Error(result.msg || "微博草稿创建失败");
      }
      return { status: "success", post_id: id };
    },
    async editPost(postId, post) {
      const meta = await getMeta();
      const id = postId || (await this.addPost(post)).post_id;
      const result = await fetchJson(
        `https://card.weibo.com/article/v3/aj/editor/draft/save?uid=${encodeURIComponent(
          meta.uid
        )}&id=${encodeURIComponent(id)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
          body: buildSaveBody(id, post)
        }
      );
      if (result.code !== "100000" && result.code !== 100000) {
        throw new Error(result.msg || "微博草稿保存失败");
      }
      return {
        status: "success",
        post_id: id,
        draftLink: `https://card.weibo.com/article/v3/editor#/draft/${id}`
      };
    }
  };
}

function createWeixinDriver() {
  async function getMeta() {
    const html = await fetchText(`https://mp.weixin.qq.com/?_sync_probe=${Date.now()}`, {
      timeout: 15000
    });
    const tokenMatch =
      html.match(/token=(\d+)/) ||
      html.match(/["']token["']\s*:\s*["']?(\d+)["']?/) ||
      html.match(/data-token=["'](\d+)["']/);
    const thumbMatch = html.match(/weui-desktop-account__thumb[^>]+src=["']([^"']+)["']/i);
    const uid =
      getJsValue(html, "user_name") ||
      getJsValue(html, "username") ||
      getJsValue(html, "fakeid");
    const title =
      getJsValue(html, "nick_name") ||
      getJsValue(html, "nickname") ||
      getHtmlMeta(html, "og:title") ||
      "微信公众号";
    const ticket = getJsValue(html, "ticket");
    const time = getJsScalarValue(html, "time");
    if (!tokenMatch || !uid) {
      throw new Error("微信公众号未登录或账号信息不可用");
    }
    return {
      uid,
      token: tokenMatch[1],
      ticket,
      time,
      title,
      avatar: thumbMatch ? thumbMatch[1] : "",
      displayName: "微信公众号",
      home: "https://mp.weixin.qq.com/",
      icon: "https://res.wx.qq.com/a/wx_fed/assets/res/NTI4MWU5.ico"
    };
  }

  function getImageName(url, type) {
    const extFromType = String(type || "").split("/")[1] || "jpg";
    try {
      const path = new URL(url).pathname;
      const name = path.split("/").filter(Boolean).pop();
      if (name && /\.[a-z0-9]{2,5}$/i.test(name)) {
        return name;
      }
    } catch (error) {
      // Use content type fallback below.
    }
    return `${Date.now()}.${extFromType.replace("jpeg", "jpg")}`;
  }

  async function uploadCoverImage(url, meta) {
    if (!url) {
      throw new Error("未识别到文章封面图");
    }
    if (!meta.ticket || !meta.time) {
      throw new Error("微信公众号封面上传参数缺失，请重新登录公众号后台后再试");
    }
    const blob = await fetchBlob(url, {
      headers: {
        Referer: new URL(url).origin + "/"
      },
      timeout: 20000
    });
    const form = new FormData();
    const now = Date.now();
    const name = getImageName(url, blob.type);
    form.append("type", blob.type || "image/jpeg");
    form.append("id", String(now));
    form.append("name", name);
    form.append("lastModifiedDate", new Date().toString());
    form.append("size", String(blob.size));
    form.append("file", blob, name);
    const result = await fetchJson(
      `https://mp.weixin.qq.com/cgi-bin/filetransfer?action=upload_material&f=json&scene=8&writetype=doublewrite&groupid=1&ticket_id=${encodeURIComponent(
        meta.uid
      )}&ticket=${encodeURIComponent(meta.ticket)}&svr_time=${encodeURIComponent(
        meta.time
      )}&token=${encodeURIComponent(meta.token)}&lang=zh_CN&seq=${now}&t=${Math.random()}`,
      {
        method: "POST",
        body: form,
        timeout: 30000
      }
    );
    const ok = result.base_resp && result.base_resp.err_msg === "ok";
    if (!ok || !result.content || !result.cdn_url) {
      throw new Error(result.err_msg || (result.base_resp && result.base_resp.err_msg) || "微信公众号封面上传失败");
    }
    return {
      fileId: result.content,
      cdnUrl: result.cdn_url,
      cdn235Url: result.cdn_235_1_url || result.cdn_url,
      cdn11Url: result.cdn_1_1_url || result.cdn_url
    };
  }

  return {
    async getMetaData() {
      const meta = await getMeta();
      return publicAccountMeta("weixin", meta);
    },
    async addPost() {
      return { status: "success", post_id: "" };
    },
    async editPost(postId, post) {
      const meta = await getMeta();
      const coverUrl = post.post_thumbnail || post.thumb || "";
      const cover = await uploadCoverImage(coverUrl, meta);
      const digest = String(post.desc || textFromHtml(post.post_content || "")).slice(0, 120);
      const result = await fetchJson(
        `https://mp.weixin.qq.com/cgi-bin/operate_appmsg?t=ajax-response&sub=create&type=10&token=${encodeURIComponent(
          meta.token
        )}&lang=zh_CN`,
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
          body: formBody({
            token: meta.token,
            lang: "zh_CN",
            f: "json",
            ajax: "1",
            random: Math.random(),
            AppMsgId: "",
            count: 1,
            data_seq: 1,
            operate_from: "chrome_extension_mv3",
            isnew: 1,
            title0: post.post_title || "",
            digest0: digest,
            auto_gen_digest0: 0,
            content0: post.post_content || "",
            author0: "",
            fileid0: cover.fileId,
            sourceurl0: "",
            copyright_type0: 0,
            cdn_url0: cover.cdnUrl,
            cdn_235_1_url0: cover.cdn235Url,
            cdn_1_1_url0: cover.cdn11Url,
            cdn_url_back0: cover.cdnUrl,
            crop_list0: "",
            share_imageinfo0: JSON.stringify({ list: [] }),
            show_cover_pic0: 0,
            can_reward0: 0,
            reward_wording0: "",
            need_open_comment0: 0,
            only_fans_can_comment0: 0,
            fid0: "",
            appmsgid: "",
            itemidx: 1,
            preusername: meta.uid,
            save: 1
          })
        }
      );
      const id = result.appMsgId || result.appmsgid || (result.base_resp && result.base_resp.appmsgid);
      const ret = result.ret || (result.base_resp && result.base_resp.ret);
      if (!id && ret && ret !== 0) {
        throw new Error(result.err_msg || "微信公众号草稿保存失败");
      }
      return {
        status: "success",
        post_id: id || postId || "",
        draftLink: id
          ? `https://mp.weixin.qq.com/cgi-bin/appmsg?t=media/appmsg_edit&action=edit&type=10&appmsgid=${id}&token=${meta.token}&lang=zh_CN`
          : "https://mp.weixin.qq.com/"
      };
    }
  };
}

async function getPublicAccounts() {
  const types = ["weixin", "zhihu", "weibo", "toutiao", "bilibili", "csdn", "juejin"];
  const cacheData = await storageGet([STORAGE_KEYS.publicAccountsCache]);
  const cachedAccounts = parseStoredJson(cacheData[STORAGE_KEYS.publicAccountsCache], []);
  const cachedByType = new Map(
    cachedAccounts
      .filter((account) => account && account.type)
      .map((account) => [account.type, account])
  );
  const results = await Promise.all(
    types.map(async (type) => {
      const attempts = type === "weixin" ? 2 : 1;
      try {
        let lastError = null;
        for (let index = 0; index < attempts; index += 1) {
          try {
            const account = await getDriver({ type }).getMetaData();
            return {
              ...account,
              lastSeenAt: Date.now(),
              stale: false
            };
          } catch (error) {
            lastError = error;
            if (index + 1 < attempts) {
              await sleep(500);
            }
          }
        }
        throw lastError;
      } catch (error) {
        console.info(`${type} account unavailable`, error && error.message ? error.message : error);
        const cached = cachedByType.get(type);
        if (type === "weixin" && cached && Date.now() - (cached.lastSeenAt || 0) < 24 * 60 * 60 * 1000) {
          return {
            ...cached,
            stale: true,
            msg: "公众号账号信息来自最近一次成功识别"
          };
        }
        return null;
      }
    })
  );
  const accounts = results.filter(Boolean);
  const freshAccounts = accounts.filter((account) => !account.stale);
  if (freshAccounts.length) {
    const nextCache = Array.from(
      new Map(
        [...cachedAccounts, ...freshAccounts]
          .filter((account) => account && account.type)
          .map((account) => [account.type, account])
      ).values()
    );
    await storageSet({ [STORAGE_KEYS.publicAccountsCache]: nextCache });
  }
  return accounts;
}

async function parseWeixinArticle(msgId) {
  const driver = createWeixinDriver();
  const meta = await driver.getMetaData();
  if (!msgId) {
    throw new Error("缺少微信公众号 appmsgid");
  }
  const temp = await fetchJson(
    `https://mp.weixin.qq.com/cgi-bin/appmsg?action=get_temp_url&appmsgid=${encodeURIComponent(
      msgId
    )}&itemidx=1&token=${encodeURIComponent(meta.token)}&lang=zh_CN&f=json&ajax=1`
  );
  const url = temp.temp_url || temp.url || (temp.data && (temp.data.temp_url || temp.data.url));
  if (!url) {
    throw new Error(temp.err_msg || "无法获取微信公众号临时文章地址");
  }
  const html = await fetchText(url);
  const contentMatch =
    html.match(/<div[^>]+id=["']js_content["'][^>]*>([\s\S]*?)<script/i) ||
    html.match(/<div[^>]+id=["']js_content["'][^>]*>([\s\S]*?)<\/div>\s*<div/i);
  return {
    title: getHtmlMeta(html, "og:title") || getJsValue(html, "msg_title"),
    content: contentMatch ? contentMatch[1].trim() : "",
    thumb: getHtmlMeta(html, "og:image") || getJsValue(html, "msg_cdn_url"),
    desc: getHtmlMeta(html, "og:description") || getJsValue(html, "msg_desc"),
    nickname: getHtmlMeta(html, "og:article:author") || getJsValue(html, "nickname"),
    publish_time: getJsValue(html, "ct"),
    link: url
  };
}

function getDriver(account) {
  if (!account || !account.type) {
    throw new Error("missing account type");
  }
  if (account.type === "wordpress" || account.type === "typecho") {
    return createWordpressDriver(account);
  }
  if (account.type === "weixin") {
    return createWeixinDriver(account);
  }
  if (account.type === "zhihu") {
    return createZhihuDriver(account);
  }
  if (account.type === "weibo") {
    return createWeiboDriver(account);
  }
  if (account.type === "toutiao") {
    return createToutiaoDriver(account);
  }
  if (account.type === "bilibili") {
    return createBilibiliDriver(account);
  }
  if (account.type === "csdn") {
    return createCsdnDriver(account);
  }
  if (account.type === "juejin") {
    return createJuejinDriver(account);
  }
  throw new Error(`${account.type} driver is pending MV3 migration`);
}

function normalizePostForAccount(post, account) {
  const contentKey = `content_${account.type}`;
  return {
    ...post,
    post_title: post.post_title || post.title || "",
    post_thumbnail: post.post_thumbnail || post.thumb || "",
    post_author: account.params ? account.params.wpUser || "" : "",
    post_content: post[contentKey] || post.post_content || post.content || ""
  };
}

async function syncAccount(account, task) {
  const driver = getDriver(account);
  const post = normalizePostForAccount(task.post || {}, account);
  account.status = "uploading";
  account.msg = "正在创建草稿";
  await setTaskStatus(task.guid, { accounts: task.accounts });
  await notifyTask(task);

  const createResp = await driver.addPost(post);
  if (!createResp || createResp.status !== "success") {
    throw new Error("create post failed");
  }

  const postId = createResp.post_id || createResp.response;
  account.post_id = postId;
  account.msg = "正在更新草稿内容";
  await setTaskStatus(task.guid, { accounts: task.accounts });
  await notifyTask(task);

  const editResp = await driver.editPost(postId, post);
  account.editResp = editResp;
  account.status = "done";
  account.msg = editResp && editResp.msg ? editResp.msg : "同步完成";
  account.post_id = editResp.post_id || postId;
  return account;
}

async function processTask(taskGuid) {
  let task = await setTaskStatus(taskGuid, { status: "uploading", mv3Pending: false });
  if (!task) {
    return;
  }
  task.accounts = enrichAccounts(task.accounts || []);
  await notifyTask(task);

  for (const account of task.accounts) {
    try {
      await syncAccount(account, task);
    } catch (error) {
      account.status = "failed";
      account.msg = error && error.message ? error.message : String(error);
      account.error = account.msg;
      console.error("syncAccount failed", account.type, error);
    }
    task = await setTaskStatus(task.guid, { accounts: task.accounts });
    await notifyTask(task);
  }

  const hasFailed = task.accounts.some((account) => account.status === "failed");
  task = await setTaskStatus(task.guid, {
    status: hasFailed ? "failed" : "done",
    endTime: Date.now(),
    accounts: task.accounts
  });
  await notifyTask(task);

  if (chrome.notifications) {
    chrome.notifications.create(`sync_${task.status}_${task.guid}`, {
      type: "basic",
      iconUrl: "icon.png",
      title: task.status === "done" ? "同步完成" : "同步失败",
      message: task.status === "done" ? "文章已同步到支持的平台" : "部分平台同步失败，请查看任务状态"
    });
  }
}

async function createContextMenu() {
  await removeAllContextMenus();
  chrome.contextMenus.create({
    id: "wechat-sync-add-task",
    title: "同步当前文章",
    contexts: ["page", "selection", "link"]
  });
  await debugLog("右键菜单已创建", { id: "wechat-sync-add-task" });
}

function buildHeaderRules() {
  return HEADER_RULES.map((rule, index) => ({
    id: HEADER_RULE_START_ID + index,
    priority: 1,
    action: {
      type: "modifyHeaders",
      requestHeaders: [
        {
          header: "origin",
          operation: "set",
          value: rule.origin
        },
        {
          header: "referer",
          operation: "set",
          value: rule.referer
        }
      ]
    },
    condition: {
      urlFilter: rule.urlFilter,
      resourceTypes: ["xmlhttprequest"],
      // only requests initiated by this extension itself, never the user's ordinary browsing
      initiatorDomains: [chrome.runtime.id],
      ...(rule.excludedInitiatorDomains
        ? { excludedInitiatorDomains: rule.excludedInitiatorDomains }
        : {})
    }
  }));
}

async function ensureDeclarativeHeaderRules() {
  const ruleIds = HEADER_RULES.map((_, index) => HEADER_RULE_START_ID + index);
  await updateDynamicRules({
    removeRuleIds: ruleIds,
    addRules: buildHeaderRules()
  });
}

chrome.runtime.onInstalled.addListener(async () => {
  await storageSet({
    [STORAGE_KEYS.mv3State]: {
      installedAt: Date.now(),
      phase: "mv3-shell"
    }
  });
  await updateBadge(await getTasks());
  await ensureDeclarativeHeaderRules();
  await createContextMenu();
});

chrome.runtime.onStartup.addListener(async () => {
  await updateBadge(await getTasks());
  await ensureDeclarativeHeaderRules();
});

async function ensureContentScripts(tabId, url) {
  if (!chrome.scripting) {
    throw new Error("chrome.scripting permission is unavailable");
  }
  const isWeixin = /^https?:\/\/mp\.weixin\.qq\.com\//.test(url || "");
  const files = isWeixin
    ? ["libs/juqery.js", "libs/popper.min.js", "libs/bootstrap.min.js", "content.js"]
    : ["libs/juqery.js", "libs/Readability.js", "libs/reader.js", "page.js"];
  await chrome.scripting.executeScript({
    target: { tabId },
    files
  });
  await debugLog("已动态注入页面脚本", { tabId, files });
}

async function sendMessageWithDebug(tab, message, injectUrl) {
  try {
    const result = await chrome.tabs.sendMessage(tab.id, message);
    await debugLog("页面消息发送成功", { tabId: tab.id, message, result });
    return result;
  } catch (firstError) {
    await debugLog(
      "首次发送页面消息失败，尝试动态注入脚本",
      { tabId: tab.id, message, error: firstError && firstError.message },
      false
    );
    await ensureContentScripts(tab.id, injectUrl || tab.url || "");
    const result = await chrome.tabs.sendMessage(tab.id, message);
    await debugLog("动态注入后页面消息发送成功", { tabId: tab.id, message, result });
    return result;
  }
}

async function openSyncEntry(tab, source, pageUrl) {
  if (!tab || !tab.id) {
    await debugLog("没有可用标签页，打开设置页", { source }, true);
    await chrome.runtime.openOptionsPage();
    return;
  }
  const url = pageUrl || tab.url || "";
  await debugLog("触发同步入口", { source, tabId: tab.id, url });
  try {
    await sendMessageWithDebug(
      tab,
      {
        action: "openMv3SyncPanel",
        source,
        pageUrl: url
      },
      url
    );
  } catch (error) {
    await debugLog("普通网页文章抓取入口失败，打开设置页", { error: error && error.message }, true);
    await chrome.runtime.openOptionsPage();
  }
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (!tab || !tab.id || info.menuItemId !== "wechat-sync-add-task") {
    return;
  }
  openSyncEntry(tab, "contextMenus", info.pageUrl || tab.url);
});

chrome.action.onClicked.addListener(async (tab) => {
  await openSyncEntry(tab, "action", tab && tab.url);
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    if (!message || !message.action) {
      sendResponse({ error: "missing action" });
      return;
    }

    if (message.action === "openCurrentSyncPanel") {
      const tab = sender && sender.tab;
      if (!tab || !tab.id) {
        sendResponse({ result: false, error: "missing sender tab" });
        return;
      }
      await openSyncEntry(tab, message.source || "pageButton", message.pageUrl || (tab && tab.url));
      sendResponse({ result: true });
      return;
    }

    // the in-page sync panel has no other way to reach the add-account page for WordPress / Typecho
    if (message.action === "openAddAccountPage") {
      if (!sender || sender.id !== chrome.runtime.id) {
        sendResponse({ result: false, error: "unexpected sender" });
        return;
      }
      const tab = await chrome.tabs.create({
        url: chrome.runtime.getURL("index.html#/add-account")
      });
      await debugLog("已打开添加账号页", { tabId: tab && tab.id });
      sendResponse({ result: true });
      return;
    }

    if (message.action === "getAccount") {
      sendResponse(await getAccounts());
      return;
    }

    if (message.action === "getCachedAccount") {
      sendResponse(await getCachedAccounts());
      return;
    }

    if (message.action === "addTask") {
      const task = await addTask(message.task || {}, sender);
      sendResponse(task.guid);
      return;
    }

    if (message.action === "getTask") {
      const tasks = await getTasks();
      sendResponse({
        result: tasks.find((task) => task && task.guid === message.guid) || null
      });
      return;
    }

    if (message.action === "getCache") {
      const names = message.names || [message.name];
      const result = await storageGet(names);
      sendResponse({ result });
      return;
    }

    if (message.action === "getDebugLogs") {
      const data = await storageGet([STORAGE_KEYS.debugLogs]);
      sendResponse({ result: parseStoredJson(data[STORAGE_KEYS.debugLogs], []) });
      return;
    }

    if (message.action === "setCache") {
      await storageSet({ [message.name]: message.value });
      sendResponse({ result: true });
      return;
    }

    if (message.action === "setTaskStatus") {
      const task = await setTaskStatus(message.guid, message.patch || {});
      sendResponse({ result: task });
      return;
    }

    if (message.action === "validateAccount") {
      try {
        const driver = getDriver(message.account);
        const meta = await driver.getMetaData();
        sendResponse({ result: true, meta });
      } catch (error) {
        sendResponse({
          result: false,
          error: error && error.message ? error.message : String(error)
        });
      }
      return;
    }

    if (message.action === "refreshHeaderRules") {
      await ensureDeclarativeHeaderRules();
      sendResponse({ result: true, count: HEADER_RULES.length });
      return;
    }

    if (message.action === "parseArticle") {
      try {
        if (message.account && message.account.type === "weixin") {
          sendResponse({ article: await parseWeixinArticle(message.data && message.data.msgId) });
          return;
        }
        sendResponse({
          error: "parseArticle only supports weixin in the current MV3 migration",
          article: null
        });
      } catch (error) {
        sendResponse({
          error: error && error.message ? error.message : String(error),
          article: null
        });
      }
      return;
    }

    if (message.action === "callDriverMethod") {
      try {
        const driver = getDriver(message.data && message.data.account);
        const method = driver[message.methodName];
        if (typeof method !== "function") {
          sendResponse({ error: "method not exists", result: null });
          return;
        }
        const result = await method(message.data);
        sendResponse({ result });
      } catch (error) {
        sendResponse({
          error: error && error.message ? error.message : String(error),
          result: null
        });
      }
      return;
    }

    if (message.action === "updateDriver") {
      sendResponse({
        result: {
          status: 0,
          error: "Dynamic driver execution is disabled in the MV3 migration shell"
        }
      });
      return;
    }

    if (message.action === "sendEvent" || message.action === "startInspect") {
      sendResponse({ result: true });
      return;
    }

    sendResponse({ error: `unsupported action: ${message.action}` });
  })().catch((error) => {
    console.error("background-sw message error", error);
    sendResponse({ error: error && error.message ? error.message : String(error) });
  });

  return true;
});
