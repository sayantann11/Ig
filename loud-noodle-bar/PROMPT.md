# The one prompt

Paste this into Claude Code in an empty folder. Swap the words in [brackets] for your own business.

---

Build a landing site for [LOUD, a nine-stool noodle bar where slurping is the rule]. It has to look like an Awwwards site of the day, not a template. Use Vite, three.js, GSAP and Lenis, in plain JavaScript.

**The idea.** One hero object carries the whole page: [a glossy ramen bowl]. It lives in a single fixed WebGL canvas behind the page content, and the scroll position drives everything it does. The brand idea is [noise], so every section plays with [volume].

**The look.** Flat poster colours that fill the screen: tomato red #f2330d, yolk yellow #ffbe0b, bubblegum pink #ff9fc6, cobalt #1f3df0, with cream #fff1da and near-black #1c0d16 for text. Dela Gothic One for display, Familjen Grotesk for body. Giant words sit behind the 3D object, edge to edge, and the object overlaps them. No gradients, no glass cards, no small grey labels.

**The 3D.** Model everything in code. No downloaded models, no images, no AI art. Lathe the bowl and paint its pattern on a canvas texture. Build the [noodles] as tubes placed in the vertex shader so they can twist, sway and be pulled. Model [soy eggs with jammy yolk, rolled pork with a fat spiral, pink-swirl fish cake, nori, red chilli, spring onion, chopsticks]. Use physical materials with clearcoat, a soft studio light environment built from white panels, real shadows and neutral tone mapping so the colours stay loud.

**The sections.**
1. Hero. The first frame must already be the poster: chopsticks lifting noodles out of the bowl, toppings floating around it, [LOUD] huge behind. It opens mid-explosion and settles. No loading screen.
2. Build the bowl. A pinned scroll story with one step per ingredient: [broth pours in, noodles drop, egg, pork, nori, chilli]. Each one gets its own giant word, a short line and one number, spins in the spotlight, then falls into the bowl with a splash. On the splash, the next background colour bursts out of the bowl as a growing circle.
3. Top down. The camera tips over the finished bowl, text runs round it in a ring, then we dive in until the food fills the screen.
4. Menu. A [volume] dial with three options. Turning it spins the bowl and changes the glaze, the soup, the toppings, the page colour and the giant number behind.
5. One toy. [A "Hold to slurp" button: the noodles get pulled up, a dB meter climbs, the giant word grows, and a slurp sound made with Web Audio plays.]
6. Booking. Pick one of [nine stools] and a time. It is a front-end demo, so say that nothing is sent.
7. Footer. [The empty bowl with the chopsticks resting on it.]

**How to build it.** Make every 3D frame a pure function of scroll position and time, so scrolling back and forth always matches. Keep it at 60 fps and cap the pixel ratio. Give phones their own framing for every scene instead of shrinking the desktop one. Support keyboard, visible focus and reduced motion. Write short, specific copy with a sense of humour, and never invent reviews or awards.

**Before you say it is done.** Take screenshots of every section at 1440x900 and 390x844, look at them, and fix anything that overlaps, clips or looks cheap. Click every control. Check the console is clean.
