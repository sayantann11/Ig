# LOUD: a 3D noodle bar website

Free code and prompt from [@build_withsayantan](https://instagram.com/build_withsayantan). LOUD is a made-up noodle bar where slurping is the rule.

![LOUD hero](screenshots/hero.jpg)

**Want the prompt? It's in [PROMPT.md](PROMPT.md).** Swap the words in [brackets] for your own business. It describes this finished site, so your version will come out different each time.

## What's in it

| Build the bowl as you scroll | Menu on a volume dial | Hold to slurp |
| --- | --- | --- |
| ![Scroll scenes](screenshots/bowl-build.jpg) | ![Menu](screenshots/menu.jpg) | ![Slurp](screenshots/slurp.jpg) |

Every bowl, noodle, egg and chilli is modelled in code. There are no downloaded 3D models and no images.

## Run it

**Just look:** download [demo.html](demo.html) and open it in your browser. It's the whole site in one file.

**Change it:** you need [Node.js](https://nodejs.org).

```bash
git clone https://github.com/sayantann11/Ig.git
cd Ig/loud-noodle-bar
npm install
npm run dev
```

Then open `http://127.0.0.1:5195`.

## Where things are

- `src/food.js`: the bowl, broth, noodles and toppings
- `src/scene.js`: lights, and what the bowl does at each point of the scroll
- `src/main.js`: giant words, colours, menu dial, slurp button and booking
- `src/style.css`: layout for desktop and phone
- `npm run single`: packs the site into one HTML file

## Stack

[three.js](https://threejs.org), [GSAP](https://gsap.com), [Lenis](https://lenis.dev) and [Vite](https://vite.dev). Fonts are Dela Gothic One and Familjen Grotesk, both under the SIL Open Font License.

The booking form is a demo. Nothing is sent anywhere.

## Need one for your business?

I build sites like this for cafes, restaurants and small brands. DM [@build_withsayantan](https://instagram.com/build_withsayantan).

## License

MIT for the code. Use it, change it, ship it. LOUD is a made-up brand.
