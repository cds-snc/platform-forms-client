/// <reference lib="webworker" />
// @ts-check

/** @type {ServiceWorkerGlobalScope} */
// @ts-expect-error - self is ServiceWorkerGlobalScope in worker context
const sw = self;
const pendingStreams = new Map();

/**
 * @typedef {Object} GCFormsMessage
 * @property {string} type
 * @property {string} message
 */

/* eslint-disable no-console */
sw.addEventListener("install", () => {
  console.info("service worker installed");
  sw.skipWaiting();
});

sw.addEventListener("activate", async () => {
  console.info("service worker activated");
  sw.clients.claim();
});

sw.addEventListener("fetch", (event) => {
  const requestMethod = event.request.method;
  const nextAction = Boolean(event.request.headers.get("next-action"));
  if (requestMethod === "POST" && nextAction) {
    event.respondWith(
      new Promise((resolve) => {
        fetch(event.request).then((response) => {
          if (
            response.status === 404 &&
            Boolean(response.headers.get("x-nextjs-action-not-found"))
          ) {
            console.info("Asking clients to update");
            broadcastMessageToClients({
              type: "GCFORMS_UPDATE",
              message: "Update is required to use server actions",
            });
          }
          resolve(response);
        });
      })
    );
  }
});

sw.addEventListener("message", (event) => {
  if (event.data && event.data.stream) {
    console.info(`Setting stream ${event.data.filename}`);
    pendingStreams.set(event.data.filename, event.data.stream);
  }
});

sw.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  if (url.pathname.startsWith("/stream-download/")) {
    const filename = decodeURIComponent(url.pathname.replace("/stream-download/", ""));
    const stream = pendingStreams.get(filename);

    if (stream) {
      pendingStreams.delete(filename);
      event.respondWith(
        new Response(stream, {
          headers: {
            "Content-Type": "application/octet-stream",
            "Content-Disposition": `attachment; filename="${filename}"`,
          },
        })
      );
      console.info(`Stream passed to browser for download`);
    }
  }
});

/**
 * @param {GCFormsMessage} messageData
 */
function broadcastMessageToClients(messageData) {
  sw.clients.matchAll({ includeUncontrolled: true, type: "window" }).then((clients) => {
    clients.forEach((client) => {
      client.postMessage(messageData);
    });
  });
}
