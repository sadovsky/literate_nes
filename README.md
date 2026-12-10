# The Literate NES

*A Nintendo Entertainment System, written to be read.*

This is a working NES emulator written as a book. The whole thing is one Markdown file,
[`nes.lit.md`](nes.lit.md). A short script reads it twice:

- **weave** keeps the prose and the code together and writes `index.html`: the book, with the
  emulator it describes running in a panel beside the text.
- **tangle** throws the prose away, joins the code blocks in the order they appear, and writes
  `nes.js`: the bare machine, with no browser in it.

There is no other source. If you want to change the emulator, you edit the book.

```sh
npm run build     # weave index.html, tangle nes.js
npm run roms      # once: fetch the community test cartridges into test/roms/
npm test          # rebuild, then run the tests
```

No dependencies; Node 20 or later. Open `index.html` in a browser to read and play. A small
cartridge built in the appendix runs when the page opens; your own `.nes` files can be dropped
on the screen and never leave the browser.

## What the machine does

About a thousand lines of JavaScript: the 6502 with all of its instructions, official and
unofficial; the picture chip, drawn a line at a time; sprites, scrolling and sprite zero; two
controllers; four of the five sound voices; and boards 0, 1, 2, 3 and 4 (NROM, MMC1, UxROM,
CNROM, MMC3).

It prefers clarity to precision. The chapter "What this book leaves out" is the honest list.

## Writing the book

`weave.js` understands a small subset of Markdown: headings, paragraphs, lists, tables, fenced
code, raw HTML blocks (the diagrams are inline SVG), and inline `code`, **bold**, *italic* and
links.

| Fence | Goes into |
|---|---|
| ` ```js ` | the machine: both `nes.js` and the page |
| ` ```js host ` | the page only: canvas, audio, keyboard |
| ` ```js #name ` | as above, and prose can cite it as `§#name` |
| any other language | shown, not run |

Code blocks are numbered §1, §2, … in the margin. Blocks are joined in reading order with nothing
rearranged, so the order of the book has to be an order the program can run in. A later chapter
can still extend an earlier one, because tables like `instructions` and `boards` are filled in
at load time: that is how "Bigger cartridges" adds boards and how "The instructions nobody wrote
down" adds a hundred opcodes without touching `step`.

`template.html` is the page around the book: the typography and the console panel.

## Tests

`test/machine.test.js` loads the tangled `nes.js` and checks it two ways.

Without any downloads, it checks that the book weaves, and that the appendix cartridge draws,
moves, beeps and steers.

With the community's test cartridges (`npm run roms`), it checks every claim in the Colophon:

- `nestest`: registers, flags and cycle count against a real console's log, all 8,991 lines
- blargg's instruction tests and instruction timing, official and unofficial
- the sprite-zero, sprite-overflow, palette, picture-memory, vertical-blank and note-length basics

Cartridges the book is known to fail are tested too, as **known gaps**: the test passes while the
cartridge fails and names the reason. When a new chapter closes a gap, that test goes red, and
that is the cue to move it to `passes` and update the Colophon.

## Where it could go next

Each of these is a chapter waiting to be written, and each has a test cartridge that would go
from known gap to pass.

| Chapter | What it adds | Test that would flip |
|---|---|---|
| The fifth voice | Sample playback and the sound chip's interrupt | `apu_test` 3 and 7 |
| A picture chip that counts dots | Mid-line changes, exact sprite-zero and vertical-blank timing | sprite hit 09 to 11, `ppu_vbl_nmi` 02 |
| The address wire | Board 4's counter ticked the way the real one is | `mmc3_test_2` |
| More boards | 7, 9, 11, 66 and friends | (homebrew and games) |
| Tint and grey | The three colour bits of the mask register | |
| Batteries | Saved games that outlive the page | |
| Fifty hertz | The European console | |

## Credits

Test cartridges are by kevtris (`nestest`) and Shay Green (blargg), fetched from
[christopherpow/nes-test-roms](https://github.com/christopherpow/nes-test-roms). The idea of
weave and tangle is Donald Knuth's.

## Licence

MIT. See [LICENSE](LICENSE). The test cartridges are not part of this repository and belong to their authors.
