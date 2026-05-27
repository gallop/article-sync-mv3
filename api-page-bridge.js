(function () {
  console.log("api ready");
  var api = {
    versionNumber: 1001,
    dev: false
  };
  var callbacks = {};
  var taskUpdateHandler = null;
  var inspectHandler = null;

  function call(message, callback) {
    message.eventID = Math.floor(Date.now() + 100 * Math.random());
    callbacks[message.eventID] = function (result, error) {
      callback && callback(result, error);
    };
    window.postMessage(JSON.stringify(message), "*");
  }

  api.getAccounts = function (callback) {
    call({ method: "getAccounts" }, callback);
  };

  api.addTask = function (task, onTaskUpdate, callback) {
    taskUpdateHandler = onTaskUpdate;
    call({ method: "addTask", task: task }, callback);
  };

  api.magicCall = function (data, callback) {
    call({ method: "magicCall", methodName: data.methodName, data: data }, callback);
  };

  api.updateDriver = function (data, callback) {
    call({ method: "updateDriver", data: data }, callback);
  };

  api.startInspect = function (handler, callback) {
    inspectHandler = handler;
    call({ method: "startInspect" }, callback);
  };

  api.uploadImage = function (data, callback) {
    call({ method: "magicCall", methodName: "uploadImage", data: data }, callback);
  };

  window.addEventListener("message", function (event) {
    try {
      var message = JSON.parse(event.data);
      if (message.method && message.method === "taskUpdate") {
        taskUpdateHandler && taskUpdateHandler(message.task);
        return;
      }
      if (message.method && message.method === "consoleLog") {
        inspectHandler && inspectHandler(message.args);
        return;
      }
      if (!message.callReturn) {
        return;
      }
      if (message.eventID && callbacks[message.eventID]) {
        callbacks[message.eventID](message.result, message.error);
        delete callbacks[message.eventID];
      }
    } catch (error) {}
  });

  window.$poster = api;
  window.$syncer = api;
})();
