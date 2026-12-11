# The Literate NES

*A Nintendo Entertainment System, written to be read.*

This is a working NES emulator written as a book. The whole thing is one Markdown file,
[`nes.lit.md`](nes.lit.md). A short script reads it twice:

- **weave** keeps the prose and the code together and writes `index.html`: the book, with the
  emulator it describes running in a panel beside the text.
- **tangle** throws the prose away, joins the code blocks in the order they appear, and writes
  `nes.js`: the bare machine, with no browser in it. The blocks marked as tests go to
  `nes.test.js`.

There is no other source. If you want to change the emulator, you edit the book. If you want to
change a test, you edit the book.

```sh
npm run build     # weave index.html, tangle nes.js and nes.test.js
npm run roms      # once: fetch the community test cartridges into roms/
npm test          # rebuild, then run the tests
```

No dependencies; Node 20 or later. Open `index.html` in a browser to read and play. A small
cartridge built in the appendix runs when the page opens; your own `.nes` files can be dropped
on the screen and never leave the browser.

## What the machine does

About sixteen hundred lines of JavaScript, not counting the two cartridges:

- the 6502 with all of its instructions, official and unofficial, interrupts decided on the
  last cycle of each instruction, and the wasted reads the chip makes along the way
- the picture chip, composed a line at a time and brought up to the exact dot whenever the
  processor looks at it; a new address in mid-line taking hold in the right column; the
  eight-sprite search with its hardware bug; the races around the vertical blank; the skipped dot
- wires that remember: an address where nothing answers gives back the last byte on the bus,
  and the picture chip's own wires fade after half a second
- all five sound voices, both of the sound chip's interrupts, the non-linear mixer, and the
  three filters between the chip and the loudspeaker
- two controllers (keyboard or gamepads) and a light gun
- fifteen boards: 0, 1, 2, 3, 4, 5, 7, 9, 11, 24, 26, 34, 66, 69 and 71 (NROM, MMC1, UxROM,
  CNROM, MMC3, MMC5, AxROM, MMC2, Color Dreams, VRC6 twice, BNROM, GxROM, Sunsoft FME-7/5B,
  Camerica), three of them with sound of their own
- colours worked out from the television signal, with the tint and grey bits, and a television
  that blurs and fringes them the way a composite set does
- battery saves, kept in the browser between visits
- saved moments and rewind
- cheat codes of six or eight letters
- a disassembler and views of the tile sheets, the tile tables and the palette
- an assembler, and two cartridges written with it: a bouncing ball on board 0, and a scrolling
  flight on board 4 with a sprite-zero split, a line-counter split, bank switching and a tune
- the American and the European console: 60 Hz and 50 Hz

"What this book leaves out" is the honest list of the rest.

## Writing the book

`weave.js` understands a small subset of Markdown: headings, paragraphs, lists, tables, fenced
code, raw HTML blocks (the diagrams are inline SVG), and inline `code`, **bold**, *italic* and
links.

| Fence | Goes into |
|---|---|
| ` ```js ` | the machine: both `nes.js` and the page |
| ` ```js host ` | the page only: canvas, audio, keyboard |
| ` ```js test ` | `nes.test.js` only |
| ` ```js #name ` | as above, and prose can cite it as `§#name` |
| ` ```js replaces #name ` | takes the place of the earlier block `#name` in the program; the book shows both |
| any other language | shown, not run |

Code blocks are numbered §1, §2, … in the margin. Blocks are joined in reading order with nothing
rearranged, so the order of the book has to be an order the program can run in. The one exception
is `replaces`: twelve blocks are simple first versions that a later chapter supersedes. They stay in
the book with a dashed edge and are left out of the program. A later chapter
can still extend an earlier one, because tables like `instructions` and `boards` are filled in
at load time: that is how "Bigger cartridges" adds boards and how "The instructions nobody wrote
down" adds a hundred opcodes without touching `step`.

`template.html` is the page around the book: the typography and the console panel.

## Tests

The tests are in the book, in the chapter "How we know it works", and `npm test` runs them with
Node's own test runner: 122 of them.

Without any downloads they check that the book weaves, that the appendix cartridge draws, moves,
beeps and steers, that changing the cartridge on the page keeps the save of the one coming out,
the colours, the frame length of both consoles, every board against cartridges the tests build
for themselves, battery memory, the light gun, freezing and thawing, a new address in mid-line,
the speaker, cheat codes, the disassembler and the assembler against each other, the second
cartridge's two splits, and the television.

With the community's test cartridges (`npm run roms`) they check the claims the book makes about
exactness: `nestest` line by line, blargg's instruction, timing and interrupt cartridges, dummy
reads and open bus, the vertical blank and NMI to the dot, sprite zero and the sprite search, the sound chip to the
cycle on both consoles, the reset button, and board 4's counter. Without the cartridges those
tests are skipped.

Cartridges the book is known to fail are tested too, as **known gaps**: the test passes while the
cartridge fails and names the reason. When a new chapter closes a gap, that test goes red, and
that is the cue to move the line and update the prose.

## What is left

"What this book leaves out" is the full list. The pieces with a test cartridge waiting:

| What | Test that would flip |
|---|---|
| A sound write on the cycle the metronome ticks | `blargg_apu` and `pal_apu` 10 and 11 |
| How the fifth voice steals cycles | `sprdma_and_dmc_dma` |
| The other version of board 4's chip | `mmc3_test_2` 6 |

Without a test waiting: the one muddled tile where a line is cut in two, a better television,
board 5's sound and split screen, and running the four newest boards against real games.

## Credits

Test cartridges are by Kevin Horton (`nestest`) and Shay Green (blargg), with others from the NESdev community, fetched from
[christopherpow/nes-test-roms](https://github.com/christopherpow/nes-test-roms). The idea of
weave and tangle is Donald Knuth's.

## Licence

MIT. See [LICENSE](LICENSE). The test cartridges are not part of this repository and belong to their authors.
