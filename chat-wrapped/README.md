# ChatWrapped

Your WhatsApp chat, wrapped. Drop in an exported chat and get a year-in-review story: who texts first, who replies fastest, your top emojis and words, who's awake at 3 AM, your busiest month, your longest streak and fun awards for everyone.

**Your chat never leaves your phone.** Everything runs in the browser. There is no server, no upload, no tracking and no API key.

![All 12 ChatWrapped cards, made from a sample chat](screenshots/cards.png)

## Try it

Open **https://sayantann11.github.io/Ig/chat-wrapped/** and tap **Try it with a sample chat** to see it with a made-up group chat.

## Use your own chat

1. In WhatsApp, open a chat.
   - Android: ⋮ → More → Export chat → Without media.
   - iPhone: tap the chat name → Export chat → Without media.
2. Open ChatWrapped and pick the `.txt` (Android) or `.zip` (iPhone) file.
3. Tap through your cards and share the ones you like.

## What it shows

- Total messages, words and days you talked
- Who talks the most and who starts conversations
- Average reply time for each person
- Top emojis and most-used words (English and Hinglish stop words filtered)
- Share of messages sent after midnight, and the busiest hour
- Busiest month and biggest single day
- Longest daily streak
- Awards: Chatterbox, Starter, Speedster, Night Owl, Novelist and more
- A summary card made for sharing

## Run it yourself

It is plain HTML, CSS and JavaScript with no build step and no dependencies.

```bash
git clone https://github.com/sayantann11/Ig
cd Ig/chat-wrapped
npx serve .
```

Then open the address it prints. To host it for free, push the folder to GitHub Pages, Netlify, Vercel or Cloudflare Pages.

## How it works

| File | What it does |
| --- | --- |
| `js/parser.js` | Reads Android and iPhone exports, 12 and 24 hour clocks, day-first and month-first dates |
| `js/zip.js` | Opens iPhone `.zip` exports with the browser's built-in decompression |
| `js/stats.js` | Works out every number on the cards |
| `js/cards.js` | Draws each 1080×1920 card on a canvas, used for the story and the share images |
| `js/sample.js` | Builds the made-up sample chat |
| `js/app.js` | The page: file picking, the story viewer, saving and sharing |

## Contributing

Ideas and pull requests are welcome: new cards, more languages for the word filter, other chat apps' export formats.

## Disclaimer

ChatWrapped is an independent open-source project. It is not affiliated with, endorsed by or connected to WhatsApp or Meta.

## License

MIT
