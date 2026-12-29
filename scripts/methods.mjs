const parseBody = text => {
  try {
    return JSON.parse(text);
  } catch (error) {
    return text;
  }
};

export const request = async ({ method, url, body }) => {
  // fetch does not uppercase "patch" by itself
  const options = { method: method.toUpperCase() };

  // Content-Type is only sent with a body, to avoid needless CORS preflights
  if (body !== undefined) {
    options.headers = { "Content-Type": "application/json" };
    options.body = body;
  }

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
