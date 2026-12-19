import { IncomingMessage, ServerResponse } from "node:http";
import { Socket } from "node:net";
import { PassThrough, Readable } from "node:stream";

// Preserve Express middleware (multipart streams, raw webhook bodies, cookies
// and MCP responses) without binding a port or buffering the entire payload.
export function dispatch(app, request, pathname) {
  return new Promise((resolve, reject) => {
    const socket = new Socket();
    const req = new IncomingMessage(socket);
    req.method = request.method;
    req.url = pathname + new URL(request.url).search;
    req.headers = Object.fromEntries(request.headers);
    req.rawHeaders = Object.entries(req.headers).flat();
    req.httpVersion = "1.1";
    req.httpVersionMajor = 1;
    req.httpVersionMinor = 1;
    if (request.body && !req.headers["content-length"]) req.headers["transfer-encoding"] = "chunked";

    const input = request.body && Readable.fromWeb(request.body);
    req._read = () => input?.resume();
    input?.on("data", chunk => {
      if (!req.push(chunk)) input.pause();
    });
    function finishInput() {
      req.complete = true;
      req.push(null);
    }
    if (input) input.once("end", finishInput);
    else finishInput();

    const output = new PassThrough();
    const res = new ServerResponse(req);
    const abort = () => {
      input?.destroy();
      output.destroy();
      res.destroy();
      reject(new Error("Request aborted"));
    };
    input?.once("error", abort);
    request.signal.addEventListener("abort", abort, { once: true });
    res.once("finish", () => {
      request.signal.removeEventListener("abort", abort);
      output.end();
      res.emit("close");
    });
    // Node writes the status line and headers to the socket first. The Fetch
    // response carries those separately, so forward only unframed body bytes.
    res.useChunkedEncodingByDefault = false;
    res.shouldKeepAlive = false;
    let started = false;
    socket.write = (chunk, encoding, callback) => {
      if (typeof encoding === "function") {
        callback = encoding;
        encoding = undefined;
      }
      if (!started) {
        started = true;
        const headers = new Headers();
        for (const [key, value] of Object.entries(res.getHeaders())) {
          if (["connection", "transfer-encoding", "x-powered-by"].includes(key)) continue;
          for (const entry of [].concat(value)) headers.append(key, String(entry));
        }
        const empty = req.method === "HEAD" || [204, 205, 304].includes(res.statusCode);
        resolve(new Response(empty ? null : Readable.toWeb(output), { status: res.statusCode, headers }));
        chunk = chunk.slice(chunk.indexOf("\r\n\r\n") + 4);
      }
      return output.write(chunk, encoding, callback);
    };
    output.on("drain", () => res.emit("drain"));
    output.on("close", () => { if (!res.writableEnded) abort(); });
    res.assignSocket(socket);
    app(req, res);
  });
}

