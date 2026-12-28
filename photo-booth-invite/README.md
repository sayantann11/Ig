# Photo booth wedding invite
Try it: https://build-withsayantan.vercel.app/demos/photo-booth/

An invite you open on your phone: tap the curtain, the couple's photo strip slides out, then make your own. The couple, date and venue are made up.

- Three photos on a 3-2-1 countdown, or choose photos from the phone.
- Each guest is cut out like paper, on the phone itself, and gets a strip with the couple's names to save or share.
- Functions with calendar links, a map, and an "I'm coming" reply through WhatsApp.
- Photos never leave the phone. The page's own security rule (see index.html) blocks sending data to any other server.

## Run it
`npm install`, `npm run dev`. The camera needs https or localhost.

## Make it yours
Names, date, place, functions, WhatsApp number and countdown are in `src/settings.js`. The pictures are in `public/art`. For a cafe, change the names and lines there.
Page address options: `?gap=750` sets the time between photos in milliseconds, `?lead=300` the wait before the first.

## Credits
MediaPipe Tasks Vision and its selfie model by Google (Apache 2.0). Fonts: Shrikhand and Anek Latin (SIL Open Font License). The people are AI-made, not real.
