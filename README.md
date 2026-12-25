# smsushan.github.io

My project portfolio, live at https://smsushan.github.io

The page is one long scroll. Thousands of dots draw my photo first, then fly apart and build a screenshot of each project as you go down. The name in the header lights up as you get closer to the end.

## How it works

- Plain HTML, CSS and JavaScript. No framework and no build step.
- The dots are drawn with WebGL in `app.js`. Each picture is read into a small grid, and every dot moves from its place in one picture to its place in the next.
- If WebGL isn't available, or the visitor prefers reduced motion, the page shows the normal pictures.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The page |
| `style.css` | Layout and colours |
| `app.js` | Dots, header and clock |
| `img/`, `fonts/` | Pictures and the Archivo font |

## Run it

Serve the folder with any static server, for example `python3 -m http.server`, and open it in a browser.
