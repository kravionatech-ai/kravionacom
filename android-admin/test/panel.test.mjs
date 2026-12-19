import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const file = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('all native menu routes and restrictions match the panel', () => {
  const sidebar = file('../../admin/components/Frame/Sidebar.jsx');
  const workspace = file('../app/src/main/java/com/kraviona/admin/Workspace.java')
    .replace(/if \(full\) \{([^{}]+)\}/g, (_, block) => block.replaceAll('link(', 'if (full) link('));
  const web = new Map([...sidebar.matchAll(/\{ href: "(\/[^"]*)".*?\}/g)]
    .map(match => [match[1], match[0].includes('superAdminOnly: true')]));
  const mobile = new Map([...workspace.matchAll(/(if \(full\) )?link\("[^"]+", "(\/[^"]*)"\)/g)]
    .map(match => [match[2], Boolean(match[1])]));
  assert.ok(web.size >= 24);
  assert.deepEqual(mobile, web);
});

const panel = file('../app/src/main/assets/panel.js');
function session(role, origin = 'https://admin.kraviona.com') {
  let connect;
  const window = { addEventListener: (_, handler) => connect = handler };
  window.top = window;
  const messages = [];
  const requests = [];
  const port = { postMessage: message => messages.push(JSON.parse(message)) };
  const location = { origin, pathname: '/auth' };
  const fetch = async (url, options) => {
    requests.push({ url, options });
    const data = url.endsWith('/me')
      ? { role, name: 'Sample', email: 'unused@example.invalid', password: 'never pass' }
      : { summary: { unreadMessages: 2, unreadEmails: 3, newLeads: 4, pendingComments: 1 } };
    return { ok: true, json: async () => ({ data }) };
  };
  vm.runInNewContext(panel, {
    window, location, document: { addEventListener() {} }, HTMLAnchorElement: class {},
    fetch, setTimeout() { throw Error('unexpected retry'); }
  });
  connect?.({ data: 'kraviona-android', ports: [port] });
  return { location, requests, messages, port };
}

for (const role of ['super_admin', 'admin', 'editor']) {
  test(role + ' requests only permitted data after sign-in', async () => {
    const { location, requests, messages, port } = session(role);
    assert.equal(requests.length, 0);
    location.pathname = '/dashboard';
    port.onmessage({ data: 'sync' });
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(messages[0], { type: 'account', name: 'Sample', role });
    assert.equal(requests.length, role === 'super_admin' ? 2 : 1);
    for (const { url, options } of requests) {
      assert.equal(new URL(url).origin, 'https://api.kraviona.com');
      assert.equal(options.credentials, 'include');
    }
    if (role === 'super_admin') assert.deepEqual(messages[1], { type: 'counts', leads: 4, messages: 5, comments: 1 });
    port.onmessage({ data: 'logout' });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(requests.at(-1).options.method, 'POST');
    assert.equal(messages.at(-1).type, 'signedOut');
  });
}

test('other origins get no native channel', () => {
  const { port } = session('super_admin', 'https://example.invalid');
  assert.equal(port.onmessage, undefined);
});
