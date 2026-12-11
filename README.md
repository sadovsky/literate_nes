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

About twelve hundred lines of JavaScript:

- the 6502 with all of its instructions, official and unofficial
- the picture chip, composed a line at a time and brought up to the exact dot whenever the
  processor looks at it, so sprite zero and mid-line changes land where they should
- all five sound voices, including sample playback, and both of the sound chip's interrupts
- two controllers
- eleven boards: 0, 1, 2, 3, 4, 7, 9, 11, 34, 66 and 71 (NROM, MMC1, UxROM, CNROM, MMC3, AxROM,
  MMC2, Color Dreams, BNROM, GxROM, Camerica), with board 4's counter ticked by the address wire
- the tint and grey bits of the mask register
- battery saves, kept in the browser between visits
- the American and the European console: 60 Hz and 50 Hz

It still prefers clarity to precision. The chapter "What this book leaves out" is the honest list.

## Writing the book

`weave.js` understands a small subset of Markdown: headings, paragraphs, lists, tables, fenced
code, raw HTML blocks (the diagrams are inline SVG), and inline `code`, **bold**, *italic* and
links.

| Fence | Goes into |
|---|---|
| ` ```js ` | the machine: both `nes.js` and the page |
| ` ```js host ` | the page only: canvas, audio, keyboard |
| ` ```js #name ` | as above, and prose can cite it as `§#name` |
| ` ```js replaces #name ` | takes the place of the earlier block `#name` in the program; the book shows both |
| any other language | shown, not run |

Code blocks are numbered §1, §2, … in the margin. Blocks are joined in reading order with nothing
rearranged, so the order of the book has to be an order the program can run in. The one exception
is `replaces`: four blocks are simple first versions that a later chapter supersedes. They stay in
the book with a dashed edge and are left out of the program. A later chapter
can still extend an earlier one, because tables like `instructions` and `boards` are filled in
at load time: that is how "Bigger cartridges" adds boards and how "The instructions nobody wrote
down" adds a hundred opcodes without touching `step`.

`template.html` is the page around the book: the typography and the console panel.

## Tests

`test/machine.test.js` loads the tangled `nes.js` and checks it two ways.

Without any downloads, it checks that the book weaves, and that the appendix cartridge draws,
moves, beeps and steers.

With no downloads it also checks the six smaller boards against cartridges it builds itself,
the tint and grey bits, battery memory, and the frame length of both consoles.

With the community's test cartridges (`npm run roms`), it checks every claim in the Colophon:

- `nestest`: registers, flags and cycle count against a real console's log, all 8,991 lines
- blargg's instruction tests and instruction timing, official and unofficial
- all eleven sprite-zero cartridges, including the three that time the hit to the dot
- the palette, picture memory, sprite list and vertical-blank cartridges
- the sound chip: note lengths, the metronome's timing and interrupt, the fifth voice
- board 4's counter, ticked through the address wire

Cartridges the book is known to fail are tested too, as **known gaps**: the test passes while the
cartridge fails and names the reason. When a new chapter closes a gap, that test goes red, and
that is the cue to move it to `passes` and update the Colophon.

## What is left

The last chapter of the book is the full list. The pieces with a test cartridge waiting:

| What | Test that would flip |
|---|---|
| Stepping the camera tile by tile inside a line; reading the sprite list a line early | `sprite_overflow_tests` 2 and 3 |
| Same-dot races around the vertical blank | `ppu_vbl_nmi` 02 |
| Interrupts decided a cycle before an instruction ends | `ppu_vbl_nmi` 05, `mmc3_test_2` 4 |
| The metronome holding its interrupt for three cycles | `apu_test` 6 |

Without a test waiting: the non-linear mixer, more boards, the light gun.

## Credits

Test cartridges are by kevtris (`nestest`) and Shay Green (blargg), fetched from
[christopherpow/nes-test-roms](https://github.com/christopherpow/nes-test-roms). The idea of
weave and tangle is Donald Knuth's.

## Licence

MIT. See [LICENSE](LICENSE). The test cartridges are not part of this repository and belong to their authors.
