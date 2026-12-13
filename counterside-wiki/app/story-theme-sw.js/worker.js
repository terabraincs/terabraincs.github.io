// The map can be opened by client navigation from any page. Only handle its
// ephemeral audio URLs. The owning tab supplies both pieces, never arbitrary URLs.
self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || event.request.method !== "GET"
    || !/^\/story-theme-stream\/[a-f0-9-]+\.ogg$/u.test(url.pathname)) return;
  event.respondWith(streamTheme(event, url));
});

async function streamTheme(event, url) {
  const client = await self.clients.get(event.clientId);
  const size = Number(url.searchParams.get("size"));
  if (!client || !Number.isSafeInteger(size) || size < 1) return Response.error();
  const range = /^bytes=(\d+)-(\d*)$/u.exec(event.request.headers.get("range") ?? "");
  const first = range ? Number(range[1]) : 0;
  const end = range?.[2] ? Math.min(size, Number(range[2]) + 1) : size;
  if (first >= end) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
  const { port1, port2 } = new MessageChannel();
  let timer;
  function close() {
    clearTimeout(timer);
    port1.close();
  }
  const stream = new ReadableStream({
    start(controller) {
      let position = first;
      function fail() {
        close();
        controller.error(new Error("Story theme stream unavailable"));
      }
      timer = setTimeout(fail, 60000);
      // Serialize the reads even when both blobs are already cached.
      let pending = Promise.resolve();
      port1.onmessage = ({ data }) => {
        pending = pending.then(() => append(data)).catch(fail);
      };
      async function append(data) {
        if (!(data instanceof Blob)) return fail();
        // Keep the original timestamps and packet overlap in a single decoder.
        const bytes = await data.arrayBuffer();
        if (position + bytes.byteLength > end) return fail();
        controller.enqueue(new Uint8Array(bytes));
        position += bytes.byteLength;
        if (position === end) {
          close();
          controller.close();
        }
      }
      client.postMessage({ type: "story-theme", url: url.href, first, end }, [port2]);
    },
    cancel: close,
  });
  const headers = new Headers({ "Content-Type": "audio/ogg", "Cache-Control": "no-store" });
  // Advertising seekability on the first open can make the decoder fetch the
  // end of the file to determine duration before playing the cached intro.
  if (first === 0 && end === size) return new Response(stream, { headers });
  headers.set("Content-Range", "bytes " + first + "-" + (end - 1) + "/" + size);
  headers.set("Content-Length", String(end - first));
  headers.set("Accept-Ranges", "bytes");
  return new Response(stream, { status: 206, headers });
}
