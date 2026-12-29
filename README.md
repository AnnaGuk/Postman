# Postman

A small Postman-style API client in plain JavaScript, with no dependencies and no build step.

## Run it

Browsers block JavaScript modules opened from `file://`, so use a local server:

```
python3 -m http.server
```

Then open http://localhost:8000. If the page is blank and the console shows a MIME type error, your server doesn't recognise `.mjs` files, so try another one, such as WebStorm's built-in server.

## Use it

1. Pick a method and enter a URL. `https://` is added if you leave it out (`http://` for localhost).
2. Add any request headers you need, such as `Authorization`.
3. For POST, PUT and PATCH, fill in the body as key/value rows (all values are sent as strings) or as raw JSON.
4. Press Enter or **Send Request**.

## Limits

Browsers enforce CORS, so requests to APIs that don't allow browser access will fail. Browsers also ignore some headers you set, such as `Cookie`, `Host` and `Origin`.
