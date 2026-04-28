const WEREAD_DOMAIN = "weread.qq.com";
const STORAGE_KEY = "weread_obsidian_server_url";

function getAllCookies() {
  return new Promise((resolve, reject) => {
    chrome.cookies.getAll({ domain: WEREAD_DOMAIN }, (cookies) => {
      if (chrome.runtime.lastError) {
        reject(chrome.runtime.lastError);
      } else {
        resolve(cookies);
      }
    });
  });
}

function formatCookies(cookies) {
  return cookies.map((c) => c.name + "=" + c.value).join("; ");
}

function sendToObsidian(cookieStr) {
  chrome.storage.local.get(STORAGE_KEY, (result) => {
    const serverUrl = result[STORAGE_KEY];
    if (!serverUrl) return;
    fetch(serverUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: cookieStr,
    })
      .then((res) => res.text())
      .then((msg) => {
        if (msg === "ok") {
          chrome.notifications.create({
            type: "basic",
            iconUrl: "icon-128.png",
            title: "微信读书 Cookie 已发送",
            message: "Cookie 已自动发送到 Obsidian",
          });
        }
      })
      .catch(() => {});
  });
}

chrome.cookies.onChanged.addListener((changeInfo) => {
  if (!changeInfo.cookie.domain.includes(WEREAD_DOMAIN)) return;
  getAllCookies().then((cookies) => {
    if (cookies.length === 0) return;
    const cookieStr = formatCookies(cookies);
    if (cookieStr.includes("skey") || cookieStr.includes("wr_skey")) {
      sendToObsidian(cookieStr);
    }
  });
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "getCookies") {
    getAllCookies()
      .then((cookies) => {
        sendResponse({ success: true, cookies: formatCookies(cookies) });
      })
      .catch((err) => {
        sendResponse({ success: false, error: String(err) });
      });
    return true;
  }
  if (request.action === "setServerUrl") {
    chrome.storage.local.set({ [STORAGE_KEY]: request.url }, () => {
      sendResponse({ success: true });
    });
    return true;
  }
});
