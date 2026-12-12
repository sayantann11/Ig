# Same cafe, three eras of web design: 2006, 2016, 2026

Free code from [@build_withsayantan](https://instagram.com/build_withsayantan). One made-up cafe, Moka Moon, built three times:

| 2006 | 2016 | 2026 |
| --- | --- | --- |
| ![2006](screenshots/2006.jpg) | ![2016](screenshots/2016.jpg) | ![2026](screenshots/2026.jpg) |

- **2006**: tables, Comic Sans, a visitor counter, an "under construction" sign and a webring.
- **2016**: Bootstrap-style hero slider, three round icons and a newsletter box.
- **2026**: a 3D cold brew can built with three.js, glossy liquid ribbons, beans, ice and condensation, plus GSAP kinetic type and glass cards.

## Run it

Each page is a single HTML file with no build step.

1. Download this folder, or clone the repo.
2. Open `pages/2006.html` or `pages/2016.html` straight in your browser.
3. For `pages/2026.html`, serve the folder so the ES modules load:
   ```bash
   npx serve cafe-3-eras
   ```
   Then open `http://localhost:3000/pages/2026`.

The pages are sized as 1080x1920 vertical frames, because they were made for a reel. To change the size, edit the width and height in the CSS and in the three.js renderer at the top of the script.

## Stack (2026 page)

- [three.js](https://threejs.org) 0.187 for the can (cylinder body, lathe-turned rim and base, label drawn on a 2D canvas and wrapped around it), the ribbons (tube geometry with a small shader tweak so they pour in), the beans and the ice.
- `RoomEnvironment` for studio reflections, and `RoundedBoxGeometry` for the ice and the ring pull.
- [GSAP](https://gsap.com) 3.13 for the headline, cards, counter and marquee, all on one timeline.
- CSS `backdrop-filter` for the glass cards. Fonts are Anton, Instrument Serif and Inter from Google Fonts.

Add `?t=4` to the 2026 URL to freeze the animation at second 4 (handy for screenshots).

## Need one for your business?

I build sites like the 2026 version for cafes and small brands. DM [@build_withsayantan](https://instagram.com/build_withsayantan).

## License

MIT. Use it, change it, ship it. Moka Moon is a made-up cafe.

`post-kit/` holds the reel, cover and caption for Instagram.
