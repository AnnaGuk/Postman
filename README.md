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
2. For POST, PUT and PATCH, fill in the body.
3. Press Enter or **Send Request**.

## Limits

Browsers enforce CORS, so requests to APIs that don't allow browser access will fail.
