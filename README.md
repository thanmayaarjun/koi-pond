# Koi pond

A full-screen, interactive koi pond that works as a personal homepage. The koi wander under the words, gather at your cursor and scatter when you tap the water.

![The pond at night](screenshots/night.webp)

| Day | Rose quartz | Phone |
|---|---|---|
| ![The pond by day](screenshots/day.webp) | ![The pond in rose quartz](screenshots/rose-quartz.webp) | <img src="screenshots/phone.webp" alt="The pond on a phone" width="180"> |

## Things to try

- Move the cursor and wait for the koi to come over.
- Tap the water to send out ripples and scatter them.
- Follow the koi that carry labels. Those are the links.
- There are two secrets. <details><summary>Show them</summary>Tap the moon’s reflection to switch between night and day. Tap a lotus five times to turn the pond rose quartz, and five more to turn it back.</details>

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
npm install
npm run dev
```

`npm run build` writes the finished site to `dist/`, which any static host can serve.

## Make it yours

| To change | Edit |
|---|---|
| Links, labels and which koi carries each one | `src/links.js` |
| The headline and welcome line | `index.html` |
| Water colors for night, day and rose quartz | `THEMES` in `src/main.js` |
| Text and label colors, fonts | `src/style.css` |
| How the koi swim, gather and scatter | `src/koi.js` |
| Lily pad, lotus and petal positions | `resize()` in `src/main.js` |

The links are placeholders (`#`) for now.

## How it works

- **Water:** plain WebGL2, with no 3D library. The pond floor and koi are drawn to a texture, then a second shader bends that picture with ripples and adds the light, the moon and the vignette.
- **Koi:** each fish is one flat image wrapped onto a mesh that follows a 16-joint spine, so the body curves through turns and the fins trail behind.
- **Speed:** the art is about 1.2 MB in total. The pond lowers its resolution if frames run slow, and pauses when the tab is hidden.
- **Accessibility:** with reduced motion turned on, the pond is a still picture and the links and secrets still work. The links, moon and lotuses can be reached by keyboard. Without WebGL2, the page shows the words and links on a plain background.

## Art

The koi, plants and pond floor in `public/pond` are drawn by code. `npm run art:standins` makes them again.

There is also an optional route to photo-style art through the [Higgsfield](https://higgsfield.ai) CLI, which needs a paid plan and spends credits. It hasn’t been run with real photos yet:

```bash
npm run art:generate   # makes 4 image sheets
npm run art:cut        # cuts them into public/pond, replacing the drawn art
```

## Credits

The visual style is inspired by [playwithvivian.com](https://playwithvivian.com/). The code and art here were made separately. Built with [Claude Code](https://claude.com/claude-code).

Fonts: [Instrument Serif](https://fonts.google.com/specimen/Instrument+Serif) and [Geist](https://vercel.com/font), both under the SIL Open Font License.
