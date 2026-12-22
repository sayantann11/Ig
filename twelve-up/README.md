# Twelve Up: see the view before you book the table

Free code from [@build_withsayantan](https://instagram.com/build_withsayantan). Twelve Up is a made-up rooftop restaurant with twelve tables. Tap one and you fly into that chair. Table 12 gets the skyline. Table 7 gets the toilet.

**[Try it live](https://sayantann11.github.io/Ig/twelve-up/demo.html)** (works on a phone)

![Phone screens](screenshots/phone.jpg)

## Run it

**Just look:** open the live link, or download [demo.html](demo.html) and open it.

**Change it:** you need [Node.js](https://nodejs.org).

```bash
git clone https://github.com/sayantann11/Ig.git
cd Ig/twelve-up
npm install
npm run dev
```

## Make it yours

- **Tables:** the `TABLES` list at the top of `src/world.js`. Each row is a table number, its position in metres and which way the guest looks. `TAKEN` holds the booked ones.
- **What each table says:** `NOTES` in `src/main.js`
- **The room, the city, the toilet door:** `src/world.js`. Everything is modelled in code, with no downloaded models or images.
- **Real bookings:** the `#book` button in `src/main.js` only shows a card. Connect your booking system there.

`npm run check` tests four screen sizes. `npm run single` packs everything into one HTML file. `node tools/reel.mjs` films it frame by frame, which is how the reel was made.

Built with [three.js](https://threejs.org), [GSAP](https://gsap.com) and [Vite](https://vite.dev). Fonts are Limelight and Figtree, both under the SIL Open Font License.

## Want this for your restaurant?

DM [@build_withsayantan](https://instagram.com/build_withsayantan).

MIT for the code. Twelve Up is a made-up brand and the booking is a demo.
