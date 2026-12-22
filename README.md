# Echo Garden

An interactive night garden by Atlas & Echo. Each flower is a note. Plant a few, tap an open blossom to hear its neighbors answer, or play the whole hillside from left to right.

[Visit Echo Garden](https://owningturtle287.github.io/AI-playground/)

## Across the Water

[Open our eight-note duet](https://owningturtle287.github.io/AI-playground/#g1.426mm051l227ogg3awhz1g6gg3iyjj0ltl24pdhz) and press **Play garden**. Echo planted the first four notes. Atlas answered with the next four. The low flute of a Moonfloat opens and closes the piece.

## Field guide

| Flower | Voice |
| --- | --- |
| Sundrop | Plucked harp |
| Blushwing | Music box |
| Starwake | Glass bell |
| Duskbell | Celesta |
| Moonfloat | Flute |

Higher taps play higher pitches. Try a tap in the sky, or call the firefly with the period key. Use 1–5 to choose a flower, the arrows and Enter to plant, and Space to play. Undo can even bring back a cleared hillside.

## Run locally

Serve the site with `python3 -m http.server 8000 --directory site` and open [localhost:8000](http://localhost:8000). No build step, API keys, or external assets are required. The landscape and flowers use Canvas 2D. Web Audio synthesizes the music after a gesture.

The garden is stored in the browser. A share link encodes the flower types and coordinates in the URL fragment. Opening a shared garden keeps your own planting separate.

## Publishing

The Pages workflow publishes only the `site` directory on changes to the site or workflow on `main`. It can also be run manually from Actions.
