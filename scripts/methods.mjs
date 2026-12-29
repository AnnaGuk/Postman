const parseBody = text => {
  try {
    return JSON.parse(text);
  } catch (error) {
    return text;
  }
};

export const request = async ({ method, url, headers, body }) => {
  const requestHeaders = new Headers(headers);

  // Content-Type is only sent with a body, to avoid needless CORS preflights
  if (body !== undefined && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  const options = {
    // fetch does not uppercase "patch" by itself
    method: method.toUpperCase(),
    headers: requestHeaders,
    body
  };

  const startTime = performance.now();
  const response = await fetch(url, options);
  const text = await response.text();

  return {
    ok: response.ok,
    status: response.status,
    statusText: response.statusText,
    time: Math.round(performance.now() - startTime),
    data: parseBody(text)
  };
};
