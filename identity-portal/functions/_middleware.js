const legacyPaths = new Set([
  "/apply",
  "/apply.html",
  "/issue.js",
  "/portal.js",
  "/portal.css",
  "/document-art.css",
]);

function isRetiredPath(pathname) {
  return legacyPaths.has(pathname) || pathname.startsWith("/assets/");
}

export async function onRequest(context) {
  const pathname = new URL(context.request.url).pathname;
  if (!isRetiredPath(pathname)) {
    return context.next();
  }

  return new Response(null, {
    status: 301,
    headers: {
      Location: "https://registry.genyuu.com/",
      "Cache-Control": "no-store",
    },
  });
}
