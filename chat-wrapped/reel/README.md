# ChatWrapped reel renderer

Renders the 18.5-second 9:16 reel from the app's own cards with Node, `@napi-rs/canvas` and ffmpeg.

```bash
npm i @napi-rs/canvas
node reel.mjs video out/chatwrapped-reel.mp4
```

It imports the app modules from `../js/`. The font paths in it are for Linux; change them on Windows or Mac. Fonts: Inter and Noto Color Emoji.
