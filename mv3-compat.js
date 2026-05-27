(function () {
  function readJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      console.warn("readJson failed", key, error);
      return fallback;
    }
  }

  function writeJson(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
    if (chrome && chrome.storage && chrome.storage.local) {
      var payload = {};
      payload[key] = value;
      chrome.storage.local.set(payload);
    }
  }

  function withIndex(items) {
    return items.map(function (item, index) {
      return Object.assign({ index: index }, item);
    });
  }

  var db = {
    getAccounts: function () {
      return withIndex(readJson("accounts", []));
    },
    addAccount: function (account) {
      var accounts = readJson("accounts", []);
      var exists = accounts.some(function (item) {
        return item.uid === account.uid;
      });
      if (!exists) {
        accounts.push({
          uid: account.uid,
          type: account.type,
          params: account.params,
          title: account.title
        });
        writeJson("accounts", accounts);
      }
      return !exists;
    },
    getTasks: function () {
      return withIndex(readJson("tasks", []));
    },
    getTask: function (index) {
      return db.getTasks()[index];
    }
  };

  function getDriver(account) {
    return {
      getMetaData: function () {
        return new Promise(function (resolve, reject) {
          chrome.runtime.sendMessage(
            {
              action: "validateAccount",
              account: account
            },
            function (response) {
              if (!response || response.error) {
                reject({
                  status: "error",
                  error: response && response.error ? response.error : "validate failed",
                  responseText: response && response.error ? response.error : "validate failed"
                });
                return;
              }
              resolve({
                response: [[response.meta || { blogName: account.params.wpUrl }]]
              });
            }
          );
        });
      }
    };
  }

  window.__mv3BackgroundCompat = {
    db: db,
    currentDriver: {
      getDriver: getDriver,
      getMeta: function () {
        return {
          version: "mv3",
          versionNumber: 3
        };
      }
    },
    getPublicAccounts: function () {
      return new Promise(function (resolve) {
        chrome.runtime.sendMessage({ action: "getAccount" }, function (accounts) {
          resolve(
            (accounts || []).filter(function (account) {
              return account.type !== "wordpress" && account.type !== "typecho";
            })
          );
        });
      });
    },
    loadDriver: function () {}
  };
})();
