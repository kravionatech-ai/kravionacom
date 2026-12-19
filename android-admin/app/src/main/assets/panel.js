// The message port is transferred by Android only to the top-level admin origin.
(() => {
  if (window.top !== window || location.origin !== "https://admin.kraviona.com") return;
  let port;
  function send(type, fields = {}) {
    if (port) port.postMessage(JSON.stringify({ type, ...fields }));
  }

  const get = async path => {
    const response = await fetch("https://api.kraviona.com/api/v1/" + path, {
      credentials: "include", cache: "no-store", redirect: "error"
    });
    if (!response.ok) throw new Error("Account unavailable");
    return (await response.json()).data;
  };

  // The panel handles login, token refresh and logout. Never forward credentials.
  let generation = 0;
  async function sync() {
    const id = ++generation;
    if (location.pathname.startsWith("/auth") || location.pathname === "/") return;
    try {
      const user = await get("me");
      if (id !== generation) return;
      send("account", { role: user.role, name: user.name });
      if (user.role === "super_admin") {
        const { summary } = await get("notifications/admin");
        if (id === generation) send("counts", {
          messages: summary.unreadMessages + summary.unreadEmails,
          leads: summary.newLeads, comments: summary.pendingComments
        });
      }
    } catch {
      // The web panel retries expired sessions. Try again when it has refreshed.
      if (id === generation) setTimeout(() => {
        if (id === generation && !document.hidden) sync();
      }, 15000);
    }
  }

  window.addEventListener("message", event => {
    if (event.data !== "kraviona-android" || !event.ports.length || port) return;
    port = event.ports[0];
    port.onmessage = event => {
      if (event.data === "sync") sync();
      if (event.data === "logout") {
        generation++;
        fetch("https://api.kraviona.com/api/v1/auth/logout", {
          method: "POST", credentials: "include", redirect: "error"
        }).catch(() => {}).finally(() => send("signedOut"));
      }
    };
    sync();
  });

  // Both CSV exporters click a detached link then immediately revoke its blob URL.
  const nativeClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (!port || !this.href.startsWith("blob:") || !this.download.endsWith(".csv")) {
      return nativeClick.call(this);
    }
    const name = this.download;
    fetch(this.href).then(response => response.blob()).then(blob => {
      if (blob.size > 4 * 1024 * 1024) throw new Error();
      const reader = new FileReader();
      reader.onload = () => send("csv", { name, data: reader.result.split(",")[1] });
      reader.onerror = () => send("exportError");
      reader.readAsDataURL(blob);
    }).catch(() => send("exportError"));
  };
  window.print = () => send("print");
  // Remember edits when Android navigation would replace the document.
  window.kravionaHasEdits = false;
  document.addEventListener("input", event => {
    if (event.target.matches("textarea, [contenteditable=true], form input:not([type=search])")) {
      window.kravionaHasEdits = true;
    }
  }, true);
})();
