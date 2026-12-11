# The Literate NES

*A Nintendo Entertainment System, written to be read.*

## How to read this book

This book is a program. Every grey block of code you are about to read is part of a working NES emulator, and there is no other code hidden anywhere. Read the blocks from the first page to the last and you have read the whole machine.

The page you are looking at was produced from one text file. A short script walks through that file twice. Once it keeps the prose and the code together and makes this book. Once it throws the prose away, glues the code blocks end to end in the order they appear, and makes the emulator that is running in the console beside (or above) this text. Donald Knuth called the two walks *weave* and *tangle*, and called the idea literate programming: write for a person first, and let the computer pick out its part.

Each block has a number in the margin, like §12, so one part of the book can point at another.

Twelve blocks have a dashed edge. They are first versions: the simple way to do something, written out because the simple way is the one to understand first. A later chapter replaces each of them with a better one, and the margin says which. The first version stays in the book and is left out of the emulator. Those twelve are the only exceptions to "glued end to end".

That is also the shape of the book. The chapters up to "Bigger cartridges" build a whole console the plain way, and it plays games. The chapters after that go back over it and make it exact: first *when* things happen, to the dot and the cycle, and then more cartridges, the colours, and a second kind of console. The last few are about what a program can do that a console could not, about writing programs *for* the machine, with two small cartridges as examples, and about how any of this is known to be right.

The emulator is written in JavaScript so the book can run itself in your browser. You do not need to know JavaScript well. You need to know what a function, an array and an `if` are. Numbers that start with `0x` are hexadecimal; the prose writes the same numbers the way NES programmers do, with a dollar sign, so `0x2002` in code is `$2002` in a sentence.

Four promises about scope, so you know what you are holding:

- It runs real games. The parts of the machine that games depend on are all here: the processor, the picture chip, sprites, scrolling, two controllers and a light gun, all five sound voices, and fifteen kinds of cartridge, for both the American and the European console.
- It is checked. The chapter "How we know it works" holds the tests, and they are part of the text like everything else. Where the book says something happens on an exact dot or cycle, a test cartridge written by the people who measured real consoles agrees.
- It still prefers clarity to precision where it has to choose. The real picture chip does a little work every 186 billionths of a second. This one works out a whole line at a time, and goes back over a line only when a game changes something half-way along it. "What this book leaves out" is the list of what that and a few other shortcuts cost.
- It is small. The whole machine is about sixteen hundred lines, not counting the two cartridges at the back.

## The machine in one picture

An NES is five things wired together.

<figure>
<svg viewBox="0 0 680 250" role="img" aria-label="Block diagram of the NES: a cartridge holding program and pictures, a processor with 2K of memory, a picture chip, a sound chip, two controllers, and a television.">
<rect class="d-cart" x="20" y="20" width="640" height="70" rx="6"/>
<text class="d-label" x="36" y="42">CARTRIDGE</text>
<rect class="d-box" x="150" y="34" width="170" height="42" rx="4"/><text class="d-text" x="235" y="60" text-anchor="middle">program</text>
<rect class="d-box" x="430" y="34" width="170" height="42" rx="4"/><text class="d-text" x="515" y="60" text-anchor="middle">pictures</text>
<line class="d-line" x1="235" y1="76" x2="235" y2="130"/><line class="d-line" x1="515" y1="76" x2="515" y2="130"/>
<rect class="d-box d-strong" x="150" y="130" width="170" height="50" rx="4"/><text class="d-text" x="235" y="152" text-anchor="middle">processor</text><text class="d-small" x="235" y="170" text-anchor="middle">6502, 1.79 MHz</text>
<rect class="d-box d-strong" x="430" y="130" width="170" height="50" rx="4"/><text class="d-text" x="515" y="152" text-anchor="middle">picture chip</text><text class="d-small" x="515" y="170" text-anchor="middle">256 × 240, 60 Hz</text>
<line class="d-line" x1="320" y1="155" x2="430" y2="155"/><text class="d-small" x="375" y="147" text-anchor="middle">8 registers</text>
<rect class="d-box" x="20" y="135" width="90" height="40" rx="4"/><text class="d-text" x="65" y="160" text-anchor="middle">2K memory</text><line class="d-line" x1="110" y1="155" x2="150" y2="155"/>
<rect class="d-box" x="60" y="205" width="120" height="34" rx="4"/><text class="d-text" x="120" y="227" text-anchor="middle">controllers</text><line class="d-line" x1="180" y1="205" x2="205" y2="180"/>
<rect class="d-box" x="225" y="205" width="120" height="34" rx="4"/><text class="d-text" x="285" y="227" text-anchor="middle">sound chip</text><line class="d-line" x1="270" y1="180" x2="280" y2="205"/>
<rect class="d-box" x="455" y="205" width="120" height="34" rx="4"/><text class="d-text" x="515" y="227" text-anchor="middle">television</text><line class="d-line" x1="515" y1="180" x2="515" y2="205"/><line class="d-line" x1="345" y1="222" x2="455" y2="222"/>
</svg>
<figcaption>The whole console. The cartridge plugs into both chips at once: its program goes to the processor, its pictures go to the picture chip.</figcaption>
</figure>

The **processor** is a 6502, the same chip as in the Apple II and a close cousin of the one in the Commodore 64. It runs the game's program one instruction at a time.

The **picture chip** (Nintendo's name is the PPU) turns a table of tiles and a list of sprites into a television picture, sixty times a second. The processor cannot draw. It can only leave notes for the picture chip in eight shared mailboxes and trust it to draw what the notes describe.

The **sound chip** is five simple tone generators. The **controllers** are eight buttons read one at a time.

The **cartridge** is the interesting one. It is not a disk that gets loaded. It is two memory chips that become part of the computer when you push it in: one holds the program, one holds the pictures. Some cartridges carry extra circuitry to swap pieces of those memories in and out, which is how a 1990 game is ten times bigger than a 1985 one on the same console.

The book follows the picture from top to bottom: the cartridge, then the processor, then the picture chip, then everything else.

## The cartridge

A game arrives as a file with the extension `.nes`. The file is a photograph of the cartridge's two memory chips, with sixteen bytes on the front that describe what was photographed.

| Bytes | Meaning |
|---|---|
| 0–3 | The letters `NES` and the byte `$1A` |
| 4 | Size of the program, in units of 16,384 bytes |
| 5 | Size of the pictures, in units of 8,192 bytes |
| 6 | Low half of the board number, and four switches |
| 7 | High half of the board number |
| 8–15 | Usually zero |

The *board number* says which kind of circuit board the game shipped on. Board 0 is plain memory chips and nothing else. Super Mario Bros. is a board 0 game. Other numbers mean other circuitry, and the chapter "Bigger cartridges" builds four of them. Later chapters add ten more.

```js #header
function readCartridge(file) {
  const name = String.fromCharCode(file[0], file[1], file[2]);
  if (name !== "NES" || file[3] !== 0x1A) throw new Error("This is not a .nes file.");

  const programSize = file[4] * 16384;
  const pictureSize = file[5] * 8192;
  const start = 16 + (file[6] & 0x04 ? 512 : 0);     // some old files carry 512 bytes of junk first
  const tidy = file[12] === 0 && file[13] === 0 && file[14] === 0 && file[15] === 0;

  return {
    program: file.slice(start, start + programSize),
    pictures: pictureSize
      ? file.slice(start + programSize, start + programSize + pictureSize)
      : new Uint8Array(8192),                          // no picture chip on the board: it has blank memory instead
    picturesCanChange: pictureSize === 0,
    saveMemory: new Uint8Array(8192),
    battery: (file[6] & 0x02) !== 0,
    boardNumber: (file[6] >> 4) | (tidy ? file[7] & 0xF0 : 0),
    mirroring: file[6] & 0x08 ? "four" : file[6] & 0x01 ? "vertical" : "horizontal",
  };
}
```

Three details. One of the four switches in byte 6 says the cartridge has a battery, and "Batteries" is about what that means. If byte 5 is zero the board has no picture ROM at all. It has 8K of blank memory, and the game copies its pictures there as it runs, so we hand out an empty array and note that it may be written to. And `mirroring` is a fact about how the cartridge is wired to the picture chip; it waits until "How pictures are stored" to be explained.

The `tidy` test deals with a piece of history. An early ROM-copying tool wrote its author's name over bytes 7 to 15 of every file it touched. If those last bytes are not zero, byte 7 is not to be trusted.

### What a cartridge can be asked

The rest of the machine asks a cartridge only four questions: the processor reads or writes an address, or the picture chip reads or writes an address. We wrap the two memories in an object, called a *board*, that answers those four questions.

Both memories are looked at through *windows*. The processor sees the program through four windows of 8K each, covering addresses `$8000` to `$FFFF`. The picture chip sees the pictures through eight windows of 1K each. On a simple cartridge the windows never move. On a clever one, sliding a window to show a different part of a big memory is the entire trick.

```js #board
function makeBoard(cart) {
  const board = {
    mirroring: cart.mirroring,
    wantsInterrupt: false,
    programWindow: [0, 0, 0, 0],
    pictureWindow: [0, 0, 0, 0, 0, 0, 0, 0],

    showProgram(window, bank) { this.programWindow[window] = wrap(bank, cart.program.length >> 13) << 13; },
    showPictures(window, bank) { this.pictureWindow[window] = wrap(bank, cart.pictures.length >> 10) << 10; },

    cpuRead(address) {
      if (address >= 0x8000) return cart.program[this.programWindow[(address >> 13) & 3] + (address & 0x1FFF)];
      if (address >= 0x6000) return cart.saveMemory[address - 0x6000];
      return null;                  // nothing on a plain board answers below that
    },
    cpuWrite(address, value) {
      if (address >= 0x8000) this.command(address, value);
      else if (address >= 0x6000) cart.saveMemory[address - 0x6000] = value;
    },
    ppuRead(address) { return cart.pictures[this.pictureWindow[address >> 10] + (address & 0x3FF)]; },
    ppuWrite(address, value) {
      if (cart.picturesCanChange) cart.pictures[this.pictureWindow[address >> 10] + (address & 0x3FF)] = value;
    },

    command(address, value) {},     // a write to ROM: clever boards listen for these
    endOfLine() {},                 // the picture chip finished a line: one board counts them
    startOfLine(y) {},              // or began one: another board counts those
    everyCycle() {},                // a processor cycle went by: some boards keep time
    voice() { return 0; },          // the board's own sound, if it makes any
    tableRead(address) { return null; },      // the board's own answer for a tile table, if it has one
    freeze() { return null; },      // whatever else the board would need written down to be rebuilt
    thaw(frozen) {},
  };

  for (let window = 0; window < 4; window++) board.showProgram(window, window);
  for (let window = 0; window < 8; window++) board.showPictures(window, window);

  const wiring = boards[cart.boardNumber];
  if (!wiring) throw new Error("This book does not build board " + cart.boardNumber + " yet.");
  wiring(board, cart);
  return board;
}

function wrap(bank, count) { return ((bank % count) + count) % count; }
```

`wrap` makes bank numbers go around like a clock. That has two uses. Asking for bank −1 gives the last bank, which several boards need. And a small game is handled for free: a 16K program has only two 8K banks, so windows 0, 1, 2, 3 show banks 0, 1, 0, 1. The program appears twice, once at `$8000` and again at `$C000`, exactly as it does on the real board, where the top address wire is simply not connected.

Writing to a ROM does nothing to the ROM. But the board can see the attempt, and clever boards treat it as a command. That is what `command` is for.

`command` and the seven entries under it are *hooks*: moments at which the console tells the board that something happened, or asks it a question. On a plain board each one does nothing, or answers "nothing". A board that cares replaces the hook with a function of its own. Each hook belongs to a later chapter, and none needs to be understood before its chapter arrives.

Board 0 replaces none of them, so board 0 needs no wiring at all:

```js
const boards = {
  0(board) {},
};
```

## The address book

The processor can name 65,536 different addresses, `$0000` to `$FFFF`. It has no idea what is at any of them. It puts an address on its wires, and something answers.

<figure>
<svg viewBox="0 0 680 120" role="img" aria-label="Map of the processor's address space: memory from $0000, picture chip from $2000, sound and controllers from $4000, save memory from $6000, cartridge program from $8000 to $FFFF.">
<rect class="d-box" x="20" y="30" width="80" height="46"/><text class="d-text" x="60" y="58" text-anchor="middle">memory</text>
<rect class="d-box d-strong" x="100" y="30" width="80" height="46"/><text class="d-text" x="140" y="52" text-anchor="middle">picture</text><text class="d-text" x="140" y="68" text-anchor="middle">chip</text>
<rect class="d-box" x="180" y="30" width="80" height="46"/><text class="d-text" x="220" y="52" text-anchor="middle">sound,</text><text class="d-text" x="220" y="68" text-anchor="middle">pads</text>
<rect class="d-cart" x="260" y="30" width="80" height="46"/><text class="d-text" x="300" y="52" text-anchor="middle">save</text><text class="d-text" x="300" y="68" text-anchor="middle">memory</text>
<rect class="d-cart" x="340" y="30" width="320" height="46"/><text class="d-text" x="500" y="58" text-anchor="middle">cartridge program, four 8K windows</text>
<line class="d-line" x1="420" y1="30" x2="420" y2="76"/><line class="d-line" x1="500" y1="30" x2="500" y2="38"/><line class="d-line" x1="500" y1="68" x2="500" y2="76"/><line class="d-line" x1="580" y1="30" x2="580" y2="76"/>
<text class="d-small" x="20" y="96">$0000</text><text class="d-small" x="100" y="96">$2000</text><text class="d-small" x="180" y="96">$4000</text><text class="d-small" x="260" y="96">$6000</text><text class="d-small" x="340" y="96">$8000</text><text class="d-small" x="660" y="96" text-anchor="end">$FFFF</text>
<text class="d-label" x="20" y="20">WHAT ANSWERS AT EACH ADDRESS</text>
</svg>
<figcaption>Half of the address space belongs to the cartridge. The console's own memory is the small box on the left.</figcaption>
</figure>

The console has 2,048 bytes of memory of its own. That is all the room a game has for the player's position, the score, every enemy, and the stack.

```js
const memory = new Uint8Array(2048);
let board = null;

function readWord(address) { return read(address) | (read(address + 1) << 8); }
```

`readWord` fetches a two-byte number. The 6502 stores the small half first, so the byte at the lower address is the low eight bits. It asks `read` for each byte, and `read` is the map above written as code:

```js #read
function read(address) {
  if (address < 0x2000) return memory[address & 0x07FF];
  if (address < 0x4000) return readPictureChip(address & 7);
  if (address === 0x4015) return readSoundStatus();
  if (address === 0x4016) return readController(0);
  if (address === 0x4017) return readController(1);
  if (address < 0x4020) return 0;
  return board.cpuRead(address);
}

function write(address, value) {
  if (address < 0x2000) memory[address & 0x07FF] = value;
  else if (address < 0x4000) writePictureChip(address & 7, value);
  else if (address === 0x4014) copySprites(value);
  else if (address === 0x4016) latchControllers(value);
  else if (address < 0x4018) writeSoundChip(address, value);
  else board.cpuWrite(address, value);
}
```

The `& 0x07FF` and `& 7` are not tidiness. Nintendo saved money by not decoding every address wire, so the 2K of memory answers at four different ranges and the picture chip's eight mailboxes repeat every eight addresses all the way up to `$3FFF`. A few games rely on the repeats.

These two functions are the only way the processor touches anything. Every chapter after the next one adds a place for them to reach.

## The processor wakes up

The 6502 is a small processor even by the standards of 1975. It has three registers that hold one byte each, called A, X and Y. A, the *accumulator*, is where arithmetic happens. X and Y mostly count and index.

It has two registers that hold places. The *program counter*, `pc`, is the address of the next instruction. The *stack pointer*, `sp`, marks the top of a pile of bytes kept in memory from `$0100` to `$01FF`.

And it has six *flags*, single bits that remember something about the last thing that happened: whether a result was zero, whether it was negative, whether an addition carried out of the top bit.

```js
const cpu = {
  a: 0, x: 0, y: 0,
  pc: 0,
  sp: 0,
  carry: false, zero: false, negative: false, overflow: false,
  decimal: false,
  interruptsOff: true,
  nmiWaiting: false,
  willInterrupt: false,
  stolenCycles: 0,
  clock: 0,
};
```

The last four entries are ours, not the chip's. `nmiWaiting` is how the picture chip taps the processor on the shoulder. `willInterrupt` is a note the processor leaves for itself, and belongs to "The last cycle of an instruction". `stolenCycles` is time taken from the processor by other hardware, which it pays back before its next instruction. `clock` counts every cycle since power-on. All four come up later.

### Waking up

When you press the power button, the processor does not start at address zero. It reads the two bytes at `$FFFC` and `$FFFD`, which are in the cartridge, and jumps to the address it finds there. The game tells the console where the game begins.

```js
function wakeProcessor() {
  cpu.sp = (cpu.sp - 3) & 0xFF;
  cpu.interruptsOff = true;
  cpu.nmiWaiting = cpu.willInterrupt = false;
  cpu.pc = readWord(0xFFFC);
}
```

The reset button does the same thing, and that explains the first line. Inside the chip, waking up is an interrupt with the writing switched off. It goes through the motions of pushing three bytes onto the pile and stores nothing, so the stack pointer ends up three lower than it was. From power-on it starts at zero and lands on `$FD`. Nothing else is touched: after a reset A, X and Y hold whatever the game left in them.

### The pile

The stack is how the processor remembers where it was. Pushing stores a byte at the stack pointer and moves the pointer down. Pulling moves it back up and reads. Nothing checks for overflow: if a game pushes more than 256 bytes, the pointer wraps around and the pile eats itself.

```js
function push(value) {
  write(0x0100 | cpu.sp, value);
  cpu.sp = (cpu.sp - 1) & 0xFF;
}

function pull() {
  cpu.sp = (cpu.sp + 1) & 0xFF;
  return read(0x0100 | cpu.sp);
}
```

### Flags as a byte

Sometimes the six flags have to be saved on the pile, so they need to fit in one byte. Each flag has a fixed seat. Bit 5 is always 1. Bit 4 is not a real flag: it is set only when the flags are being saved because of a `BRK` instruction, so that code looking at the pile later can tell why they were saved.

```js
function flagsAsByte(becauseOfBreak) {
  return (cpu.negative ? 0x80 : 0) | (cpu.overflow ? 0x40 : 0) | 0x20 | (becauseOfBreak ? 0x10 : 0)
       | (cpu.decimal ? 0x08 : 0) | (cpu.interruptsOff ? 0x04 : 0) | (cpu.zero ? 0x02 : 0) | (cpu.carry ? 0x01 : 0);
}

function flagsFromByte(byte) {
  cpu.negative = (byte & 0x80) !== 0;
  cpu.overflow = (byte & 0x40) !== 0;
  cpu.decimal = (byte & 0x08) !== 0;
  cpu.interruptsOff = (byte & 0x04) !== 0;
  cpu.zero = (byte & 0x02) !== 0;
  cpu.carry = (byte & 0x01) !== 0;
}
```

The `decimal` flag switched the original 6502 into a mode for adding decimal digits. Nintendo's copy of the chip has that circuit cut out. The flag can still be set and cleared, and it does nothing.

### Being interrupted

An interrupt is the hardware saying *stop what you are doing and run this instead*. The processor pushes its place and its flags, then jumps to an address stored near the top of the cartridge. There are three such addresses, side by side:

| Stored at | Used when |
|---|---|
| `$FFFA` | The picture chip finished a frame (the *NMI*) |
| `$FFFC` | Power on or reset |
| `$FFFE` | A cartridge or the sound chip wants attention (the *IRQ*), or the program ran `BRK` |

```js #interrupt
function interrupt(vector, becauseOfBreak) {
  push(cpu.pc >> 8);
  push(cpu.pc & 0xFF);
  push(flagsAsByte(becauseOfBreak));
  cpu.interruptsOff = true;
  cpu.pc = readWord(vector);
}
```

The NMI matters more than any other event in the machine. It fires once per frame, at the moment the picture chip stops drawing. Nearly every game is built as one small loop that does nothing, plus an NMI routine that runs the whole game one step forward.

## Where an instruction finds its data

A 6502 instruction is one byte that says what to do, followed by zero, one or two bytes that say what to do it *to*. `next` reads a byte at the program counter and steps past it.

```js
function next() {
  const value = read(cpu.pc);
  cpu.pc = (cpu.pc + 1) & 0xFFFF;
  return value;
}

function nextWord() { return next() | (next() << 8); }
```

The same operation, "load A" for instance, comes in several versions that differ only in how they find their byte. These are the *addressing modes*. There are eleven that matter, and each one is a small recipe that ends with an address.

| Name here | Written | Where the data is |
|---|---|---|
| `imm` | `LDA #$05` | It is the next byte of the program itself |
| `zp` | `LDA $10` | At an address in the first 256 bytes of memory |
| `zpx`, `zpy` | `LDA $10,X` | Same, with X or Y added, wrapping within those 256 bytes |
| `abs` | `LDA $1234` | At a full two-byte address |
| `abx`, `aby` | `LDA $1234,X` | Same, with X or Y added |
| `izx` | `LDA ($10,X)` | Add X to `$10`; an address is stored *there*; go to it |
| `izy` | `LDA ($10),Y` | An address is stored at `$10`; add Y to it; go there |
| `ind` | `JMP ($1234)` | An address is stored at `$1234`; used only by jump |
| `rel` | `BNE label` | A short hop forward or back from here; used only by branches |

The first 256 bytes of memory are called the *zero page*. An address there fits in one byte, so instructions that use it are shorter and faster. Games keep their busiest variables there.

```js #indexed
let pageCrossed = false;

function indexed(base, offset) {
  const address = (base + offset) & 0xFFFF;
  pageCrossed = (address & 0xFF00) !== (base & 0xFF00);
  return address;
}
```

```js
const addressOf = {
  imm() { const here = cpu.pc; cpu.pc = (cpu.pc + 1) & 0xFFFF; return here; },
  zp()  { return next(); },
  zpx() { return (next() + cpu.x) & 0xFF; },
  zpy() { return (next() + cpu.y) & 0xFF; },
  abs() { return nextWord(); },
  abx() { return indexed(nextWord(), cpu.x); },
  aby() { return indexed(nextWord(), cpu.y); },
  izx() { const pointer = (next() + cpu.x) & 0xFF; return read(pointer) | (read((pointer + 1) & 0xFF) << 8); },
  izy() { const pointer = next(); return indexed(read(pointer) | (read((pointer + 1) & 0xFF) << 8), cpu.y); },
  ind() { const pointer = nextWord(); return read(pointer) | (read((pointer & 0xFF00) | ((pointer + 1) & 0xFF)) << 8); },
  rel() { const hop = next(); return (cpu.pc + (hop < 0x80 ? hop : hop - 256)) & 0xFFFF; },
};
```

`pageCrossed` records whether adding X or Y carried into the high byte of the address. When it does, the real chip needs one extra tick to fix the high byte, and we will charge for it.

The `ind` recipe contains a faithful bug. If the pointer sits at the last byte of a page, say `$12FF`, the real chip fetches the second half of the address from `$1200` instead of `$1300`, because it forgets to carry. Programs written in 1985 know this. So must we.

## The fifty-six instructions

The 6502 has 56 instructions. Combined with the addressing modes they fill 151 of the 256 possible opcode bytes.

We describe an instruction by its *kind*, because the kind decides everything mechanical about it:

- A **read** instruction fetches a byte and does something with it. `LDA`, `ADC`, `CMP`.
- A **write** instruction produces a byte and stores it. `STA`.
- A **modify** instruction fetches a byte, changes it, and stores it back. `INC`, `ASL`.
- A **simple** instruction touches no memory operand. `INX`, `CLC`, and the oddballs like `JSR`.
- A **branch** tests a flag and hops if the test passes.

```js
const instructions = [];

function teach(name, kind, opcodes, run) {
  for (const mode in opcodes) instructions[opcodes[mode]] = { name, kind, mode, run };
}
function teachSimple(name, opcode, cycles, run) { instructions[opcode] = { name, kind: "simple", cycles, run }; }
function teachBranch(name, opcode, test) { instructions[opcode] = { name, kind: "branch", run: test }; }
```

The opcode numbers look random and are not. The designers laid them out in a grid, so that for the eight most important instructions the mode can be read straight off the low bits. One function captures the pattern, and a second does the same for the shifts.

```js #grid
function eightWays(base) {
  return { izx: base + 0x01, zp: base + 0x05, imm: base + 0x09, abs: base + 0x0D,
           izy: base + 0x11, zpx: base + 0x15, aby: base + 0x19, abx: base + 0x1D };
}
function fiveWays(base) {
  return { zp: base + 0x06, acc: base + 0x0A, abs: base + 0x0E, zpx: base + 0x16, abx: base + 0x1E };
}
```

Almost every instruction ends by setting the zero and negative flags from its result. "Negative" just means the top bit is set.

```js
function noting(value) {
  cpu.zero = value === 0;
  cpu.negative = value >= 0x80;
  return value;
}
```

### Loading, storing, moving

```js
teach("LDA", "read", eightWays(0xA0), value => { cpu.a = noting(value); });
teach("LDX", "read", { imm: 0xA2, zp: 0xA6, zpy: 0xB6, abs: 0xAE, aby: 0xBE }, value => { cpu.x = noting(value); });
teach("LDY", "read", { imm: 0xA0, zp: 0xA4, zpx: 0xB4, abs: 0xAC, abx: 0xBC }, value => { cpu.y = noting(value); });

const { imm, ...storeWays } = eightWays(0x80);          // you cannot store into the program itself
teach("STA", "write", storeWays, () => cpu.a);
teach("STX", "write", { zp: 0x86, zpy: 0x96, abs: 0x8E }, () => cpu.x);
teach("STY", "write", { zp: 0x84, zpx: 0x94, abs: 0x8C }, () => cpu.y);

teachSimple("TAX", 0xAA, 2, () => { cpu.x = noting(cpu.a); });
teachSimple("TAY", 0xA8, 2, () => { cpu.y = noting(cpu.a); });
teachSimple("TXA", 0x8A, 2, () => { cpu.a = noting(cpu.x); });
teachSimple("TYA", 0x98, 2, () => { cpu.a = noting(cpu.y); });
teachSimple("TSX", 0xBA, 2, () => { cpu.x = noting(cpu.sp); });
teachSimple("TXS", 0x9A, 2, () => { cpu.sp = cpu.x; });

teachSimple("PHA", 0x48, 3, () => push(cpu.a));
teachSimple("PLA", 0x68, 4, () => { cpu.a = noting(pull()); });
teachSimple("PHP", 0x08, 3, () => push(flagsAsByte(true)));
teachSimple("PLP", 0x28, 4, () => flagsFromByte(pull()));
```

The number after each simple opcode is how many ticks of the clock it takes. We will need that soon.

### Logic and arithmetic

```js
teach("AND", "read", eightWays(0x20), value => { cpu.a = noting(cpu.a & value); });
teach("ORA", "read", eightWays(0x00), value => { cpu.a = noting(cpu.a | value); });
teach("EOR", "read", eightWays(0x40), value => { cpu.a = noting(cpu.a ^ value); });
teach("BIT", "read", { zp: 0x24, abs: 0x2C }, value => {
  cpu.zero = (cpu.a & value) === 0;
  cpu.negative = (value & 0x80) !== 0;
  cpu.overflow = (value & 0x40) !== 0;
});

function add(value) {
  const sum = cpu.a + value + (cpu.carry ? 1 : 0);
  cpu.overflow = (~(cpu.a ^ value) & (cpu.a ^ sum) & 0x80) !== 0;
  cpu.carry = sum > 0xFF;
  cpu.a = noting(sum & 0xFF);
}
teach("ADC", "read", eightWays(0x60), add);
teach("SBC", "read", eightWays(0xE0), value => add(value ^ 0xFF));

function compare(register, value) {
  cpu.carry = register >= value;
  noting((register - value) & 0xFF);
}
teach("CMP", "read", eightWays(0xC0), value => compare(cpu.a, value));
teach("CPX", "read", { imm: 0xE0, zp: 0xE4, abs: 0xEC }, value => compare(cpu.x, value));
teach("CPY", "read", { imm: 0xC0, zp: 0xC4, abs: 0xCC }, value => compare(cpu.y, value));
```

There is only one adder. The 6502 always adds the carry flag in, which is how programs chain bytes together into bigger numbers: add the low bytes, and the carry rides into the high bytes.

Subtraction is addition in disguise. Flipping every bit of a number and adding one gives its negative, and the "one" is supplied by the carry flag. That is why `SBC` is one line, and why 6502 programmers set carry before subtracting.

The `overflow` line asks: did two numbers of the same sign add up to a number of the other sign? If so the answer does not fit in a signed byte.

### Counting and shifting

```js
teach("INC", "modify", { zp: 0xE6, zpx: 0xF6, abs: 0xEE, abx: 0xFE }, value => noting((value + 1) & 0xFF));
teach("DEC", "modify", { zp: 0xC6, zpx: 0xD6, abs: 0xCE, abx: 0xDE }, value => noting((value - 1) & 0xFF));
teachSimple("INX", 0xE8, 2, () => { cpu.x = noting((cpu.x + 1) & 0xFF); });
teachSimple("INY", 0xC8, 2, () => { cpu.y = noting((cpu.y + 1) & 0xFF); });
teachSimple("DEX", 0xCA, 2, () => { cpu.x = noting((cpu.x - 1) & 0xFF); });
teachSimple("DEY", 0x88, 2, () => { cpu.y = noting((cpu.y - 1) & 0xFF); });

teach("ASL", "modify", fiveWays(0x00), value => { cpu.carry = value >= 0x80; return noting((value << 1) & 0xFF); });
teach("LSR", "modify", fiveWays(0x40), value => { cpu.carry = (value & 1) === 1; return noting(value >> 1); });
teach("ROL", "modify", fiveWays(0x20), value => {
  const carryIn = cpu.carry ? 1 : 0;
  cpu.carry = value >= 0x80;
  return noting(((value << 1) | carryIn) & 0xFF);
});
teach("ROR", "modify", fiveWays(0x60), value => {
  const carryIn = cpu.carry ? 0x80 : 0;
  cpu.carry = (value & 1) === 1;
  return noting((value >> 1) | carryIn);
});
```

A shift slides every bit one place over. The bit that falls off the end lands in the carry flag. The two *rotate* instructions also feed the old carry in at the other end, so a long number can be shifted one byte at a time.

### Going somewhere else

```js
teachSimple("JMP", 0x4C, 3, () => { cpu.pc = addressOf.abs(); });
teachSimple("JMP", 0x6C, 5, () => { cpu.pc = addressOf.ind(); });

teachSimple("JSR", 0x20, 6, () => {
  const target = addressOf.abs();
  const lastByteOfThisInstruction = (cpu.pc - 1) & 0xFFFF;
  push(lastByteOfThisInstruction >> 8);
  push(lastByteOfThisInstruction & 0xFF);
  cpu.pc = target;
});
teachSimple("RTS", 0x60, 6, () => { cpu.pc = ((pull() | (pull() << 8)) + 1) & 0xFFFF; });

teachSimple("BRK", 0x00, 7, () => { cpu.pc = (cpu.pc + 1) & 0xFFFF; interrupt(0xFFFE, true); });
teachSimple("RTI", 0x40, 6, () => { flagsFromByte(pull()); cpu.pc = pull() | (pull() << 8); lookUp(); });

teachBranch("BPL", 0x10, () => !cpu.negative);
teachBranch("BMI", 0x30, () => cpu.negative);
teachBranch("BVC", 0x50, () => !cpu.overflow);
teachBranch("BVS", 0x70, () => cpu.overflow);
teachBranch("BCC", 0x90, () => !cpu.carry);
teachBranch("BCS", 0xB0, () => cpu.carry);
teachBranch("BNE", 0xD0, () => !cpu.zero);
teachBranch("BEQ", 0xF0, () => cpu.zero);
```

`JSR` calls a subroutine: it saves where it was on the pile and jumps. `RTS` pulls that address back and continues. For reasons to do with how the chip's insides are timed, `JSR` saves the address of its own last byte, not of the next instruction, and `RTS` adds one to make up for it.

`RTI` ends an interrupt routine by undoing what `interrupt` did in §#interrupt. Its last act, `lookUp`, is not defined yet. It is the subject of "The last cycle of an instruction", and until then it can be read as *check whether another interrupt is already waiting*.

### Flags by hand

```js
teachSimple("CLC", 0x18, 2, () => { cpu.carry = false; });
teachSimple("SEC", 0x38, 2, () => { cpu.carry = true; });
teachSimple("CLI", 0x58, 2, () => { cpu.interruptsOff = false; });
teachSimple("SEI", 0x78, 2, () => { cpu.interruptsOff = true; });
teachSimple("CLV", 0xB8, 2, () => { cpu.overflow = false; });
teachSimple("CLD", 0xD8, 2, () => { cpu.decimal = false; });
teachSimple("SED", 0xF8, 2, () => { cpu.decimal = true; });
teachSimple("NOP", 0xEA, 2, () => {});
```

That is all fifty-six. The next chapter will add to the table, so we note down now which entries are the official ones. One later chapter wants to know.

```js
const wasOfficial = instructions.map(instruction => true);
```

## One step

Now the heartbeat. `step` runs exactly one instruction, moves `cpu.clock` forward by the number of clock ticks, or *cycles*, that it took, and reports that number.

Timing is not decoration. The picture chip runs alongside the processor at a fixed ratio of three to one, and games are written against that ratio. A game that waits "about a third of a line" before changing the scroll is counting cycles. If our instructions cost the wrong amount, the status bar tears.

The cost of an instruction follows from its kind and its mode. Fetching the opcode costs a cycle, each extra byte of address costs a cycle, each trip to memory costs a cycle, and modifying costs two more for the changing and the writing back.

```js
const cost = {
  read:   { imm: 2, zp: 3, zpx: 4, zpy: 4, abs: 4, abx: 4, aby: 4, izx: 6, izy: 5 },
  write:  {         zp: 3, zpx: 4, zpy: 4, abs: 4, abx: 5, aby: 5, izx: 6, izy: 6 },
  modify: { acc: 2, zp: 5, zpx: 6,         abs: 6, abx: 7 },
};
```

```js #step
function step() {
  const started = cpu.clock;
  if (cpu.stolenCycles > 0) { cpu.clock += cpu.stolenCycles; cpu.stolenCycles = 0; return cpu.clock - started; }
  if (cpu.nmiWaiting) { cpu.nmiWaiting = false; interrupt(0xFFFA, false); cpu.clock += 7; return 7; }
  if ((board.wantsInterrupt || soundWantsInterrupt()) && !cpu.interruptsOff) { interrupt(0xFFFE, false); cpu.clock += 7; return 7; }

  const instruction = instructions[next()];
  if (!instruction) { cpu.clock += 2; return 2; }   // nobody taught us this one: treat it as a pause
  const { kind, mode, run } = instruction;
  pageCrossed = false;

  if (kind === "read") {
    const address = addressOf[mode]();
    cpu.clock += cost.read[mode] + (pageCrossed ? 1 : 0) - 1;
    run(read(address));                             // the data arrives on the last cycle
    cpu.clock += 1;
  } else if (kind === "write") {
    const address = addressOf[mode]();
    cpu.clock += cost.write[mode] - 1;
    write(address, run());
    cpu.clock += 1;
  } else if (kind === "modify") {
    if (mode === "acc") { cpu.a = run(cpu.a); cpu.clock += 2; }
    else {
      const address = addressOf[mode]();
      cpu.clock += cost.modify[mode] - 2;
      const before = read(address);
      write(address, before);                       // the real chip writes the old value back first
      cpu.clock += 1;
      write(address, run(before));
      cpu.clock += 1;
    }
  } else if (kind === "branch") {
    const target = addressOf.rel();
    cpu.clock += 2;
    if (run()) {
      cpu.clock += (target & 0xFF00) === (cpu.pc & 0xFF00) ? 1 : 2;
      cpu.pc = target;
    }
  } else {
    run();
    cpu.clock += instruction.cycles;
  }
  return cpu.clock - started;
}
```

Before each instruction the processor settles two things. If other hardware has taken time from it, it sits that time out and does nothing else. Then it checks whether anyone wants its attention. The NMI cannot be refused. The IRQ can, by setting the `interruptsOff` flag, which is why that flag exists. Two things can ask for an IRQ: the cartridge's board, and the sound chip, whose turn comes in "The fifth voice".

That paragraph is true to within one cycle. The cycle turns out to matter, and "The last cycle of an instruction" comes back to this function for it.

The clock is moved in two parts on purpose. An instruction spends its first cycles reading its own bytes and working out an address, and touches memory only at the very end. So the clock is brought up to the last cycle *before* the read or the write happens. Whatever is on the other end of that address, a picture chip or a cartridge, can then look at `cpu.clock` and know to the cycle when it was touched. For most of the book nobody looks. In "Counting dots" it becomes the thing everything else hangs on.

The mode named `acc` is for shifts that work on the A register directly. It has no address, so it is handled on the spot.

A modify instruction writes twice: the untouched value, then the changed one. The first write is a side effect of how the chip shuffles data internally and is usually harmless. But one family of cartridges can tell the two writes apart, and some games count on it, so we keep it.

The 105 opcode bytes that are not official instructions do strange and occasionally useful things on a real chip. A handful of games use them. For the moment `step` treats them all as a two-cycle pause. The next chapter teaches it what they really do.

## The instructions nobody wrote down

An opcode is one byte, so there are 256 of them, and the last two chapters filled 151. The other 105 were never designed. But a chip cannot leave a blank: whatever byte arrives, the wires inside do *something*. What they do was not in the manual, was worked out by curious programmers within a few years, and has been relied on ever since. Puzznic uses one. So does the test cartridge this book is checked against.

They are not random, and the reason is the grid from §#grid. Look at the lowest two bits of an opcode. Every instruction made with `eightWays` ends in the bits `01`: that column of the grid is the *accumulator group*. Every instruction made with `fiveWays` ends in `10`: the *shift group*. No official instruction ends in `11`.

The chip decides what to do by matching the opcode against about 130 patterns, and to save space most patterns do not look at every bit. An opcode ending in `11` matches the patterns for `01` and the patterns for `10` at once. So the chip does both jobs, one after the other, with the same byte of memory.

| Row | Shift group does | Accumulator group does | Together |
|---|---|---|---|
| `$00` | `ASL`: shift left | `ORA`: or into A | `SLO` |
| `$20` | `ROL`: rotate left | `AND`: and into A | `RLA` |
| `$40` | `LSR`: shift right | `EOR`: flip bits of A | `SRE` |
| `$60` | `ROR`: rotate right | `ADC`: add to A | `RRA` |
| `$C0` | `DEC`: count down | `CMP`: compare with A | `DCP` |
| `$E0` | `INC`: count up | `SBC`: subtract from A | `ISC` |

The names on the right were made up later by the people who found them. Each is a modify instruction with a read instruction riding on its result, so we can build all six out of parts we already have.

```js #unofficial
function sevenWays(base) {
  return { izx: base + 0x03, zp: base + 0x07, abs: base + 0x0F,
           izy: base + 0x13, zpx: base + 0x17, aby: base + 0x1B, abx: base + 0x1F };
}
Object.assign(cost.modify, { aby: 7, izx: 8, izy: 8 });

function official(name) { return instructions.find(entry => entry && entry.name === name).run; }

function both(shiftName, accumulatorName) {
  const change = official(shiftName), use = official(accumulatorName);
  return value => { const changed = change(value); use(changed); return changed; };
}

teach("SLO", "modify", sevenWays(0x00), both("ASL", "ORA"));
teach("RLA", "modify", sevenWays(0x20), both("ROL", "AND"));
teach("SRE", "modify", sevenWays(0x40), both("LSR", "EOR"));
teach("RRA", "modify", sevenWays(0x60), both("ROR", "ADC"));
teach("DCP", "modify", sevenWays(0xC0), both("DEC", "CMP"));
teach("ISC", "modify", sevenWays(0xE0), both("INC", "SBC"));
```

The accumulator group brings its addressing modes along, so these can modify memory in three ways no official modify instruction can. They need a price, and the rule from "One step" still holds: two cycles more than a write in the same mode.

Two of them are useful enough that a programmer might want them on purpose. `DCP` counts a byte down and compares it with A in one instruction, which is a loop counter and its test. `ISC` is the same idea going up.

### The two rows in the middle

Rows `$80` and `$A0` hold the stores and the loads, and the same doubling happens there. In row `$A0` the chip loads A and loads X from the same byte. That is `LAX`, and it is the one unofficial instruction nobody would call a bug: Super Cars uses it to save a byte.

In row `$80` the chip tries to store A and store X at once. Both registers push their bits onto the same eight wires. Inside this chip a wire that anyone pulls to 0 reads as 0, so what gets stored is the bits that are 1 in both: A *and* X.

```js
teach("LAX", "read", { izx: 0xA3, zp: 0xA7, abs: 0xAF, izy: 0xB3, zpy: 0xB7, aby: 0xBF }, value => { cpu.a = cpu.x = noting(value); });
teach("SAX", "write", { izx: 0x83, zp: 0x87, abs: 0x8F, zpy: 0x97 }, () => cpu.a & cpu.x);
```

### Pauses of every length

Twenty-seven of the blanks do nothing at all, in several sizes. Some are one byte long, like the real `NOP`. The others go through the whole business of finding an address and reading from it, and then throw the byte away. Those are two or three bytes long and take as long as a load would.

```js
for (const opcode of [0x1A, 0x3A, 0x5A, 0x7A, 0xDA, 0xFA]) teachSimple("NOP", opcode, 2, () => {});

const pauses = {
  imm: [0x80, 0x82, 0x89, 0xC2, 0xE2],
  zp:  [0x04, 0x44, 0x64],
  zpx: [0x14, 0x34, 0x54, 0x74, 0xD4, 0xF4],
  abs: [0x0C],
  abx: [0x1C, 0x3C, 0x5C, 0x7C, 0xDC, 0xFC],
};
for (const mode in pauses)
  for (const opcode of pauses[mode]) teach("NOP", "read", { [mode]: opcode }, () => {});
```

We teach them as read instructions and the read really happens. That matters more than it looks. Reading `$2002` changes the picture chip, as "Reading back" will show, so a three-byte pause aimed at a mailbox is not a pause.

### Arithmetic with the next byte

Column `$0B` is the same doubling again, squeezed into the one mode where a modify instruction has nothing to modify: the data is the next byte of the program. What comes out is a set of small arithmetic tricks on A.

```js
teach("ANC", "read", { imm: 0x0B }, value => { cpu.a = noting(cpu.a & value); cpu.carry = cpu.negative; });
instructions[0x2B] = instructions[0x0B];

teach("ALR", "read", { imm: 0x4B }, value => { cpu.a = official("LSR")(cpu.a & value); });
teach("ARR", "read", { imm: 0x6B }, value => {
  cpu.a = noting(((cpu.a & value) >> 1) | (cpu.carry ? 0x80 : 0));
  cpu.carry = (cpu.a & 0x40) !== 0;
  cpu.overflow = (((cpu.a >> 6) ^ (cpu.a >> 5)) & 1) === 1;
});
teach("AXS", "read", { imm: 0xCB }, value => {
  const overlap = cpu.a & cpu.x;
  compare(overlap, value);
  cpu.x = (overlap - value) & 0xFF;
});
teach("LAX", "read", { imm: 0xAB }, value => { cpu.a = cpu.x = noting(value); });
teach("SBC", "read", { imm: 0xEB }, official("SBC"));
```

`ANC` is an `AND` that also copies the top bit of the answer into carry. `ALR` is an `AND` followed by a shift right. `ARR` is an `AND` followed by a rotate right, with the flags left in the state the adder's wiring happened to leave them. `AXS` subtracts from the overlap of A and X without borrowing, and is the only way to take more than one from X in a single instruction. The last line is a plain copy of `SBC` that turns up at a second address.

### The ones that depend on the weather

Seven of the blanks are unstable. Two circuits fight over the same wires, and which one wins depends on the temperature of the chip and on which factory made it. No sensible program uses them. They still take a definite amount of time, and for each there is an answer that most consoles give most of the time, so we teach them that.

Five of the seven try to store a register *and* the high byte of the address they are storing to. Wires at 0 win again, with one twist: what comes out is the register, and-ed with the high byte *plus one*. And when adding the index carries into the high byte, the fight spills onto the address wires too, and the byte lands on a page numbered by the value being stored.

```js
function teachTangle(name, opcode, mode, cycles, index, value) {
  teachSimple(name, opcode, cycles, () => {
    const address = addressOf[mode]();
    const highByte = ((address - index()) >> 8) & 0xFF;
    const stored = value() & (highByte + 1);
    write(pageCrossed ? (stored << 8) | (address & 0xFF) : address, stored);
  });
}
teachTangle("SHY", 0x9C, "abx", 5, () => cpu.x, () => cpu.y);
teachTangle("SHX", 0x9E, "aby", 5, () => cpu.y, () => cpu.x);
teachTangle("SHA", 0x9F, "aby", 5, () => cpu.y, () => cpu.a & cpu.x);
teachTangle("SHA", 0x93, "izy", 6, () => cpu.y, () => cpu.a & cpu.x);
teachTangle("TAS", 0x9B, "aby", 5, () => cpu.y, () => (cpu.sp = cpu.a & cpu.x));

teach("LAS", "read", { aby: 0xBB }, value => { cpu.a = cpu.x = cpu.sp = noting(value & cpu.sp); });
teach("XAA", "read", { imm: 0x8B }, value => { cpu.a = noting(cpu.x & value); });
```

### The twelve that stop the clock

That leaves twelve opcodes: the eight that end in 2 from `$02` to `$72`, and `$92`, `$B2`, `$D2` and `$F2`. These jam the chip. Its internal sequencer walks into a state with no way out, the address wires freeze, and nothing but the reset button brings it back. A game that reaches one has crashed.

We do not model the jam. `step` in §#step treats any byte it was not taught as a two-cycle pause and carries on, which is kinder than the hardware and makes no difference to a game that works.

Now the processor is finished. It can run any 6502 program ever written, including the ones that should not work. It just has nothing to look at yet.

## How pictures are stored

The NES cannot store a photograph. A full screen is 256 × 240 pixels, and the console does not have the memory to hold one. So the picture is built from parts, the way a mosaic is.

The part is the **tile**: a square of 8 × 8 pixels. Each pixel in a tile is a number from 0 to 3. A tile does not know what colours those numbers mean. That is decided later, which lets the same tile be a green bush in one place and a white cloud in another. (In Super Mario Bros. they really are the same tile.)

A number from 0 to 3 takes two bits. The cartridge stores a tile as sixteen bytes: first eight bytes holding the low bit of every pixel, one byte per row, then eight bytes holding the high bit.

```text
   low bits      high bits       pixels
   . # # . . . . .   . . . . . . . .    . 1 1 . . . . .
   # # # # . . . .   . . . # # . . .    1 1 1 3 2 . . .
   # # # # # . . .   . . # # # # . .    1 1 3 3 3 2 . .
```

The cartridge's picture memory holds 512 tiles: two sheets of 256. Usually one sheet is used for backgrounds and the other for sprites.

The picture chip has an address space of its own, entirely separate from the processor's:

| Address | What is there |
|---|---|
| `$0000`–`$1FFF` | The two sheets of tiles, in the cartridge |
| `$2000`–`$2FFF` | Four *tables* saying which tile goes where on screen |
| `$3F00`–`$3F1F` | The palette: 32 slots, each naming one of the console's 64 colours |

```js
const ppu = {
  control: 0, mask: 0, status: 0,
  camera: 0, nextCamera: 0, fineX: 0,
  halfWritten: false,
  readBehind: 0,
  spriteCursor: 0,
  tables: new Uint8Array(4096),
  palette: new Uint8Array(32),
  sprites: new Uint8Array(256),
};

function pictureRead(address) {
  address &= 0x3FFF;
  if (address < 0x2000) return board.ppuRead(address);
  if (address >= 0x3F00) return ppu.palette[paletteSlot(address)];
  const boardsAnswer = board.tableRead(address);
  return boardsAnswer === null ? ppu.tables[tableOffset(address)] : boardsAnswer;
}

function pictureWrite(address, value) {
  address &= 0x3FFF;
  if (address < 0x2000) board.ppuWrite(address, value);
  else if (address < 0x3F00) ppu.tables[tableOffset(address)] = value;
  else ppu.palette[paletteSlot(address)] = value & 0x3F;
}
```

### The four tables that are really two

A table is a grid of 32 × 30 tile numbers, one byte each, which is exactly one screen. After those 960 bytes come 64 more that choose colours; "How a scanline is drawn" gets to them.

The address space has room for four tables, arranged two by two. That gives a canvas of four screens for the game to scroll around on. But the console contains memory for only two. The cartridge's wiring decides how two real tables are stretched over four positions, and this is the `mirroring` we read from the file header.

- **Vertical** wiring: left and right are different, top and bottom are copies. Good for games that scroll sideways.
- **Horizontal** wiring: top and bottom are different, left and right are copies. Good for games that scroll up and down.

Clever boards can change the wiring while the game runs, or pin all four positions to one table, or bring their own memory and offer four real tables. The last case in the function below is for the cleverest: a board may give a list of four numbers, and then each position shows the table with that number.

One board goes further and answers some table reads itself. That is why `pictureRead` asks `board.tableRead` first and uses the console's tables only when the board says `null`. Every board but one says `null` every time.

```js
function tableOffset(address) {
  const position = (address >> 10) & 3;
  const wiring = board.mirroring;
  const table = wiring === "vertical" ? position & 1
              : wiring === "horizontal" ? position >> 1
              : wiring === "low" ? 0
              : wiring === "high" ? 1
              : wiring === "four" ? position
              : wiring[position];
  return table * 1024 + (address & 0x3FF);
}
```

### The palette

There are eight little palettes of four colours: four for backgrounds, four for sprites. Colour 0 of every palette means "transparent", so those slots are never really used. The chip's designers noticed and wired the unused sprite slots back onto the background ones.

```js
function paletteSlot(address) {
  const slot = address & 0x1F;
  return (slot & 0x13) === 0x10 ? slot & 0x0F : slot;
}
```

The 64 colours themselves were never specified as red, green and blue. The chip produces a television signal directly, and the colour you see depends on the television. This table is what an ordinary set makes of that signal. For now it is sixty-four numbers to be taken on trust. "Where the colours come from" works them out.

```js #television
const television = [
  0x666666, 0x002A88, 0x1412A7, 0x3B00A4, 0x5C007E, 0x6E0040, 0x6C0600, 0x561D00,
  0x333500, 0x0B4800, 0x005200, 0x004F08, 0x00404D, 0x000000, 0x000000, 0x000000,
  0xADADAD, 0x155FD9, 0x4240FF, 0x7527FE, 0xA01ACC, 0xB71E7B, 0xB53120, 0x994E00,
  0x6B6D00, 0x388700, 0x0C9300, 0x008F32, 0x007C8D, 0x000000, 0x000000, 0x000000,
  0xFFFEFF, 0x64B0FF, 0x9290FF, 0xC676FF, 0xF36AFF, 0xFE6ECC, 0xFE8170, 0xEA9E22,
  0xBCBE00, 0x88D800, 0x5CE430, 0x45E082, 0x48CDDE, 0x4F4F4F, 0x000000, 0x000000,
  0xFFFEFF, 0xC0DFFF, 0xD3D2FF, 0xE8C8FF, 0xFBC2FF, 0xFEC4EA, 0xFECCC5, 0xF7D8A5,
  0xE4E594, 0xCFEF96, 0xBDF4AB, 0xB3F3CC, 0xB5EBF2, 0xB8B8B8, 0x000000, 0x000000,
];

// The same colours, repacked the way a browser canvas wants them.
const colours = Uint32Array.from(television, rgb => 0xFF000000 | ((rgb & 0xFF) << 16) | (rgb & 0xFF00) | (rgb >> 16));
```

```js
const screen = new Uint32Array(256 * 240);
```

One small function turns a palette slot into a colour for the screen: look in the slot for a colour number, look that number up in the table.

```js #colour
function colourOf(slot) { return colours[ppu.palette[slot]]; }
```

## The eight mailboxes

The processor and the picture chip share nothing but eight addresses, `$2000` to `$2007`. Everything a game ever shows on screen was arranged by writing bytes to these.

| Address | Name | What it is for |
|---|---|---|
| `$2000` | control | Switches: which tile sheets to use, sprite height, whether to send the NMI |
| `$2001` | mask | Switches: show the background, show sprites |
| `$2002` | status | Read only: three bits of news from the chip |
| `$2003`, `$2004` | sprite cursor and data | A slow way to fill in the sprite list |
| `$2005` | scroll | Where the camera should be |
| `$2006` | address | Point at a place in picture memory |
| `$2007` | data | Read or write the byte at that place, and move along |

### The camera

The oddest thing about this chip is that it has one 15-bit register doing two jobs. When the game is filling in a table, the register is the address that `$2007` writes to. When the chip is drawing, the same register says which tile the electron beam is over. Setting the scroll position and setting a memory address are the same act.

This book calls that register the `camera`. Its bits are packed like this:

<figure>
<svg viewBox="0 0 680 110" role="img" aria-label="The 15 bits of the camera register: three bits for the row within a tile, two bits choosing one of the four tables, five bits for the tile row, five bits for the tile column.">
<rect class="d-box" x="40" y="30" width="120" height="40"/><text class="d-text" x="100" y="55" text-anchor="middle">y y y</text>
<rect class="d-box d-strong" x="160" y="30" width="80" height="40"/><text class="d-text" x="200" y="55" text-anchor="middle">N N</text>
<rect class="d-box" x="240" y="30" width="200" height="40"/><text class="d-text" x="340" y="55" text-anchor="middle">Y Y Y Y Y</text>
<rect class="d-box" x="440" y="30" width="200" height="40"/><text class="d-text" x="540" y="55" text-anchor="middle">X X X X X</text>
<text class="d-small" x="100" y="90" text-anchor="middle">row inside the tile</text><text class="d-small" x="200" y="90" text-anchor="middle">which table</text><text class="d-small" x="340" y="90" text-anchor="middle">tile row, 0–29</text><text class="d-small" x="540" y="90" text-anchor="middle">tile column, 0–31</text>
<text class="d-small" x="40" y="22">bit 14</text><text class="d-small" x="640" y="22" text-anchor="end">bit 0</text>
</svg>
<figcaption>One register is both a memory address and a position on the four-screen canvas. The column inside the tile does not fit and lives separately, as <code>fineX</code>.</figcaption>
</figure>

There is a second copy, `nextCamera`. Writes to the scroll and address mailboxes land there first. The chip copies from it into the real camera at set moments: the sideways part at the start of every line, the up-and-down part once per frame. That is why a game can change the horizontal scroll halfway down the screen and have it take effect on the very next line, and why it cannot easily do the same with the vertical scroll.

Both of those mailboxes need two writes to fill, because they carry more than a byte. `halfWritten` remembers whether we are waiting for the second.

```js
function writePictureChip(box, value) {
  catchUp();
  if (box === 0) {
    const turningOnNmi = (value & 0x80) && !(ppu.control & 0x80);
    if (turningOnNmi && (ppu.status & 0x80) && !blankIsEnding()) cpu.nmiWaiting = true;
    if (!(value & 0x80) && blankJustBegan()) cpu.nmiWaiting = false;
    ppu.control = value;
    ppu.nextCamera = (ppu.nextCamera & 0x73FF) | ((value & 3) << 10);
  }
  else if (box === 1) ppu.mask = value;
  else if (box === 3) ppu.spriteCursor = value;
  else if (box === 4) {
    ppu.sprites[ppu.spriteCursor] = value;
    ppu.spriteCursor = (ppu.spriteCursor + 1) & 0xFF;
  }
  else if (box === 5) {
    if (!ppu.halfWritten) {
      ppu.nextCamera = (ppu.nextCamera & 0x7FE0) | (value >> 3);
      ppu.fineX = value & 7;
    } else {
      ppu.nextCamera = (ppu.nextCamera & 0x0C1F) | ((value & 7) << 12) | ((value >> 3) << 5);
    }
    ppu.halfWritten = !ppu.halfWritten;
  }
  else if (box === 6) {
    if (!ppu.halfWritten) {
      ppu.nextCamera = (ppu.nextCamera & 0x00FF) | ((value & 0x3F) << 8);
    } else {
      ppu.nextCamera = (ppu.nextCamera & 0x7F00) | value;
      pointCamera(ppu.nextCamera);
    }
    ppu.halfWritten = !ppu.halfWritten;
  }
  else if (box === 7) {
    pictureWrite(ppu.camera, value);
    moveAlong();
  }
}

function moveAlong() {
  ppu.camera = (ppu.camera + (ppu.control & 0x04 ? 32 : 1)) & 0x7FFF;
  watchWire(ppu.camera);
}
```

The first line, `catchUp`, has nothing to do yet and can be read past. It matters in "Counting dots". The same goes for `watchWire` in `moveAlong`: it tells the cartridge where the camera is pointing, for a reason kept until "The address wire".

`pointCamera`, on the second write to box 6, copies the finished address into the camera. For now that is all there is to say. It is also in "Counting dots", because the copy takes care when the beam is in the middle of a line.

The two tests in box 0 that mention the blank are also ahead of their time. Switching the NMI on while the frame-finished flag is already up sends one at once, which is old news. The exceptions for a blank that is *just ending* or has *just begun* are races, and "The last cycle of an instruction" settles them, along with the `settleRace` that will turn up when the status byte is read.

A scroll value is a pixel position from 0 to 255. Its top five bits are a tile column or row and go into the camera. Its bottom three bits are a position inside a tile.

`moveAlong` steps by 1 to fill a table row by row, or by 32, the width of a table, to fill it column by column. Scrolling games draw the new strip of scenery at the edge of the screen as a column, so the choice matters.

### Reading back

```js #readBack
function readPictureChip(box) {
  catchUp(box === 7);
  if (box === 2) {
    settleRace();
    const news = ppu.status;
    ppu.status &= 0x7F;
    ppu.halfWritten = false;
    return news;
  }
  if (box === 4) return ppu.sprites[ppu.spriteCursor];
  if (box === 7) {
    const address = ppu.camera & 0x3FFF;
    const fromPalette = address >= 0x3F00;
    const value = fromPalette ? ppu.palette[paletteSlot(address)] : ppu.readBehind;
    ppu.readBehind = pictureRead(fromPalette ? address - 0x1000 : address);
    moveAlong();
    return value;
  }
  return 0;
}
```

The status byte carries three pieces of news in its top three bits: *the frame is finished* (bit 7), *sprite zero was hit* (bit 6), and *too many sprites on a line* (bit 5). Reading it clears the first, so the same news is not delivered twice, and also resets the two-write sequence, which is how games make sure they are starting a pair from the beginning.

Reading data is one step late. The chip hands over the byte it fetched *last* time and then fetches the one you asked for. Every game reads once, throws the result away, and reads again. Only the palette answers at once.

### The sprite list, in one gulp

A sprite is a tile that can sit anywhere on screen, independent of the grid. The chip keeps a list of 64, four bytes each. Filling 256 bytes through mailbox `$2004` one at a time would use most of the time a game has. So the console offers a shortcut: write a page number to `$4014`, and hardware copies 256 bytes from that page of memory straight into the list. The processor is frozen while it happens, for 513 cycles: time it will sit out before its next instruction. The copy can only start on an even cycle, so if it is asked for on an odd one it waits one more.

```js
function copySprites(page) {
  for (let i = 0; i < 256; i++) ppu.sprites[(ppu.spriteCursor + i) & 0xFF] = read((page << 8) | i);
  cpu.stolenCycles += 513 + (cpu.clock & 1);
}
```

Games keep the sprite list in ordinary memory, edit it there at leisure, and gulp it across once a frame.

## How a scanline is drawn

A television draws its picture as horizontal lines, top to bottom, each line left to right. The NES picture has 240 of them. The real chip decides each pixel at the instant the beam passes over it. We will cheat slightly and decide a whole line at once.

For one line, we fill in an array of 256 small numbers. Each number is a palette slot from 0 to 31, with 0 meaning "nothing here, show the backdrop colour".

```js
const line = new Uint8Array(256);
let zeroHitAt = -1;

function showingAnything() { return (ppu.mask & 0x18) !== 0; }
```

```js #line
function drawLine(y) {
  line.fill(0);
  zeroHitAt = -1;
  if (showingAnything()) {
    ppu.camera = (ppu.camera & 0x7BE0) | (ppu.nextCamera & 0x041F);     // start each line at the left
    if (ppu.mask & 0x08) drawBackground();
    if (!(ppu.mask & 0x02)) line.fill(0, 0, 8);                          // the game may hide the left 8 pixels
    drawSprites(y);
    moveCameraDown();
  }
  if (zeroHitAt >= 0) ppu.status |= 0x40;
  for (let x = 0; x < 256; x++) screen[y * 256 + x] = colourOf(line[x]);
}
```

`zeroHitAt` is a note the sprite code will leave for us, saying where on the line a certain thing happened. It gets the whole of the next chapter.

The mask `0x041F` picks out the sideways bits of the camera: the tile column and the left-or-right table bit. This is the copy from `nextCamera` promised in the last chapter.

### The background

The camera says which tile is under the left edge of the screen and how far down inside that tile we are. From there the recipe for each tile is:

1. Look in the table to find which tile goes here.
2. Look in the colour area of the table to find which of the four background palettes it uses.
3. Fetch the one row of the tile's pixels that this line passes through: one byte of low bits and one of high bits.
4. Lay down eight pixels.
5. Step the camera one tile to the right.

A line is 32 tiles wide, but if the screen is scrolled part-way through a tile, pieces of 33 are visible.

```js
function drawBackground() {
  let camera = ppu.camera;
  const rowInTile = (camera >> 12) & 7;
  const sheet = ppu.control & 0x10 ? 0x1000 : 0x0000;

  for (let column = 0; column < 33; column++) {
    const tile = pictureRead(0x2000 | (camera & 0x0FFF));
    const colourByte = pictureRead(0x23C0 | (camera & 0x0C00) | ((camera >> 4) & 0x38) | ((camera >> 2) & 0x07));
    const quarter = ((camera >> 4) & 4) | (camera & 2);
    const palette = (colourByte >> quarter) & 3;

    const lowBits = pictureRead(sheet + tile * 16 + rowInTile);
    const highBits = pictureRead(sheet + tile * 16 + rowInTile + 8);

    for (let bit = 7; bit >= 0; bit--) {
      const x = column * 8 + (7 - bit) - ppu.fineX;
      if (x < 0 || x > 255) continue;
      const pixel = ((lowBits >> bit) & 1) | (((highBits >> bit) & 1) << 1);
      if (pixel) line[x] = palette * 4 + pixel;
    }

    if ((camera & 0x1F) === 31) camera = (camera & ~0x1F) ^ 0x0400;      // off the right edge: on to the next table
    else camera++;
  }
}
```

The colour lookup is the fiddly part, and it explains a famous limitation. There was no room to give each tile its own palette. Instead the last 64 bytes of each table each cover a block of 4 × 4 tiles, and each byte holds four 2-bit palette numbers, one for each 2 × 2 quarter of the block. So colour on the NES changes in squares of 16 × 16 pixels. When you see an NES background where a patch of the wrong colour pokes out around an object, this is why.

When the camera steps off the right-hand edge of a table, it wraps to column 0 and flips the "which table" bit. With vertical mirroring that is a genuinely different table, and the game can scroll sideways forever by redrawing whichever table is off screen.

### Moving down

After a line is drawn the camera moves down one pixel. Usually that just adds one to the row-inside-the-tile bits. Every eighth line it moves to the next tile row, and after row 29 it wraps to the top and flips the other table bit.

```js
function moveCameraDown() {
  if ((ppu.camera & 0x7000) !== 0x7000) { ppu.camera += 0x1000; return; }
  ppu.camera &= ~0x7000;
  let row = (ppu.camera >> 5) & 31;
  if (row === 29) { row = 0; ppu.camera ^= 0x0800; }
  else if (row === 31) row = 0;
  else row++;
  ppu.camera = (ppu.camera & ~0x03E0) | (row << 5);
}
```

A table has 30 rows of tiles, numbered 0 to 29, but five bits can count to 31. If a game points the camera at row 30 or 31 it is looking at the colour bytes as though they were tiles. The chip plays along, and wraps at 31 without flipping tables. Games do this by accident, and the garbage it shows is part of how they are remembered.

## Why sprite zero matters

Each of the 64 sprites is four bytes:

| Byte | Meaning |
|---|---|
| 0 | Y position of the top edge, minus one |
| 1 | Which tile |
| 2 | Bits 0–1: palette. Bit 5: go behind the background. Bit 6: flip sideways. Bit 7: flip upside down |
| 3 | X position of the left edge |

To draw sprites on one line, we walk the list from sprite 0 to sprite 63 and keep the ones this line passes through. The hardware has room for only eight per line. The ninth and beyond are simply not drawn, which is the flicker you remember: games rotate which sprites lose, so that each is missing only some of the time.

```js #sprites
const taken = new Uint8Array(256);

function drawSprites(y) {
  taken.fill(0);
  const height = ppu.control & 0x20 ? 16 : 8;
  let found = 0;

  for (let n = 0; n < 64; n++) {
    let row = y - (ppu.sprites[n * 4] + 1);
    if (row < 0 || row >= height) continue;
    if (++found > 8) { ppu.status |= 0x20; break; }
    if (!(ppu.mask & 0x10)) continue;                   // sprites hidden: they are still counted, not drawn

    const tile = ppu.sprites[n * 4 + 1];
    const traits = ppu.sprites[n * 4 + 2];
    const left = ppu.sprites[n * 4 + 3];
    if (traits & 0x80) row = height - 1 - row;

    const address = height === 8
      ? (ppu.control & 0x08 ? 0x1000 : 0) + tile * 16 + row
      : (tile & 1) * 0x1000 + (tile & 0xFE) * 16 + (row < 8 ? row : row + 8);
    const lowBits = pictureRead(address);
    const highBits = pictureRead(address + 8);

    for (let column = 0; column < 8; column++) {
      const x = left + column;
      if (x > 255 || taken[x]) continue;
      if (x < 8 && !(ppu.mask & 0x04)) continue;
      const bit = traits & 0x40 ? column : 7 - column;
      const pixel = ((lowBits >> bit) & 1) | (((highBits >> bit) & 1) << 1);
      if (pixel === 0) continue;

      taken[x] = 1;
      const backgroundHere = line[x] !== 0;
      if (n === 0 && backgroundHere && x !== 255 && zeroHitAt < 0) zeroHitAt = x;        // sprite zero hit
      if (!backgroundHere || !(traits & 0x20)) line[x] = 16 + (traits & 3) * 4 + pixel;
    }
  }
}
```

Earlier sprites in the list win. The `taken` array marks pixels that some sprite has already claimed, so later ones cannot draw there. A sprite claims its pixel even if it is set to hide behind the background, which leads to an odd effect games exploit: a hidden early sprite can punch a hole in a visible later one.

Tall sprites, 8 × 16, are two tiles stacked. The tile number's lowest bit picks the sheet, and the bottom half comes from the following tile, sixteen bytes on.

### One line of code that games cannot live without

The line marked *sprite zero hit* is the reason this chapter has its title.

Think about Super Mario Bros. The top of the screen shows the score and the timer and stays still. Everything below it scrolls. But the chip has one scroll position for the whole picture. The only way to get a still bar above a moving world is to change the scroll position *while the picture is being drawn*, at the exact moment the beam passes from one into the other.

<figure>
<svg viewBox="0 0 680 230" role="img" aria-label="A screen split into a fixed status bar on top and a scrolling playfield below. Sprite zero sits at the bottom of the status bar, and the moment the beam reaches it the game changes the scroll.">
<rect class="d-box" x="40" y="20" width="300" height="190" rx="4"/>
<rect class="d-cart" x="40" y="20" width="300" height="44"/>
<text class="d-text" x="56" y="47">MARIO 000200  WORLD 1-1  TIME 372</text>
<line class="d-accent-line" x1="40" y1="64" x2="340" y2="64"/>
<circle class="d-accent" cx="152" cy="59" r="5"/>
<text class="d-small" x="190" y="140" text-anchor="middle">the playfield, drawn with the real scroll</text>
<line class="d-line" x1="157" y1="59" x2="380" y2="59"/>
<text class="d-text" x="388" y="52">sprite zero, parked on</text><text class="d-text" x="388" y="70">the bottom of a coin</text>
<text class="d-small" x="388" y="100">1. frame starts with scroll = 0</text>
<text class="d-small" x="388" y="120">2. game spins, watching bit 6 of $2002</text>
<text class="d-small" x="388" y="140">3. beam draws sprite zero over the coin</text>
<text class="d-small" x="388" y="160">4. bit 6 turns on</text>
<text class="d-small" x="388" y="180">5. game writes the real scroll</text>
</svg>
<figcaption>The picture chip has no way to tell the program where the beam is. Sprite zero is the workaround.</figcaption>
</figure>

The processor has no clock and cannot see the beam. What it does have is one bit, bit 6 of the status byte, which `drawLine` raises when that line of code has left its note. The chip raises it the first time a solid pixel of sprite number zero is drawn on top of a solid pixel of background. So the game hides sprite zero at a known spot on the last line of the status bar and goes round a tight loop reading `$2002` until the bit comes on. At that instant it knows where the beam is, and writes the scroll for the rest of the screen.

Leave that one line out and Super Mario Bros. waits forever on its title screen.

## Sixty times a second

The pieces are built. What is left is the schedule that plays them in order.

The chip counts 262 lines per frame, though only 240 are picture. Each line lasts 341 ticks of the chip's clock, called *dots*, and the processor gets one cycle for every three.

<figure>
<svg viewBox="0 0 680 190" role="img" aria-label="Timeline of one frame: lines 0 to 239 are drawn, line 240 is idle, lines 241 to 260 are the vertical blank where the game does its work, and line 261 prepares for the next frame.">
<rect class="d-box" x="40" y="40" width="440" height="50"/><text class="d-text" x="260" y="62" text-anchor="middle">lines 0–239: the picture</text><text class="d-small" x="260" y="80" text-anchor="middle">processor must not touch picture memory</text>
<rect class="d-box" x="480" y="40" width="14" height="50"/>
<rect class="d-box d-strong" x="494" y="40" width="130" height="50"/><text class="d-text" x="559" y="62" text-anchor="middle">241–260</text><text class="d-small" x="559" y="80" text-anchor="middle">vertical blank</text>
<rect class="d-cart" x="624" y="40" width="16" height="50"/>
<line class="d-accent-line" x1="494" y1="24" x2="494" y2="110"/><circle class="d-accent" cx="494" cy="24" r="4"/>
<text class="d-text" x="494" y="130" text-anchor="middle">NMI fires here</text>
<text class="d-small" x="494" y="148" text-anchor="middle">the game wakes, updates the picture,</text><text class="d-small" x="494" y="164" text-anchor="middle">then runs its logic for the next frame</text>
<text class="d-small" x="487" y="34" text-anchor="middle">240</text><text class="d-small" x="632" y="34" text-anchor="middle">261</text>
<text class="d-small" x="40" y="110">89,342 dots · 29,780⅔ processor cycles · 16.6 milliseconds</text>
</svg>
<figcaption>One frame. The game does all its drawing work in the short strong box on the right, while the beam is travelling back to the top of the tube.</figcaption>
</figure>

The stretch from line 241 to line 260 is the *vertical blank*. The beam is off, so it is the one time the game may write to picture memory without scrambling the image. The chip announces it two ways: it sets bit 7 of the status byte, and, if the game has asked for it, it fires the NMI.

First, a way to let the processor run for a measured stretch. It is given time in dots. If its last instruction ran past the end of its allowance, it starts the next stretch already in debt.

```js #pace
let dotsOwed = 0;

function runProcessor(dots) {
  dotsOwed += dots;
  while (dotsOwed > 0) {
    dotsOwed -= step() * 3;
    runSound();
  }
}
```

And then the frame itself. This function is the entire console, in time order.

```js #frame
function runFrame() {
  for (let y = 0; y < 240; y++) {
    drawLine(y);
    runProcessor(260);
    if (showingAnything()) board.endOfLine();
    runProcessor(81);
  }

  runProcessor(341);                                   // line 240: nothing happens

  ppu.status |= 0x80;                                  // line 241: the frame is finished
  if (ppu.control & 0x80) cpu.nmiWaiting = true;
  runProcessor(20 * 341);                              // the vertical blank

  ppu.status &= 0x1F;                                  // line 261: clear the news
  runProcessor(260);
  if (showingAnything()) {
    board.endOfLine();
    ppu.camera = (ppu.camera & 0x041F) | (ppu.nextCamera & 0x7BE0);    // point the camera back at the top
  }
  runProcessor(81);
}
```

Here is the trade this book makes, stated plainly. We draw line *y* in one go, *then* let the processor run for the time that line takes. So anything the processor changes during a line shows up on the next line. For a game that splits the screen with sprite zero, that is exactly right: it changes the scroll during one line and wants the new scroll on the following one. For the rare game that changes something in the middle of a line and wants the change halfway across, we are wrong by up to a line.

The little interruption at dot 260 of each line is for one kind of cartridge, which counts lines by spying on the picture chip. It gets its turn in "Bigger cartridges".

On the last line, the up-and-down half of the camera is copied from `nextCamera`. With that, the camera is back at the top of whatever the game wants to show, and the next frame begins.

## Eight buttons, one wire

A controller has eight buttons and the console reads them through a single data wire. Inside the controller is a shift register: a row of eight one-bit cells. When the game pulses the *latch* line, all eight buttons are photographed into the cells at once. After that, each read hands over the bit in the first cell and shuffles the rest along. Eight reads, eight buttons, always in the same order: A, B, Select, Start, Up, Down, Left, Right.

```js
const controllers = [{ held: 0, cells: 0 }, { held: 0, cells: 0 }];
const buttons = { a: 0x01, b: 0x02, select: 0x04, start: 0x08, up: 0x10, down: 0x20, left: 0x40, right: 0x80 };
let latchOpen = false;

function latchControllers(value) {
  latchOpen = (value & 1) === 1;
  if (latchOpen) for (const pad of controllers) pad.cells = pad.held;
}

function readController(which) {
  const pad = controllers[which];
  let bit = pad.held & 1;                              // while the latch is open, the first cell just follows button A
  if (!latchOpen) { bit = pad.cells & 1; pad.cells = (pad.cells >> 1) | 0x80; }
  return 0x40 | bit | (which === 1 ? readGun() : 0);
}

function hold(button, isDown, which = 0) {
  if (isDown) controllers[which].held |= buttons[button];
  else controllers[which].held &= ~buttons[button];
}
```

After the eighth read an official controller answers 1 forever, which is what the `| 0x80` feeds in. The `0x40` is electrical noise that happens to be reliable: nothing drives the upper wires during the read, so they still hold the top bits of the address, `$40`, from a moment earlier. At least one game checks for it.

While the latch is held open the cells keep being refilled, so a read sees button A as it is at that moment. That is the first line of `readController`.

`hold` is the door from the outside world into the machine. "Turning it on" connects your keyboard to it. The second port can also hold a light gun, which is what `readGun` is for, and that waits for "The light gun and a second player".

## Sound from four voices

The sound chip has five voices. This chapter builds four: two *pulse* voices that carry most melodies, a *triangle* voice that usually plays bass, and a *noise* voice for drums and explosions. The fifth plays recorded samples, works nothing like the others, and has the next chapter to itself.

Every voice works the same way underneath. A timer counts down. Each time it reaches zero it reloads from the voice's `period` and nudges a little sequencer forward one step. A long period means slow steps and a low note.

Every voice also carries a `length`: a countdown that silences the note when it runs out, so a game can start a sound and forget about it.

```js
const SAMPLE_RATE = 44100;
let processorHz = 1789773;
const samples = [];

function makeVoice() {
  return { on: false, length: 0, halt: false, period: 0, timer: 0, step: 0,
           constant: false, volume: 0, fade: 0, fadeTimer: 0, fadeRestart: false };
}

const pulses = [makeVoice(), makeVoice()];
const triangle = makeVoice();
const noise = makeVoice();

for (const pulse of pulses)
  Object.assign(pulse, { duty: 0, sweepOn: false, sweepPeriod: 0, sweepDown: false, sweepShift: 0, sweepTimer: 0, sweepRestart: false });
Object.assign(triangle, { hold: 0, holdReload: 0, holdRestart: false });
Object.assign(noise, { shifter: 1, short: false, period: 4 });

const noteLengths = [10, 254, 20, 2, 40, 4, 80, 6, 160, 8, 60, 10, 14, 12, 26, 14,
                     12, 16, 24, 18, 48, 20, 96, 22, 192, 24, 72, 26, 16, 28, 32, 30];
const noisePeriods = [4, 8, 16, 32, 64, 96, 128, 160, 202, 254, 380, 508, 762, 1016, 2034, 4068];
```

### The shapes

A pulse voice is a square wave: fully on, then fully off. Its sequencer has eight steps, and the `duty` setting picks how many of the eight are on. An even split sounds hollow, like a clarinet. A lopsided one sounds thin and reedy.

The triangle voice walks down a 32-step staircase and back up. It has no volume control at all; it is either playing or not.

The noise voice makes its hiss from a 15-bit shift register that feeds two of its own bits back into itself, which produces a sequence that sounds random and repeats only after 32,767 steps. In `short` mode it taps a different bit and the sequence repeats after 93 steps, which sounds like a metallic buzz.

```js
const dutyShapes = [
  [0, 1, 0, 0, 0, 0, 0, 0],
  [0, 1, 1, 0, 0, 0, 0, 0],
  [0, 1, 1, 1, 1, 0, 0, 0],
  [1, 0, 0, 1, 1, 1, 1, 1],
];
const triangleShape = Array.from({ length: 32 }, (_, i) => (i < 16 ? 15 - i : i - 16));

function loudness(voice) { return voice.constant ? voice.volume : voice.fade; }

function sweepTarget(pulse) {
  const change = pulse.period >> pulse.sweepShift;
  if (!pulse.sweepDown) return pulse.period + change;
  return Math.max(0, pulse.period - change - (pulse === pulses[0] ? 1 : 0));
}
```

```js #mix
function mix() {
  let square = 0;
  for (const pulse of pulses) {
    const audible = pulse.length > 0 && pulse.period >= 8 && sweepTarget(pulse) <= 0x7FF;
    if (audible && dutyShapes[pulse.duty][pulse.step]) square += loudness(pulse);
  }
  const hiss = noise.length > 0 && !(noise.shifter & 1) ? loudness(noise) : 0;
  return 0.00752 * square + 0.00851 * triangleShape[triangle.step] + 0.00494 * hiss + 0.00335 * sampler.level + board.voice();
}
```

The numbers in the last line are how loud each kind of voice is at the console's output jack. The triangle is the loudest per step, which is why NES bass lines carry so well. The last two terms are waiting for their chapters: the fifth voice, `sampler`, and whatever sound the cartridge makes for itself, which for nearly every cartridge is none.

The `pulses[0]` test is a real wart. When sweeping downward, the first pulse voice subtracts one more than the second, because the two were built with slightly different adders. Composers who play both voices in unison and bend them get a faint beating from it.

### The registers

Each voice has four mailboxes. The pattern is the same for all of them: the first sets loudness, the third and fourth set the period, and writing the fourth also strikes the note.

```js
function writeSoundChip(address, value) {
  runSound();
  const part = address & 3;

  if (address < 0x4008) {
    const pulse = pulses[(address >> 2) & 1];
    if (part === 0) { pulse.duty = value >> 6; setLoudness(pulse, value); }
    if (part === 1) {
      pulse.sweepOn = (value & 0x80) !== 0;
      pulse.sweepPeriod = (value >> 4) & 7;
      pulse.sweepDown = (value & 0x08) !== 0;
      pulse.sweepShift = value & 7;
      pulse.sweepRestart = true;
    }
    if (part === 2) pulse.period = (pulse.period & 0x700) | value;
    if (part === 3) { pulse.period = (pulse.period & 0x0FF) | ((value & 7) << 8); pulse.step = 0; strike(pulse, value); }
  }
  else if (address < 0x400C) {
    if (part === 0) { triangle.halt = (value & 0x80) !== 0; triangle.holdReload = value & 0x7F; }
    if (part === 2) triangle.period = (triangle.period & 0x700) | value;
    if (part === 3) { triangle.period = (triangle.period & 0x0FF) | ((value & 7) << 8); strike(triangle, value); triangle.holdRestart = true; }
  }
  else if (address < 0x4010) {
    if (part === 0) setLoudness(noise, value);
    if (part === 2) { noise.short = (value & 0x80) !== 0; noise.period = noisePeriods[value & 15]; }
    if (part === 3) strike(noise, value);
  }
  else if (address < 0x4014) writeSampler(part, value);
  else if (address === 0x4015) {
    [pulses[0], pulses[1], triangle, noise].forEach((voice, n) => {
      voice.on = (value & (1 << n)) !== 0;
      if (!voice.on) voice.length = 0;
    });
    switchSampler((value & 0x10) !== 0);
  }
  else if (address === 0x4017) {
    fiveBeats = (value & 0x80) !== 0;
    metronomeIsQuiet = (value & 0x40) !== 0;
    if (metronomeIsQuiet) metronomeInterrupt = false;
    beat = 0;
    beatTimer = evenCycle ? -3 : -4;                    // the chip takes a moment to notice
    if (fiveBeats) { quarterBeat(); halfBeat(); }
  }
}

function setLoudness(voice, value) {
  voice.halt = (value & 0x20) !== 0;
  voice.constant = (value & 0x10) !== 0;
  voice.volume = value & 0x0F;
}

function strike(voice, value) {
  if (voice.on) voice.length = noteLengths[value >> 3];
  voice.fadeRestart = true;
}

function readSoundStatus() {
  runSound();
  const news = (pulses[0].length ? 1 : 0) | (pulses[1].length ? 2 : 0) | (triangle.length ? 4 : 0) | (noise.length ? 8 : 0)
             | (sampler.left ? 0x10 : 0) | (metronomeInterrupt ? 0x40 : 0) | (sampler.interrupt ? 0x80 : 0);
  metronomeInterrupt = false;
  return news;
}
```

Reading `$4015` says which voices still have a note sounding, one bit each. The top two bits are the chip's two reasons for interrupting the processor. One belongs to the metronome, below, and reading the byte clears it. The other belongs to the fifth voice.

### The metronome

Notes on the NES fade, bend and stop on their own, without the game doing anything. A metronome inside the chip ticks about 240 times a second. On every tick, volumes fade. On every second tick, note lengths count down and pitches sweep.

The ticks are not quite evenly spaced. `beatTimes` lists the cycle on which each one falls, counted from the start of the bar, and a bar of four beats is 29,830 cycles long: a whisker more than one frame of picture.

```js
const beatTimes = [7457, 14913, 22371, 29829, 37281];
let beat = 0, beatTimer = 0, fiveBeats = false;
let metronomeInterrupt = false, metronomeIsQuiet = false;

function quarterBeat() {
  for (const voice of [pulses[0], pulses[1], noise]) {
    if (voice.fadeRestart) { voice.fadeRestart = false; voice.fade = 15; voice.fadeTimer = voice.volume; }
    else if (voice.fadeTimer > 0) voice.fadeTimer--;
    else {
      voice.fadeTimer = voice.volume;
      if (voice.fade > 0) voice.fade--;
      else if (voice.halt) voice.fade = 15;
    }
  }
  if (triangle.holdRestart) triangle.hold = triangle.holdReload;
  else if (triangle.hold > 0) triangle.hold--;
  if (!triangle.halt) triangle.holdRestart = false;
}

function halfBeat() {
  for (const voice of [pulses[0], pulses[1], triangle, noise])
    if (voice.length > 0 && !voice.halt) voice.length--;

  for (const pulse of pulses) {
    const target = sweepTarget(pulse);
    if (pulse.sweepTimer === 0 && pulse.sweepOn && pulse.sweepShift > 0 && pulse.period >= 8 && target <= 0x7FF)
      pulse.period = target;
    if (pulse.sweepTimer === 0 || pulse.sweepRestart) { pulse.sweepTimer = pulse.sweepPeriod; pulse.sweepRestart = false; }
    else pulse.sweepTimer--;
  }
}

function tickMetronome() {
  const now = beat;
  beat = (beat + 1) % (fiveBeats ? 5 : 4);
  if (fiveBeats && now === 3) return;                   // the five-beat pattern has one silent beat
  quarterBeat();
  if (now === 1 || now === (fiveBeats ? 4 : 3)) halfBeat();
}
```

At the end of every four-beat bar the metronome can also interrupt the processor, about sixty times a second. That is the line in `runSound`, below, that watches for the cycle before the fourth beat. It was meant as a spare timer for games that keep the picture chip's NMI turned off. Hardly any game wants it, and it is on when the console powers up, so the first thing most games do with the sound chip is write `$40` to `$4017` to make it quiet.

When a voice is not set to constant volume, its `volume` number is reused as the *speed* of the fade. A jump sound in a platform game is a pulse note with a fast fade and an upward sweep, set up with four writes and then left alone.

The triangle has no fade, so it has a second, finer countdown called `hold` to give short notes.

### Turning cycles into sound

The chip changes its output up to 1.79 million times a second. A sound card wants 44,100 numbers a second. For every processor cycle we advance the timers, look at what the mixed output is, and add it to a running total. About every 40 cycles we push the average into `samples`. Averaging, instead of just peeking once every 40 cycles, is what keeps high notes from turning into a harsh whine.

```js
let soundDone = 0, sampleClock = 0, sampleSum = 0, sampleCount = 0, evenCycle = false;

function runSound(behind = 0) {
  for (; soundDone < cpu.clock - behind; soundDone++) {
    board.everyCycle();
    evenCycle = !evenCycle;
    if (evenCycle) {
      for (const pulse of pulses)
        if (--pulse.timer < 0) { pulse.timer = pulse.period; pulse.step = (pulse.step + 1) & 7; }
    }
    if (--triangle.timer < 0) {
      triangle.timer = triangle.period;
      if (triangle.length > 0 && triangle.hold > 0 && triangle.period > 1) triangle.step = (triangle.step + 1) & 31;
    }
    if (--noise.timer < 0) {
      noise.timer = noise.period;
      const feedback = (noise.shifter ^ (noise.shifter >> (noise.short ? 6 : 1))) & 1;
      noise.shifter = (noise.shifter >> 1) | (feedback << 14);
    }
    if (++beatTimer === beatTimes[beat]) tickMetronome();
    if (beatTimer >= beatTimes[3] - 1 && !fiveBeats && !metronomeIsQuiet) metronomeInterrupt = true;
    if (beatTimer > beatTimes[fiveBeats ? 4 : 3]) beatTimer = 0;
    if (--sampler.timer < 0) clockSampler();

    sampleSum += mix();
    sampleCount++;
    sampleClock += SAMPLE_RATE;
    if (sampleClock >= processorHz) {
      sampleClock -= processorHz;
      samples.push(sampleSum / sampleCount);
      sampleSum = sampleCount = 0;
    }
  }
}
```

The pulse timers tick on every other cycle and the others on every cycle. That is how the hardware is built, and it is why a triangle note sounds an octave below a pulse note with the same period.

`runSound` is not told how many cycles to run. It keeps its own count, `soundDone`, and runs until that count meets the processor's clock. So it can be called at any time, as often as anyone likes, and it does only the work that is owed. That is why `writeSoundChip` and the read of `$4015` begin by calling it: a write must land on the cycle it was made, with everything before it already played. The `behind` lets a caller ask for the chip as it stood a cycle or two ago, and has one user, in "The last cycle of an instruction".

The first line of the loop gives the cartridge its turn on every cycle. Most do nothing with it. "Sound on the cartridge" has three that do.

## The fifth voice

The four voices so far are synthesisers: each makes its sound from a counter and a few settings. The fifth is a tape recorder. It plays back sound that was recorded from the real world and stored in the cartridge. The kick drum in Super Mario Bros. 3 is one. So is the voice that announces "Double Dribble!".

A recording is normally a list of numbers, each one the height of the sound wave at one instant. The NES could not afford that: a second of sound would fill a cartridge. So the fifth voice stores only whether the wave went *up or down* since the instant before. One bit per step. A 1 means up by two, a 0 means down by two, and the height is kept between 0 and 127. This is called *delta modulation*, and it is why NES samples sound the way they do. A wave that climbs faster than two per step cannot be followed, so everything comes out soft-edged and a little muffled.

```js
const sampler = {
  level: 0,                                    // the height of the wave right now, 0 to 127
  period: 428, timer: 0,
  startAddress: 0xC000, startLength: 1,        // where the recording is, and how many bytes
  address: 0xC000, left: 0,                    // where we are in it, and how many bytes are left
  nextByte: 0, hasByte: false,                 // one byte, fetched ahead of time
  bits: 0, bitsLeft: 8, silent: true,          // the byte being played, a bit at a time
  loops: false, interrupts: false, interrupt: false,
};

const samplerPeriods = [428, 380, 340, 320, 286, 254, 226, 214, 190, 160, 142, 128, 106, 84, 72, 54];
```

It has sixteen speeds. The slowest plays 4,182 bits a second and the fastest 33,144. The sixteen were chosen to land on musical notes, so that one recording of a bass guitar can be played at different pitches.

### The mailboxes

```js
function writeSampler(part, value) {
  if (part === 0) {
    sampler.interrupts = (value & 0x80) !== 0;
    sampler.loops = (value & 0x40) !== 0;
    sampler.period = samplerPeriods[value & 15];
    if (!sampler.interrupts) sampler.interrupt = false;
  }
  if (part === 1) sampler.level = value & 0x7F;
  if (part === 2) sampler.startAddress = 0xC000 + value * 64;
  if (part === 3) sampler.startLength = value * 16 + 1;
}

function switchSampler(on) {
  sampler.interrupt = false;
  if (!on) sampler.left = 0;
  else if (sampler.left === 0) { sampler.address = sampler.startAddress; sampler.left = sampler.startLength; }
  fetchSample();
}
```

The third and fourth mailboxes say where the recording is. It must be in the top half of the cartridge's program, from `$C000` up, and it can be at most 4,081 bytes: about a second at the fastest speed. Switching the voice on through `$4015` starts it from the beginning, unless it is already playing.

The second mailbox is the surprising one. It sets the height of the wave directly, and the speaker moves at once. A game that writes to it thousands of times a second is playing a recording by hand, at any quality it has the processor time for. That is how a few late games play speech that sounds far too clear for this machine.

### Playing a byte

Each time its timer runs out, the voice plays one bit: up or down. After eight bits it needs another byte.

```js
function clockSampler() {
  sampler.timer = sampler.period - 1;

  if (!sampler.silent) {
    if (sampler.bits & 1) { if (sampler.level <= 125) sampler.level += 2; }
    else if (sampler.level >= 2) sampler.level -= 2;
  }
  sampler.bits >>= 1;

  if (--sampler.bitsLeft > 0) return;
  sampler.bitsLeft = 8;
  sampler.silent = !sampler.hasByte;
  sampler.bits = sampler.nextByte;
  sampler.hasByte = false;
  fetchSample();
}
```

If a step would take the height outside 0 to 127 it is skipped, not clipped. If no byte is waiting when one is needed, the voice goes silent for eight bits and holds its height where it was.

### Reaching into the cartridge

Here is the strange part. Every other voice is fed by the program, a byte at a time, through mailboxes. This one feeds itself. When it wants the next byte of the recording, the sound chip takes over the processor's address wires, reads the cartridge on its own, and gives the wires back. The processor is stopped while it happens, for about four cycles, and does not know.

```js
function fetchSample() {
  if (sampler.hasByte || sampler.left === 0) return;
  cpu.stolenCycles += 4;
  sampler.nextByte = read(sampler.address);
  sampler.hasByte = true;
  sampler.address = sampler.address === 0xFFFF ? 0x8000 : sampler.address + 1;

  if (--sampler.left > 0) return;
  if (sampler.loops) { sampler.address = sampler.startAddress; sampler.left = sampler.startLength; }
  else if (sampler.interrupts) sampler.interrupt = true;
}
```

Those stolen cycles are the price of a drum sample. A game that has counted its cycles to split the screen at an exact dot finds that its count is wrong by four here and there whenever a sample is playing, and this is the reason so few games do both at once.

When the recording runs out the voice can start it again, which turns a short recording into a steady tone, or it can interrupt the processor to say it has finished. Some games use that interrupt for something else entirely. They start a silent one-byte recording at a chosen speed and wait: it is a timer that costs nothing and has nothing to do with sound.

```js
function soundWantsInterrupt() { return metronomeInterrupt || sampler.interrupt; }
```

This is the function `step` asks in §#step before every instruction, and the one `lookUp` will ask later.

### The output is not a straight line

`mix` in §#mix added the voices up, each with a fixed weight. The real chip does not add. The two pulse voices share one output pin, and the triangle, the noise and the fifth voice share another. Each pin is a handful of resistors of different sizes all pulling on one wire, and the harder the wire is already being pulled, the less one more voice moves it. Loudness on this chip is a curve.

The two formulas below describe the two curves. They were fitted to measurements of real consoles, and emulators have used them ever since.

```js replaces #mix
function mix() {
  let square = 0;
  for (const pulse of pulses) {
    const audible = pulse.length > 0 && pulse.period >= 8 && sweepTarget(pulse) <= 0x7FF;
    if (audible && dutyShapes[pulse.duty][pulse.step]) square += loudness(pulse);
  }
  const hiss = noise.length > 0 && !(noise.shifter & 1) ? loudness(noise) : 0;
  const others = triangleShape[triangle.step] / 8227 + hiss / 12241 + sampler.level / 22638;

  return (square ? 95.88 / (8128 / square + 100) : 0)
       + (others ? 159.79 / (1 / others + 100) : 0)
       + board.voice();
}
```

The curve for the pulse voices is gentle and hard to hear. The other one is not, because the fifth voice's height goes all the way to 127 and sits on the same wire as the triangle and the noise. A game that parks the height near the top makes its own bass and drums quieter, and a game that plays a loud sample squeezes them for as long as the sample lasts. Composers knew, and some set the height on purpose to balance a tune.

The last term is a cartridge's own sound, for the few cartridges that make any. It joins further down the wire and is simply added. "Sound on the cartridge" builds two.

## Bigger cartridges

The processor can see 32K of program. Super Mario Bros. 3 has 256K. The difference is made up by circuitry on the cartridge that slides the windows from §#board around on command.

A game commands its board by writing to ROM. The write cannot change the ROM, but the board is listening. Each family of boards understands the writes differently, and each of the functions below teaches a plain board one family's rules. Together with board 0, these four cover most of the games ever released for the console.

### Board 2: swap half the program

The simplest scheme. The upper 16K of program is pinned to the end of the ROM, and holds the code that must always be reachable. The lower 16K shows whichever bank the game last asked for. Mega Man, Castlevania and Contra work this way.

```js
boards[2] = function (board) {
  board.showProgram(2, -2);
  board.showProgram(3, -1);
  board.command = (address, value) => {
    board.showProgram(0, value * 2);
    board.showProgram(1, value * 2 + 1);
  };
};
```

### Board 3: swap all the pictures

The program is fixed; the entire 8K of pictures is swapped at once. It gives a small game a different set of tiles for each level.

```js
boards[3] = function (board) {
  board.command = (address, value) => {
    for (let window = 0; window < 8; window++) board.showPictures(window, value * 8 + window);
  };
};
```

### Board 1: one bit at a time

This board has four settings registers of five bits each, but to save pins on the chip it accepts only one bit per write. The game writes five times; on the fifth, the collected bits drop into whichever register the last address selected. A write with the top bit set clears the collector and starts over.

The four registers choose the table wiring, how the windows are grouped, and which banks they show. The Legend of Zelda and Metroid use it.

```js
boards[1] = function (board) {
  let settings = [0x0C, 0, 0, 0];            // layout, pictures A, pictures B, program
  let collected = 0, count = 0, lastWrite = -1;

  function apply() {
    const [layout, picturesA, picturesB, program] = settings;
    board.mirroring = ["low", "high", "vertical", "horizontal"][layout & 3];

    const style = (layout >> 2) & 3;
    const lower = style === 2 ? 0 : style === 3 ? program & 0x0F : program & 0x0E;
    const upper = style === 2 ? program & 0x0F : style === 3 ? -1 : (program & 0x0E) | 1;
    board.showProgram(0, lower * 2);
    board.showProgram(1, lower * 2 + 1);
    board.showProgram(2, upper * 2);
    board.showProgram(3, upper * 2 + 1);

    const separateHalves = (layout & 0x10) !== 0;
    for (let window = 0; window < 4; window++) {
      board.showPictures(window, (separateHalves ? picturesA : picturesA & 0x1E) * 4 + window);
      board.showPictures(window + 4, separateHalves ? picturesB * 4 + window : (picturesA & 0x1E) * 4 + 4 + window);
    }
  }

  board.command = (address, value) => {
    const tooSoon = cpu.clock - lastWrite < 2;
    lastWrite = cpu.clock;
    if (tooSoon) return;

    if (value & 0x80) { collected = 0; count = 0; settings[0] |= 0x0C; }
    else {
      collected |= (value & 1) << count;
      if (++count < 5) return;
      settings[(address >> 13) & 3] = collected;
      collected = 0;
      count = 0;
    }
    apply();
  };
  board.freeze = () => [settings, collected, count, lastWrite];
  board.thaw = frozen => { [settings, collected, count, lastWrite] = frozen; };
  apply();
};
```

Here is where the double write from "One step" earns its keep. A common way to reset this board is `INC` on a ROM byte that holds `$FF`. The processor writes back the old `$FF`, top bit set, and the board resets. One cycle later it writes the new value, `$00`, and the real board ignores it because it arrived too soon after the first. We do the same by ignoring a write that arrives one cycle after the one before.

### Board 4: a cartridge that counts lines

The most capable of the common boards. Super Mario Bros. 3 and Kirby's Adventure use it. It has eight bank registers, set in two steps: write to an even address to choose a register, then to the next odd address to give it a value. Two bits of the choosing byte rearrange which windows the registers control.

Its special trick is a counter. The game loads it with a number, and the board counts down once per line of picture. At zero it raises the processor's interrupt line. That gives a game what sprite zero could give only once per frame and only by burning processor time: a tap on the shoulder at any line it chooses. A status bar at the *bottom* of the screen, as in Super Mario Bros. 3, is done this way.

```js
boards[4] = function (board) {
  let bank = [0, 2, 4, 5, 6, 7, 0, 1];
  let choice = 0, countFrom = 0, counter = 0, restart = false, armed = false;

  function apply() {
    const flip = choice & 0x80 ? 4 : 0;
    board.showPictures(0 ^ flip, bank[0] & 0xFE);
    board.showPictures(1 ^ flip, bank[0] | 1);
    board.showPictures(2 ^ flip, bank[1] & 0xFE);
    board.showPictures(3 ^ flip, bank[1] | 1);
    for (let n = 0; n < 4; n++) board.showPictures((4 + n) ^ flip, bank[2 + n]);

    const swapped = (choice & 0x40) !== 0;
    board.showProgram(swapped ? 2 : 0, bank[6]);
    board.showProgram(1, bank[7]);
    board.showProgram(swapped ? 0 : 2, -2);
    board.showProgram(3, -1);
  }

  board.command = (address, value) => {
    const register = address & 0xE001;
    if (register === 0x8000) choice = value;
    else if (register === 0x8001) bank[choice & 7] = value;
    else if (register === 0xA000) { if (board.mirroring !== "four") board.mirroring = value & 1 ? "horizontal" : "vertical"; }
    else if (register === 0xC000) countFrom = value;
    else if (register === 0xC001) restart = true;
    else if (register === 0xE000) { armed = false; board.wantsInterrupt = false; }
    else if (register === 0xE001) armed = true;
    apply();
  };

  board.endOfLine = () => {
    if (counter === 0 || restart) { counter = countFrom; restart = false; }
    else counter--;
    if (counter === 0 && armed) board.wantsInterrupt = true;
  };

  board.freeze = () => [bank, choice, countFrom, counter, restart, armed];
  board.thaw = frozen => { [bank, choice, countFrom, counter, restart, armed] = frozen; };
  apply();
};
```

The real board does not know what a line is. It watches one address wire of the picture chip, which happens to twitch once per line when the chip moves from fetching background tiles to fetching sprite tiles, around dot 260. That is the reason `runFrame` in §#frame stops at dot 260 to call `endOfLine`.

## Counting dots

"Sixty times a second" made a trade and said so. We draw a whole line, then let the processor run for as long as that line takes. Anything the processor does during a line shows up on the next one, and anything it asks about the line in progress gets an answer that is up to 341 dots stale.

Most games never notice, because most games only talk to the picture chip while the beam is off. But some do notice.

- A game that waits for sprite zero and then counts cycles is measuring from the wrong starting point. We raise the bit at the start of the line. The real chip raises it at the dot where the sprite is.
- A game that changes the scroll or the colours half-way along a line, to bend the picture or to hide a seam, has its change held until the line below.
- A game that reads the status byte in a tight loop to find the first instant of the vertical blank gets an answer that is early or late by most of a line.

The honest fix is to do what the chip does: a little work on every dot, 89,342 times a frame, with the processor's cycles threaded between them. That is how exact emulators are built, and it would mean throwing away the last three chapters.

There is a cheaper way, and it rests on one observation. The picture chip is a machine that nobody can see into. The only ways to learn anything about it are to read one of its mailboxes or to look at the finished frame. So it does not matter *when* we do the chip's work, as long as we are caught up at the moments someone looks. We let the processor run ahead, and whenever it is about to touch a mailbox we first bring the chip forward to that exact dot. `step` has been keeping `cpu.clock` right to the cycle since §#step for this reason.

### The beam

The chip's place in time is the position of the beam: which line, and which of the 341 dots along it.

```js
const beam = { y: 0, dot: 0, dotsDone: 0 };
let linesPerFrame = 262, dotsPerCycle = 3;
let lineIsStale = true, frameIsDone = false, frameIsOdd = false, skipsADot = true;
```

`dotsDone` counts every dot since power-on, the way `cpu.clock` counts every cycle. Comparing the two says how far behind the chip is. The second line holds two numbers that have been written as plain digits until now. They get names because "Fifty hertz" will change them. The third line is four switches. The first two are used in this chapter. The other two are about a missing dot, and wait for "The last cycle of an instruction".

### A line in two halves

`drawLine` in §#line did three jobs. It worked out what the line looks like, it moved the camera, and it put the pixels on the screen. Now the three happen at different times, so they come apart.

Working out the line is the same code as before. We still compose all 256 pixels in one go, with the same `drawBackground` and `drawSprites`.

Putting pixels on the screen happens one dot at a time. `showDot` reveals one pixel of the composed line. It is also where sprite zero is finally on time: `drawSprites` left a note saying where on the line the hit is, and the bit is raised when the beam gets there.

```js replaces #line
function composeLine(y) {
  line.fill(0);
  zeroHitAt = -1;
  if (!showingAnything()) return;
  if (ppu.mask & 0x08) drawBackground();
  if (!(ppu.mask & 0x02)) line.fill(0, 0, 8);
  drawSprites(y);
}

function showDot(x, y) {
  if (lineIsStale) { composeLine(y); lineIsStale = false; }
  screen[y * 256 + x] = colourOf(line[x]);
  record(x, y, line[x]);
  if (x === zeroHitAt) ppu.status |= 0x40;
}
```

`record` keeps a second copy of each dot in another form, for "What the television does to it", and can be ignored until then.

`lineIsStale` is the trick that buys back changes in the middle of a line. A line is composed when its first dot is shown. If the processor touches a mailbox while the beam is part-way across, the composed line may no longer be what the chip would draw, so it is marked stale and composed again before the next dot. The pixels already on the screen stay as they were. The pixels still to come are taken from the new version. A game that switches the background off at dot 128 gets half a line of background.

Composing a line twice sounds wasteful, and would be if it happened often. It happens only when a game writes to the picture chip while the picture is being drawn, which is a handful of times a frame at most.

### What happens on which dot

Here is the chip's timetable. Compare it with the picture of a frame in "Sixty times a second": it is the same frame, with the events pinned to dots where before they were pinned to lines.

```js #dot
function oneDot() {
  const { y, dot } = beam;
  const lastLine = linesPerFrame - 1;

  if (dot === landingDot) landCamera();
  if (y < 240 && dot >= 1 && dot <= 256) showDot(dot - 1, y);

  if (dot === 65) searchSprites(y);
  if (dot === overflowAt) ppu.status |= 0x20;
  if (y === 240 && dot === 1) watchWire(ppu.camera);
  if (y === 241 && dot === 1) beginBlank();
  if (y === lastLine && dot === 1) ppu.status &= 0x1F;

  if ((y < 240 || y === lastLine) && showingAnything()) {
    if (dot === 256) moveCameraDown();
    if (dot === 257) ppu.camera = (ppu.camera & 0x7BE0) | (ppu.nextCamera & 0x041F);
    if (dot === 4) board.startOfLine(y);
    if (dot === 5 || dot === 325) watchWire(ppu.control & 0x10 ? 0x1000 : 0);     // the chip reads the background sheet
    if (dot === 261) watchWire(ppu.control & 0x28 ? 0x1000 : 0);                  // then turns to the sprite sheet
    if (dot === 304 && y === lastLine) ppu.camera = (ppu.camera & 0x041F) | (ppu.nextCamera & 0x7BE0);
    if (dot === 338 && y === lastLine && frameIsOdd && skipsADot) beam.dot++;
  }

  if (++beam.dot === 341) { beam.dot = 0; beam.y = (y + 1) % linesPerFrame; lineIsStale = true; }
}
```

Dot 0 of every line is idle, so pixel *x* is shown on dot *x* + 1.

The camera's two copies now happen where the chip does them. The sideways half is copied from `nextCamera` on dot 257, just after the last pixel, and not at the start of the next line. That sounds like the same thing and is not. A game that writes a new scroll during the gap at the end of a line has to get it in before dot 257. If it is late, the scroll takes effect a line later than it meant. Programmers counted cycles to hit that window, and now their counting works.

The `watchWire` lines stand where `endOfLine` stood in §#frame. They tell the cartridge which sheet of tiles the chip is reading from, and the next chapter is about them.

Four more lines are appointments kept for later chapters, pinned here to the dots they happen on. `beginBlank` raises the frame-finished flag and sends the NMI, with some care about who is watching, and the line on dot 338 drops a dot from every other frame: both are in "The last cycle of an instruction". `searchSprites` and `overflowAt` are in "How the chip finds eight sprites". `startOfLine` is a hook for one board, in "The biggest board". The first line of all, with `landingDot` in it, is explained at the end of this chapter.

### Catching up

```js replaces #pace
function runPictureChip(dotsAgo = 0) {
  const dotsDue = Math.floor(cpu.clock * dotsPerCycle) - dotsAgo;
  while (beam.dotsDone < dotsDue) { oneDot(); beam.dotsDone++; }
}

function catchUp(changesThePicture = true) {
  runPictureChip();
  if (changesThePicture) lineIsStale = true;
}
```

`catchUp` is the call that has been sitting on the first line of `writePictureChip` and `readPictureChip` since "The eight mailboxes". Before the processor reads or writes a mailbox, the chip is run forward to the present. Then the line is marked stale, because the processor is about to change something. A read changes nothing, unless it is a read of `$2007`, which moves the camera. That exception is worth its one argument: a game waiting for sprite zero reads the status byte thousands of times a frame, and composing a line afresh for each of them would be most of the work the machine does.

And the frame, which was the longest function in the book, is now the shortest.

```js replaces #frame
function runFrame() {
  frameIsDone = false;
  while (!frameIsDone) {
    step();
    runPictureChip();
    runSound();
  }
}
```

One instruction, then the dots it had time for, then the sound it had time for. A frame is over when the beam reaches line 241 and the picture is complete, which is also the moment the NMI is sent. So `runFrame` now returns just as the game wakes up, where it used to return just as the game fell asleep.

### The camera in mid-line

One thing a game can do in the middle of a line needs more than a stale line. It can write a new address to `$2006`.

The trouble is the meaning we gave `ppu.camera`. For us it is where the camera stood at the left edge of the line, and `drawBackground` counts tiles across from there. The real camera does not stand still. It steps one tile to the right every eight dots, and the chip fetches each tile two tiles ahead of the beam. So when a new address arrives with the beam part-way across, the chip carries on *from that tile at that place*. A game that does this is cutting the picture with scissors and wants the cut exactly where it made it. If we composed the rest of the line as though the new address had been there from the left edge, everything right of the cut would be out of place by however far across the beam was.

```js
let landingDot = -1, landingCamera = 0;

function pointCamera(address) {
  watchWire(address);
  const drawing = showingAnything() && beam.y < 240 && beam.dot >= 1 && beam.dot <= 256;
  if (!drawing) { ppu.camera = address; return; }

  const column = ((beam.dot - 1) >> 3) + 2;              // the tile the chip is fetching now, two ahead of the beam
  const across = ((((address >> 5) & 0x20) | (address & 0x1F)) - column) & 63;
  landingCamera = (address & ~0x041F) | ((across & 0x20) << 5) | (across & 0x1F);
  landingDot = Math.min(column * 8 - ppu.fineX + 1, 256);
}

function landCamera() {
  ppu.camera = landingCamera;
  landingDot = -1;
  lineIsStale = true;
}
```

With the picture off, or the beam off the picture, the camera simply takes the address. That is every ordinary use of `$2006`, to fill a table or to set the scroll between lines.

Otherwise two things are worked out. The first is which column of the screen the new address will first appear in: the one the chip is fetching at this moment, two tiles ahead of the beam. The second is a camera for the left edge that never existed. It is the new address moved back by that many columns, across both tables side by side, which is 64 columns round. Counting across from that imaginary start, `drawBackground` arrives at the new address in exactly the right column.

The camera does not change yet. The tiles between the beam and that column were fetched from the old address, and they are still to be shown. So the new camera waits in `landingCamera`, and `oneDot` in §#dot swaps it in on the dot where its first pixel is due. `landCamera` marks the line stale and the rest of it is composed afresh.

A tile at the join can be a muddle on a real console: its number fetched from the old address and its drawing from the new. We give that tile to the new address whole.

Two more things would be wrong if the book stopped here, and each gets a chapter. With only `drawSprites` from "Why sprite zero matters", the sprite list would be read when a line is composed, where the real chip reads it during the line before. And two events that fall on the very same dot, a read of the status byte and the start of the vertical blank, would be settled in whatever order the code happened to put them.

## The address wire

Board 4 counts lines, and "Bigger cartridges" admitted that it does not really know what a line is. It is time to say what it does know.

A cartridge is wired to the picture chip's address wires, because the chip reads tiles out of the cartridge all day long. The picture chip's address space puts the first sheet of tiles at `$0000` and the second at `$1000`. So one wire, the one worth 4,096, is off whenever the chip reads from the first sheet and on whenever it reads from the second. Board 4 watches that one wire and counts the times it goes from off to on.

Now look at what the chip reads during one line. For the 256 dots of picture it fetches background tiles. Then, from dot 257, it fetches the tiles for the sprites on the *next* line. Then at dot 321 it goes back to the background and fetches the first two tiles of the next line. Nearly every game keeps its background in the first sheet and its sprites in the second. So the wire is off all the way across the picture, goes on at dot 261, and goes off again at dot 325. Once per line. The board has a line counter without knowing anything about lines.

```js
let wireIsHigh = false;

function watchWire(address) {
  const high = (address & 0x1000) !== 0;
  if (high && !wireIsHigh) board.endOfLine();
  wireIsHigh = high;
}
```

`board.endOfLine` keeps its name, because that is what the board believes is happening.

Being honest about the wire explains three things a line counter could not.

**The sheets matter.** §#dot reports where the chip is reading from three times per line, using the two bits of the control byte that choose the sprite sheet and the background sheet: at dot 5, when the first background tile of the line is being fetched, at dot 261 for the sprites, and at dot 325 for the background again. If a game puts its sprites in the first sheet and its background in the second, the wire rises at dot 325 where it used to rise at dot 261, and the interrupt comes a fifth of a line later. If a game puts both in the same sheet, the wire never moves and the counter never counts. The people who wrote games for this board had to know that, and now a game that gets it wrong is wrong here in the same way.

**Tall sprites are a special case.** A sprite 16 pixels tall takes its tiles from either sheet, tile by tile. We report the second sheet for them, which is what the wire does on any line with fewer than eight sprites, since the chip fills its empty slots by fetching tile `$FF`.

**The processor can move the wire by hand.** The camera register is the address the chip puts on its wires whenever the picture is switched off. So a game can point the camera at `$1000`, then at `$0000`, then at `$1000` again, and the board will count two lines that never happened. That is why `watchWire` is also called from two places in "The eight mailboxes": when the second write to `$2006` lands, and whenever `$2007` moves the camera along. A few games tick the counter this way on purpose. The cartridges that test this board do it constantly. The same thing happens once a frame with no help from the game: when the last line of picture is finished the chip stops fetching and lets the camera's address back onto the wires, which is the `watchWire` on line 240 in §#dot.

One part of the real board is missing. It ignores a rise that comes too soon after the wire last fell, so that the quick flicker of ordinary tile fetches is not counted. We report the wire only at the three moments in a line that matter, so there is no flicker to ignore.

## The last cycle of an instruction

"One step" said that before each instruction the processor checks whether anyone wants its attention. That was the simple version. It is wrong by one cycle, and a surprising amount hangs on that cycle.

The real chip does not look up between instructions. It looks up *during* each one, as the instruction's last cycle begins, and what it sees at that moment decides what will happen once the instruction is finished. An interrupt that is asked for during the last cycle has missed its chance. One whole further instruction runs before the processor notices.

One cycle sounds too small to matter. It matters because the things that ask for interrupts are timed to the cycle as well. A game that splits the screen with board 4's counter needs its interrupt routine to start at the same place on the line every frame, and it counted on the processor's habits to get there. And three instructions change the `interruptsOff` flag in their last cycle, after the look has happened. For those the difference is not one cycle but one instruction, and programs were written knowing it.

### Looking up

```js
function lookUp() {
  runPictureChip(2);
  runSound(1);
  cpu.willInterrupt = cpu.nmiWaiting || ((board.wantsInterrupt || soundWantsInterrupt()) && !cpu.interruptsOff);
}
```

`lookUp` is called as the last cycle of an instruction begins. Before it decides anything it brings the other two chips forward, because whether they are asking depends on what they have done by now. This is the idea from "Counting dots" once more. Nobody can tell when a chip does its work, as long as it has caught up by the time somebody looks. Here the somebody is the processor's pair of interrupt wires.

The chips are not brought quite level. News takes a moment to cross from one chip to another, so the picture chip is brought to where it stood two dots ago and the sound chip to where it stood one cycle ago. Those two numbers were not read off a diagram. They were found by running test cartridges that time an interrupt to the dot, and they are the values at which all of those cartridges pass.

The answer is left in `cpu.willInterrupt`. A waiting NMI always counts. An IRQ counts only if the flag allows it, and the flag is taken as it stands now, one cycle before the instruction ends.

### Reads that are thrown away

One more habit of the chip has to be written down before `step` can be written again. The 6502 reads or writes memory on every cycle it runs. It has no way to sit still. On a cycle in which it is only working something out, it reads anyway and throws the byte away.

The plainest case is an instruction one byte long, such as `INX`. Its second cycle has nothing to fetch, so the chip fetches the next byte of the program and ignores it. The next instruction will fetch it again.

Most wasted reads fall like that one on the program, or on the zero page, where reading does nothing. One kind can fall anywhere. Take `LDA $20F2,X` with `$10` in X. The chip adds X to the low half of the address first, because that is all it can add in one cycle. It gets `$02`, and a carry it has not dealt with yet. So for one cycle the address on its wires is `$2002`, which is a whole page short of the right one, and it reads there. On the next cycle it has fixed the high half and reads `$2102`.

Reading `$2002` is not harmless: it clears the picture chip's frame-finished flag. A read of a controller moves it on to its next button. So the wasted read has to be made.

```js replaces #indexed
let pageCrossed = false, nearMiss = -1;

function indexed(base, offset) {
  const address = (base + offset) & 0xFFFF;
  nearMiss = (base & 0xFF00) | (address & 0xFF);
  pageCrossed = nearMiss !== address;
  return address;
}
```

`nearMiss` is the address before the carry is dealt with. When no page was crossed it is the right address already.

An instruction that only reads is clever about this. If there was no carry it uses the first read and finishes a cycle early. That is the whole reason crossing a page costs a cycle: the extra cycle *is* the second read. An instruction that writes cannot take the chance, since a write to the wrong place could not be taken back. So it always spends the cycle and always makes the read, even when the address was right the first time. An instruction that modifies does the same, and then reads again properly.

### One step, again

```js replaces #step
function step() {
  const started = cpu.clock;
  if (cpu.stolenCycles > 0) { cpu.clock += cpu.stolenCycles; cpu.stolenCycles = 0; return cpu.clock - started; }
  if (cpu.willInterrupt) { cpu.clock += 6; interrupt(0xFFFE, false); cpu.clock += 1; return 7; }

  const instruction = instructions[next()];
  if (!instruction) { cpu.clock += 2; return 2; }
  const { kind, mode, run } = instruction;
  pageCrossed = false;
  nearMiss = -1;

  if (kind === "read") {
    const address = addressOf[mode]();
    cpu.clock += cost.read[mode] - 1;
    if (pageCrossed) { read(nearMiss); cpu.clock += 1; }
    lookUp();
    run(read(address));
  } else if (kind === "write") {
    const address = addressOf[mode]();
    cpu.clock += cost.write[mode] - 2;
    if (nearMiss >= 0) read(nearMiss);
    cpu.clock += 1;
    lookUp();
    write(address, run());
  } else if (kind === "modify" && mode === "acc") {
    cpu.clock += 1;
    lookUp();
    read(cpu.pc);
    cpu.a = run(cpu.a);
  } else if (kind === "modify") {
    const address = addressOf[mode]();
    cpu.clock += cost.modify[mode] - 4;
    if (nearMiss >= 0) read(nearMiss);
    cpu.clock += 1;
    const before = read(address);
    cpu.clock += 1;
    write(address, before);
    cpu.clock += 1;
    lookUp();
    write(address, run(before));
  } else if (kind === "branch") {
    const target = addressOf.rel();
    cpu.clock += 1;
    lookUp();
    if (run()) {
      if ((target & 0xFF00) !== (cpu.pc & 0xFF00)) { cpu.clock += 2; lookUp(); }
      else cpu.clock += 1;
      cpu.pc = target;
    }
  } else {
    cpu.clock += 1;
    if (instruction.name !== "JSR" && instruction.name !== "JMP") read(cpu.pc);
    cpu.clock += instruction.cycles - 2;
    if (instruction.name !== "BRK") lookUp();
    run();
  }
  cpu.clock += 1;
  return cpu.clock - started;
}
```

Set this beside §#step and the shape is the same. The clock still moves up to the last cycle and then through it. What is new is the call in the gap. And the check at the top has shrunk to a single test, of the note the instruction before left behind.

The wasted reads are the lines that mention `nearMiss`, each on the cycle the chip makes it, and the two that read at `cpu.pc` for an instruction with no address. `JSR` and `JMP` are in the same family as those but do have an address after them, so they are let off. A modify instruction now spreads its three visits to memory over its last three cycles: read, write the old value back, write the new one.

Now the three instructions. `CLI`, `SEI` and `PLP` change the flag when they run, which is after the look. So `CLI` opens the door one instruction late: whatever follows it always runs before a waiting interrupt is taken. And `SEI` closes the door one instruction late: an interrupt can still arrive directly after it, and the interrupt routine finds, on the pile, flags that say interrupts were off.

`RTI` is the exception to the exception. It pulls the flags off the pile early in its six cycles, well before the last, so the flags it restores do count. That is why `RTI` in "Going somewhere else" ends with a `lookUp` of its own: it looks again, with the flags it has just restored.

Branches are odd in another way. A branch looks up as its second cycle begins, and if it is taken and lands on the same page, it never looks again, though it has a third cycle still to run. An interrupt that arrives during that cycle waits for the instruction after. A branch that crosses a page takes a fourth cycle and does look again before it.

`BRK` does not look at all. It is an interrupt itself, and nobody looks up in the middle of one.

### Which interrupt?

```js replaces #interrupt
function interrupt(vector, becauseOfBreak) {
  push(cpu.pc >> 8);
  push(cpu.pc & 0xFF);
  runPictureChip(2 + 2 * dotsPerCycle);
  if (cpu.nmiWaiting) { vector = 0xFFFA; cpu.nmiWaiting = false; }
  push(flagsAsByte(becauseOfBreak));
  cpu.interruptsOff = true;
  cpu.pc = readWord(vector);
  cpu.willInterrupt = false;
}
```

The processor decides *that* it will be interrupted before it decides *by whom*. `lookUp` only said yes or no. The choice of address is made inside the seven cycles of the interrupt itself, after the return address has been pushed. `step` calls this function with six of the seven cycles spent, and the choice was made two cycles before that, which is what the odd-looking sum on the third line says.

So the caller passes the address to use if nothing better turns up, and an NMI that has arrived in the meantime takes its place. An NMI can steal an interrupt that was started for an IRQ, which does no harm, since the IRQ is still waiting when the NMI routine returns. It can also steal a `BRK`, and that does harm. The flags go onto the pile marked *because of a break*, the NMI routine runs, and the break routine never does. A program that uses `BRK` on purpose has to check for this at the top of its NMI routine. Few did.

The last line clears the note. Since nobody looks up during an interrupt, the first instruction of an interrupt routine always runs, even with a second interrupt already waiting behind the first.

### Racing the vertical blank

Now the picture chip's side of the same subject. "Counting dots" ended by admitting that two things landing on one dot were settled in whatever order the code happened to put them. The case that matters is a program reading `$2002` at the instant the vertical blank begins. Reading clears the flag. The chip is trying to set it. Somebody has to win.

```js
let blankIsQuiet = false;

function beginBlank() {
  if (!blankIsQuiet) {
    ppu.status |= 0x80;
    if (ppu.control & 0x80) cpu.nmiWaiting = true;
  }
  blankIsQuiet = false;
  frameIsDone = true;
  frameIsOdd = !frameIsOdd;
}

function blankJustBegan() { return beam.y === 241 && beam.dot >= 2 && beam.dot <= 3; }
function blankIsEnding() { return beam.y === linesPerFrame - 1 && beam.dot === 1; }

function settleRace() {
  if (beam.y === 241 && beam.dot === 1) blankIsQuiet = true;
  if (blankJustBegan()) cpu.nmiWaiting = false;
}
```

`beginBlank` is what §#dot calls on dot 1 of line 241, and `settleRace` is what `readPictureChip` calls before it hands over the status byte. `beam.dot` is the next dot to be drawn, so "the flag rises on the very next dot" is `beam.dot === 1`.

If the read comes one dot before the flag rises, it sees the flag down, which is true. But the chip's attempt to raise it collides with the read's attempt to clear it, and the read wins. The flag does not rise at all. That frame's vertical blank goes by unannounced: no flag, and no NMI.

If the read comes on the dot the flag rises, or the dot after, it sees the flag up and clears it. The NMI is called off, because the wire that carries it was up for too short a time for the processor to see.

This is a real fault in the console and it has a real cost. A game that waits for the vertical blank by reading `$2002` round and round a loop will, every so often, miss one completely and stand still for a frame. It is the reason programmers were told to wait for the NMI instead.

The same too-brief wire explains the two tests in `writePictureChip`. Switching the NMI off within two dots of the blank beginning calls it off. Switching it on just as the flag is about to fall does not send one.

### The missing dot

`beginBlank` also flips `frameIsOdd`, and one line of §#dot uses it. On an American console with the picture switched on, every other frame is one dot short. The last line before the picture loses a dot.

The reason is in the television signal. Colour is carried as a fine ripple, and the ripple shows up as a crawling pattern of dots along any sharp edge. With every frame the same length the pattern would creep steadily across the edge. Dropping one dot from alternate frames makes it flip back and forth instead, which the eye smooths over. European consoles do not do this, and `skipsADot` says which kind we are.

So "Sixty times a second" was a third of a cycle out, half the time. A frame with the picture off is 89,342 dots. Frames with the picture on are 89,342 and 89,341 by turns.

## How the chip finds eight sprites

"Why sprite zero matters" drew the sprites for a line by walking the list of 64 and keeping the first eight that the line passes through. The picture that makes is right. The timing is not, and neither is one flag, because the chip does this job at a different moment and in a stranger way.

The chip cannot search 64 sprites in the instant before a line begins. So it searches during the line *before*, while that line's pixels are going out to the television, and copies what it finds into a second, shorter list with room for eight. The next line draws from the short list.

Two facts already in the book come from this. A sprite's Y position is stored minus one because the sprite is found on line Y and drawn on line Y + 1. And no sprite can ever appear on the top line of the picture, because no line comes before it to do the searching.

The search has a timetable. It starts on dot 65. Looking at one sprite's Y position takes two dots. If the sprite is on the line, copying its other three bytes takes six more.

### The ninth sprite, and a mistake

Once the short list is full the chip keeps looking. It is no longer collecting. It only wants to know whether there is a ninth sprite on the line, so it can raise the *too many sprites* bit in the status byte.

Here the chip's designers made a mistake. While it fills the short list, the chip steps from one sprite to the next and always looks at the same byte of each, the Y position. After the eighth, it steps the sprite number and the byte number *together*. It tests the Y position of one sprite, then the tile number of the next, then the traits of the one after, then the X position of the one after that, and treats every one of them as a Y position.

So the flag is unreliable in both directions. It can stay down with nine sprites on the line. It can go up with eight, because some sprite's tile number happened to look like a Y position that fits. Few games ever trusted the flag, and this is why.

```js replaces #sprites
const taken = new Uint8Array(256);
const shortlist = new Uint8Array(32);
let shortlisted = 0, zeroIsListed = false, overflowAt = -1;

function searchSprites(y) {
  shortlisted = 0;
  zeroIsListed = false;
  overflowAt = -1;
  if (y >= 240 || !showingAnything()) return;

  const height = ppu.control & 0x20 ? 16 : 8;
  const onLine = top => y >= top && y < top + height;
  let n = 0, dot = 65;

  for (; n < 64 && shortlisted < 8; n++) {
    if (!onLine(ppu.sprites[n * 4])) { dot += 2; continue; }
    shortlist.set(ppu.sprites.subarray(n * 4, n * 4 + 4), shortlisted * 4);
    if (n === 0) zeroIsListed = true;
    shortlisted++;
    dot += 8;
  }

  for (let byte = 0; n < 64; n++, byte = (byte + 1) & 3, dot += 2)
    if (onLine(ppu.sprites[n * 4 + byte])) { overflowAt = dot + 1; return; }
}

function drawSprites(y) {
  taken.fill(0);
  if (!(ppu.mask & 0x10)) return;
  const height = ppu.control & 0x20 ? 16 : 8;

  for (let n = 0; n < shortlisted; n++) {
    const [top, tile, traits, left] = shortlist.subarray(n * 4, n * 4 + 4);
    let row = y - (top + 1);
    if (row < 0 || row >= height) continue;
    if (traits & 0x80) row = height - 1 - row;

    const address = height === 8
      ? (ppu.control & 0x08 ? 0x1000 : 0) + tile * 16 + row
      : (tile & 1) * 0x1000 + (tile & 0xFE) * 16 + (row < 8 ? row : row + 8);
    const lowBits = pictureRead(address);
    const highBits = pictureRead(address + 8);

    for (let column = 0; column < 8; column++) {
      const x = left + column;
      if (x > 255 || taken[x]) continue;
      if (x < 8 && !(ppu.mask & 0x04)) continue;
      const bit = traits & 0x40 ? column : 7 - column;
      const pixel = ((lowBits >> bit) & 1) | (((highBits >> bit) & 1) << 1);
      if (pixel === 0) continue;

      taken[x] = 1;
      const backgroundHere = line[x] !== 0;
      if (n === 0 && zeroIsListed && backgroundHere && x !== 255 && zeroHitAt < 0) zeroHitAt = x;
      if (!backgroundHere || !(traits & 0x20)) line[x] = 16 + (traits & 3) * 4 + pixel;
    }
  }
}
```

`searchSprites` is called from §#dot on dot 65 of every line. It does the whole search at once, but it keeps count, in `dot`, of how far along the line the chip would have got. The first loop fills the short list. The second is the mistake, with `byte` stepping alongside `n`. If the second loop finds what it takes for a ninth sprite, `overflowAt` records the dot on which the chip would have found it, and the line below the call in §#dot raises the flag when the beam gets there. That is the same trick as `zeroHitAt`: work it out early, deliver it on time.

The short list holds copies. A game that rewrites the sprite list after the search has gone by gets the old sprites for one more line, as it would on a console.

`drawSprites` is the drawing from before with the searching taken out. The one new care is sprite zero. Slot 0 of the short list is sprite zero only if sprite zero was found, which is what `zeroIsListed` remembers.

With the picture switched off there is no search, so there are no sprites on the following line and the flag cannot rise.

## Wires that remember

Ask a question in an empty room and you hear your own voice come back. The console has rooms like that. `read` in §#read answers zero for an address where nothing lives, and a mailbox that can only be written to answers zero when it is read. A console answers neither with zero. This chapter says what it answers with.

### The processor's eight wires

Every byte that goes in or out of the processor travels on the same eight wires. A wire is a piece of metal with a little capacitance, and it holds its last voltage for a moment after everyone has let go of it. So when the processor reads an address where nothing answers, it does not get zero. It gets whatever was on the wires last.

What was there last is usually the last byte of the instruction, since the processor had to read the instruction to know what to do. For `LDA $5000` that is `$50`, the high half of the address. "Eight buttons, one wire" met this already: a controller drives only the bottom few wires, and the top ones still hold `$40`. That was written in by hand. Now it falls out.

```js replaces #read
let wires = 0;

function read(address) {
  if (address < 0x2000) wires = memory[address & 0x07FF];
  else if (address < 0x4000) wires = readPictureChip(address & 7);
  else if (address === 0x4015) return readSoundStatus() | (wires & 0x20);
  else if (address === 0x4016 || address === 0x4017) wires = (wires & 0xE0) | (readController(address & 1) & 0x1F);
  else if (address >= 0x4020) wires = board.cpuRead(address) ?? wires;
  return wires;
}

function write(address, value) {
  wires = value;
  if (address < 0x2000) memory[address & 0x07FF] = value;
  else if (address < 0x4000) { refresh(value); writePictureChip(address & 7, value); }
  else if (address === 0x4014) copySprites(value);
  else if (address === 0x4016) latchControllers(value);
  else if (address < 0x4018) writeSoundChip(address, value);
  else board.cpuWrite(address, value);
}
```

Every read and every write leaves its byte in `wires`. An address with nobody behind it changes nothing, so the old byte is what comes back. That is the last line but one of `read`: a plain board answers `null` below `$6000`, and `??` keeps what was there.

The sound chip's status byte is an oddity. Its bit 5 is connected to nothing, so that one bit comes from the wires. And the chip answers from inside the processor's own package, without driving the wires outside, so the read leaves no trace on them.

Does any game care? A few do, by accident. They read from an empty address through a bug, and only work because of what comes back. And the wasted reads from "The last cycle of an instruction" now leave their mark here as well, as they should.

### The picture chip's eight wires

The picture chip has a set of wires of its own between its eight mailboxes and the processor, and they remember for much longer. A byte written to any mailbox stays on them. Reading a mailbox that has nothing to say, which is five of the eight, gives that byte back.

The three that do answer do not always answer in full. The status byte has only three bits of news, so its low five bits are the old ones. A palette entry is six bits wide, so the top two are old. And the third byte of a sprite has three bits with no memory behind them at all, which always read as zero.

The charge leaks away. A bit that nobody has refreshed falls to zero after a little over half a second.

```js
ppu.echo = 0;
ppu.fades = new Float64Array(8);

function refresh(value, bits = 0xFF) {
  ppu.echo = (ppu.echo & ~bits) | (value & bits);
  for (let bit = 0; bit < 8; bit++) if (bits & (1 << bit)) ppu.fades[bit] = cpu.clock + 1000000;
  return echo();
}

function echo() {
  for (let bit = 0; bit < 8; bit++) if (cpu.clock > ppu.fades[bit]) ppu.echo &= ~(1 << bit);
  return ppu.echo;
}
```

`refresh` puts new bits on the wires and notes when each will fade. The second argument says which bits the mailbox really drove. The others are left as they were, fading on their own schedule. `write` above calls it for every byte sent to a mailbox.

```js replaces #readBack
function readPictureChip(box) {
  catchUp(box === 7);
  if (box === 2) {
    settleRace();
    const news = ppu.status;
    ppu.status &= 0x7F;
    ppu.halfWritten = false;
    return refresh(news, 0xE0);
  }
  if (box === 4) return refresh(ppu.sprites[ppu.spriteCursor] & ((ppu.spriteCursor & 3) === 2 ? 0xE3 : 0xFF));
  if (box === 7) {
    const address = ppu.camera & 0x3FFF;
    const fromPalette = address >= 0x3F00;
    const value = fromPalette ? ppu.palette[paletteSlot(address)] : ppu.readBehind;
    ppu.readBehind = pictureRead(fromPalette ? address - 0x1000 : address);
    moveAlong();
    return refresh(value, fromPalette ? 0x3F : 0xFF);
  }
  return echo();
}
```

This is §#readBack with every answer passed through `refresh`, and an echo where there was a zero.

## Six more boards

The five boards built so far carry most of the library. The rest of it is spread over two hundred others, and nearly all of those are small variations: a different bit in a different place. Here are six, chosen because each takes a few lines and each opens up games worth playing. They also show how little a new board needs now that the windows exist.

### Boards 7, 11, 34 and 66: one register

These four have a single register and no fixed bank. Every write to the ROM swaps the whole 32K of program at once, so each bank needs its own copy of the reset code and the interrupt addresses. They differ only in what else is packed into the byte.

```js
function showAllProgram(board, bank) {
  for (let window = 0; window < 4; window++) board.showProgram(window, bank * 4 + window);
}
function showAllPictures(board, bank) {
  for (let window = 0; window < 8; window++) board.showPictures(window, bank * 8 + window);
}

boards[7] = function (board) {
  board.mirroring = "low";
  board.command = (address, value) => {
    showAllProgram(board, value & 7);
    board.mirroring = value & 0x10 ? "high" : "low";
  };
};

boards[11] = function (board) {
  board.command = (address, value) => { showAllProgram(board, value & 3); showAllPictures(board, value >> 4); };
};

boards[34] = function (board) {
  board.command = (address, value) => showAllProgram(board, value);
};

boards[66] = function (board) {
  board.command = (address, value) => { showAllProgram(board, (value >> 4) & 3); showAllPictures(board, value & 3); };
};
```

Board 7 is the one Rare used for Battletoads and Marble Madness. It has no picture ROM, and it is the first board in this book to use the two table wirings that "The four tables that are really two" called *low* and *high*: all four positions show the same table, and one bit of the register picks which. A game on this board cannot scroll by redrawing the table that is off screen, because there is no table off screen. It gets a spare screen to prepare in private and flips to it in one write.

Board 66 is the cartridge that came in the box with many consoles: Super Mario Bros. and Duck Hunt on one board. Board 11 belonged to Color Dreams, who made games without Nintendo's permission. Board 34 is Deadly Towers.

### Board 71: half fixed, again

Codemasters built their own cartridges, also without permission, and wired them like board 2: the top half of the program is pinned to the last bank and the bottom half is swapped. The difference is which writes it listens to. Only those to the top quarter of the address space count. Micro Machines is on this board.

```js
boards[71] = function (board) {
  board.showProgram(2, -2);
  board.showProgram(3, -1);
  board.command = (address, value) => {
    if (address < 0xC000) return;
    board.showProgram(0, value * 2);
    board.showProgram(1, value * 2 + 1);
  };
};
```

### Board 9: the cartridge that watches what is drawn

This board was made for one game, Punch-Out!!, and it does something no other board in this book does.

The boxers in Punch-Out!! are enormous, far too big to be sprites, so they are drawn as background. But a background can use only the 256 tiles of one sheet, and a boxer plus the ring plus the crowd needs more than that. The game wants one sheet for the top of the screen and a different one lower down. Board 4 would do it with its line counter and an interrupt. Board 9 is older and has no counter. It has something stranger.

The board watches the picture chip's address wires, as board 4 does. But it is not counting. It is waiting for the chip to fetch one of two particular tiles, number `$FD` or number `$FE`. When the chip fetches one of them, the board swaps the sheet, by itself, in the middle of the line. The game puts tile `$FD` or `$FE` into the table at the left edge of the screen wherever it wants the sheets to change. They are not there to be looked at. They are instructions to the cartridge, written into the picture.

```js
boards[9] = function (board) {
  let sheets = [[0, 0], [0, 0]];              // for each half of picture memory: the sheet after $FD, the sheet after $FE
  let latch = [0, 0];                         // which of the two each half is showing

  function apply() {
    for (let half = 0; half < 2; half++)
      for (let window = 0; window < 4; window++)
        board.showPictures(half * 4 + window, sheets[half][latch[half]] * 4 + window);
  }

  board.showProgram(1, -3);
  board.showProgram(2, -2);
  board.showProgram(3, -1);

  board.command = (address, value) => {
    const register = address >> 12;
    if (register === 0xA) board.showProgram(0, value);
    else if (register === 0xF) board.mirroring = value & 1 ? "horizontal" : "vertical";
    else if (register >= 0xB) sheets[(register - 0xB) >> 1][(register - 0xB) & 1] = value;
    apply();
  };

  const plainRead = board.ppuRead;
  board.ppuRead = address => {
    const value = plainRead.call(board, address);
    const tile = (address >> 4) & 0xFF, half = address >> 12;
    const isTrigger = half === 1 ? (address & 8) !== 0 : (address & 0xF) === 8;
    if ((tile === 0xFD || tile === 0xFE) && isTrigger) { latch[half] = tile - 0xFD; apply(); }
    return value;
  };

  board.freeze = () => [sheets, latch];
  board.thaw = frozen => { [sheets, latch] = frozen; };
  apply();
};
```

The swap happens *after* the byte is read, so the magic tile itself is drawn from the old sheet, and the tiles to its right come from the new one. This works here because `drawBackground` reads tiles in the same order the chip does, left to right, and because board 9 is asked for every byte through `ppuRead`, exactly as the real board sees every fetch on its wires.

The program side is ordinary, with one oddity: only the first 8K window moves. The other three are pinned to the last three banks.

## Sound on the cartridge

The Japanese console, the Famicom, has something the American one lacks. Two of the pins in its cartridge slot carry sound. The console's own five voices go out to the cartridge on one pin and come back on the other, and what comes back is what goes to the television. An ordinary cartridge joins the two pins with a piece of wire. A cartridge with a sound chip of its own mixes its voices in on the way through.

About two dozen Japanese games did this. When they were released in America the extra voices had to go, because the American console sends those pins to a connector on its underside that nothing was ever sold for. That is why the Japanese version of Castlevania III has a richer soundtrack than the American one, and why the two versions are on different boards.

A board with a voice of its own needs two things the boards so far did not. It has to keep time, since its oscillators run whether or not the processor is talking to it. And it has to be heard. Those are the two questions `everyCycle` and `voice` have been asking, with no answer, since §#board: `runSound` calls the first on every processor cycle, and `mix` adds the second to the output.

### Boards 24 and 26: three more voices

Konami's chip is the best known of them. It is in Akumajō Densetsu, which is the Japanese Castlevania III, and in two other games. It adds two pulse voices and a sawtooth.

The pulse voices are better than the console's own. The console's have four shapes. These have eight: the wave is on for anywhere from one sixteenth to eight sixteenths of each cycle. They have no fades or sweeps, so the game sets the volume by hand whenever it wants it to change.

The sawtooth is the voice people remember. It has a small adder. Six times in each cycle of the wave it adds the same number to a running total, and then it clears the total and starts over. The output climbs a staircase of six steps and drops off the end, which sounds bright and buzzy, like a bowed string. Castlevania's bass lines are this voice.

This board is one long function, so it is shown in two pieces that run together. The first is the mailboxes.

```js
function konami(wiresCrossed) {
  return function (board) {
    const my = {
      voices: [0, 1, 2].map(() => ({ on: false, period: 0, timer: 0, step: 0, level: 0, duty: 0, steady: false, total: 0 })),
      countFrom: 0, counter: 0, thirds: 341, counting: false, countAgain: false, byCycle: false,
    };
    board.showProgram(3, -1);

    board.command = (address, value) => {
      if (wiresCrossed) address = (address & 0xFFFC) | ((address & 1) << 1) | ((address >> 1) & 1);
      const row = address & 0xF000, part = address & 3;

      if (row === 0x8000) { board.showProgram(0, value * 2); board.showProgram(1, value * 2 + 1); }
      else if (row === 0xC000) board.showProgram(2, value);
      else if (row === 0xD000) board.showPictures(part, value);
      else if (row === 0xE000) board.showPictures(4 + part, value);
      else if (row === 0xF000) {
        if (part === 0) my.countFrom = value;
        if (part === 1) {
          my.countAgain = (value & 1) !== 0;
          my.counting = (value & 2) !== 0;
          my.byCycle = (value & 4) !== 0;
          if (my.counting) { my.counter = my.countFrom; my.thirds = 341; }
        }
        if (part === 2) my.counting = my.countAgain;
        if (part > 0) board.wantsInterrupt = false;
      }
      else if (part === 3) { if (row === 0xB000) board.mirroring = ["vertical", "horizontal", "low", "high"][(value >> 2) & 3]; }
      else {
        const voice = my.voices[(row >> 12) - 9];
        if (part === 0) { voice.level = value & (row === 0xB000 ? 0x3F : 0x0F); voice.duty = (value >> 4) & 7; voice.steady = (value & 0x80) !== 0; }
        if (part === 1) voice.period = (voice.period & 0xF00) | value;
        if (part === 2) {
          voice.period = (voice.period & 0x0FF) | ((value & 0x0F) << 8);
          voice.on = (value & 0x80) !== 0;
          if (!voice.on) voice.step = voice.total = 0;
        }
      }
    };
```

The banks are plain: 16K of program at `$8000`, 8K at `$C000`, the last 8K fixed, and eight picture windows with a register each. The three rows from `$9000` are the three voices, three mailboxes apiece: loudness and shape, then the two halves of a twelve-bit period. For the sawtooth the first mailbox holds the number its adder adds.

Row `$F000` is a timer. Board 4 counted lines by spying on the picture chip. This board does not look at the picture chip at all. It counts processor cycles, and to count in lines it takes 341 away from a running total three at a time, which is as good as counting dots without seeing any. It is never exactly right and never far wrong, and unlike board 4 it keeps counting through the vertical blank.

The second piece is the clockwork.

```js
    board.everyCycle = () => {
      my.voices.forEach((voice, n) => {
        if (--voice.timer >= 0) return;
        voice.timer = voice.period;
        if (n < 2) voice.step = (voice.step + 1) & 15;
        else if (++voice.step === 14) voice.step = voice.total = 0;
        else if (voice.step % 2 === 0) voice.total = (voice.total + voice.level) & 0xFF;
      });

      if (!my.counting) return;
      if (!my.byCycle) {
        my.thirds -= 3;
        if (my.thirds > 0) return;
        my.thirds += 341;
      }
      if (my.counter === 0xFF) { my.counter = my.countFrom; board.wantsInterrupt = true; }
      else my.counter++;
    };

    board.voice = () => {
      const [first, second, saw] = my.voices;
      let level = saw.on ? saw.total >> 3 : 0;
      for (const pulse of [first, second])
        if (pulse.on && (pulse.steady || pulse.step <= pulse.duty)) level += pulse.level;
      return 0.00752 * level;
    };

    board.freeze = () => my;
    board.thaw = frozen => Object.assign(my, frozen);
  };
}

boards[24] = konami(false);
boards[26] = konami(true);
```

Each voice has a timer that reloads from its period, as the console's voices do, but these tick on every processor cycle. A pulse steps round sixteen positions and is on for the first few. The sawtooth steps round fourteen and adds on every second one.

The number in `voice` is the loudness of one step of a console pulse voice, from the first version of `mix`. Using it here says that a cartridge pulse at full volume is as loud as a console pulse at full volume. That is roughly right, and no better than roughly: the true balance depended on which model of console the cartridge was plugged into.

The two lines at the end, `freeze` and `thaw`, are for "Stopping time". Everything the board needs to remember is kept in the one object called `my`, so that those two lines can be that short.

Why two board numbers? Konami made the chip once and wired it into cartridges two ways. On board 26 the two lowest address wires are swapped, so every mailbox whose address ends in 1 answers at the address ending in 2, and the other way about. Nobody knows of a reason.

### Board 69: a home computer's sound chip

Sunsoft went a different way and copied an existing chip: the one that made the music in a dozen home computers of the 1980s, from the MSX to the Atari ST. It plays three square waves. The real chip can also make noise and shape a note's loudness with an envelope. We leave both out, so a tune on this board plays its three tones and nothing else.

Exactly one game ever used the sound: Gimmick!, released in Japan in 1992. The same board without the sound part is in several American releases, so it earns its place either way.

```js
const sunsoftLevels = [0, ...Array.from({ length: 15 }, (_, step) => 0.1 * 1.4125 ** (step - 14))];

boards[69] = function (board, cart) {
  const my = {
    choice: 0, lowBank: 0, lowIsMemory: false,
    counter: 0, counting: false, asking: false,
    register: 0,
    tones: [0, 1, 2].map(() => ({ period: 0, timer: 0, high: false, level: 0, on: false })),
  };
  board.showProgram(3, -1);

  board.command = (address, value) => {
    const row = address & 0xE000;
    if (row === 0x8000) my.choice = value & 15;
    else if (row === 0xC000) my.register = value & 15;
    else if (row === 0xA000) {
      if (my.choice < 8) board.showPictures(my.choice, value);
      else if (my.choice === 8) { my.lowIsMemory = (value & 0x80) !== 0; my.lowBank = value & 0x3F; }
      else if (my.choice < 12) board.showProgram(my.choice - 9, value);
      else if (my.choice === 12) board.mirroring = ["vertical", "horizontal", "low", "high"][value & 3];
      else if (my.choice === 13) { my.asking = (value & 1) !== 0; my.counting = (value & 0x80) !== 0; board.wantsInterrupt = false; }
      else if (my.choice === 14) my.counter = (my.counter & 0xFF00) | value;
      else my.counter = (my.counter & 0x00FF) | (value << 8);
    }
    else if (my.register < 6) {
      const tone = my.tones[my.register >> 1];
      tone.period = my.register & 1 ? (tone.period & 0x0FF) | ((value & 15) << 8) : (tone.period & 0xF00) | value;
    }
    else if (my.register === 7) my.tones.forEach((tone, n) => { tone.on = !(value & (1 << n)); });
    else if (my.register >= 8 && my.register <= 10) my.tones[my.register - 8].level = value & 15;
  };

  const plainRead = board.cpuRead;
  board.cpuRead = address => {
    if (address >= 0x8000 || address < 0x6000 || my.lowIsMemory) return plainRead.call(board, address);
    return cart.program[(wrap(my.lowBank, cart.program.length >> 13) << 13) + (address & 0x1FFF)];
  };

  board.everyCycle = () => {
    if (my.counting) {
      my.counter = (my.counter - 1) & 0xFFFF;
      if (my.counter === 0xFFFF && my.asking) board.wantsInterrupt = true;
    }
    for (const tone of my.tones)
      if (++tone.timer >= 16 * Math.max(1, tone.period)) { tone.timer = 0; tone.high = !tone.high; }
  };

  board.voice = () => {
    let level = 0;
    for (const tone of my.tones) if (tone.on && tone.high) level += sunsoftLevels[tone.level];
    return level;
  };

  board.freeze = () => my;
  board.thaw = frozen => Object.assign(my, frozen);
};
```

The board is spoken to in pairs of writes, twice over. For the banks, a write to `$8000` chooses one of sixteen settings and a write to `$A000` gives it a value. For the sound, `$C000` chooses and `$E000` gives. That second pair is the home-computer chip's own way of being addressed, passed straight through.

Three things here are new. This board can show a piece of the *program* at `$6000`, where every other board has save memory, so it needs a `cpuRead` of its own. It asks for the cartridge as well as the board, to reach the program bytes. Its timer is the plainest in the book: a sixteen-bit number that goes down by one every processor cycle and asks for an interrupt when it passes zero. A game can ask to be interrupted any number of cycles from now, up to 65,535.

And its loudness is not a straight line, on purpose. Each step of volume is three decibels above the one below, which means about 1.41 times the height. Ears judge loudness by ratios, so sixteen steps spaced like this sound evenly spaced. The console's own voices climb in equal heights, and their quiet end is coarse because of it.

## The biggest board

Nintendo's largest board for this console has more circuitry on it than the console does. It is board 5. It was expensive, and only about fifteen games shipped on it: the American Castlevania III, and a shelf of slow, text-heavy strategy games from Koei that needed Japanese characters and saved games.

It does everything the boards before it did, in a more general way, and then four things none of them can. This chapter builds most of it. It leaves out the board's three extra sound voices and its way of splitting the screen down the middle, and says so again at the end.

The board is one function, shown in seven pieces that run together. First, what it remembers.

```js
boards[5] = function (board, cart) {
  const my = {
    programStyle: 3, pictureStyle: 0, extraStyle: 0,
    program: [0, 0, 0, 0, 0xFF],                       // what was last written to $5113 … $5117
    memoryAt: [-1, -1, -1, -1],                        // for each program window: where in the board's memory, or −1 for ROM
    spriteSheets: [0, 0, 0, 0, 0, 0, 0, 0], backgroundSheets: [0, 0, 0, 0], highBits: 0,
    backgroundWindow: [0, 0, 0, 0, 0, 0, 0, 0], backgroundWrittenLast: false,
    lineWanted: 0, linesSeen: 0, armed: false, pending: false, inFrame: false,
    factors: [0xFF, 0xFF],
    lastTile: 0, backgroundFetches: 0,
  };
  const memory = cart.saveMemory = new Uint8Array(65536);
  const extra = ppu.tables.subarray(2048, 3072);
  const fill = ppu.tables.subarray(3072, 4096);
  const place = bank => wrap(bank, cart.pictures.length >> 10) << 10;
```

Three memories are set up in the last lines. The board can carry 64K of memory where other boards carry 8K, so it replaces the cartridge's save memory with a bigger one. It also has 1K of *extra* memory with several uses, and a pretend table that is all one tile. For those two we borrow space that is already there. The picture chip's `tables` array has room for four tables and the console fills only two, so the board's extra memory is the third and the filled table is the fourth.

### Program and memory, four ways

Earlier boards fixed the size of their program windows. This one lets the game choose: one window of 32K, two of 16K, a 16K and two 8K, or four 8K. And each register has a top bit that says whether the window shows the program or the board's memory. A game can have ordinary writable memory at `$8000`, which nothing else in this book can do.

```js
  function showProgramWindows() {
    const style = my.programStyle;
    for (let window = 0; window < 4; window++) {
      const register = style === 3 ? window + 1 : style === 2 ? [2, 2, 3, 4][window] : style === 1 ? [2, 2, 4, 4][window] : 4;
      const size = style === 3 || (style === 2 && window > 1) ? 1 : style === 0 ? 4 : 2;
      const bank = (my.program[register] & 0x7F & -size) | (window & (size - 1));
      const isMemory = register < 4 && !(my.program[register] & 0x80);
      my.memoryAt[window] = isMemory ? (bank & 7) << 13 : -1;
      board.showProgram(window, bank);
    }
  }
```

For each of our four 8K windows the loop works out three things: which register governs it in this style, how many windows that register spans, and so which bank lands here. A register that spans two or four windows has its low bits ignored and replaced by the window's place within the span. The last register always shows the program, never memory, so that the reset address can be found when the power comes on.

### Two sets of pictures

The board has twelve picture registers in two sets. Eight are for sprites and four are for the background. With sprites of the ordinary height the two sets are rivals, and whichever was written to last is used for everything. With tall sprites the board uses both at once: sprite fetches go through the first set and background fetches through the second. Sprites and background can then each have a full, separate choice of tiles, where every other board makes them share 512.

```js
  function showPictureWindows() {
    const size = 8 >> my.pictureStyle;
    for (let window = 0; window < 8; window++) {
      const within = window & (size - 1);
      board.pictureWindow[window] = place(my.spriteSheets[window | (size - 1)] * size + within);
      my.backgroundWindow[window] = place(my.backgroundSheets[(window | (size - 1)) & 3] * size + within);
    }
  }
```

As with the program, the game chooses a size: registers that each move 8K, 4K, 2K or 1K. `size` is that choice counted in 1K windows. The board's ordinary `pictureWindow` holds the sprite set, and a second array of our own holds the background set.

How does a cartridge know whether the picture chip is fetching for a sprite or for the background? The same address wires carry both. The real board counts. The chip's fetches come in a fixed rhythm along each line, and the board keeps its place in that rhythm. Ours does a smaller version of the same counting, in the next piece.

### Tables the board owns

Each of the four table positions can be pointed, separately, at either of the console's two tables, at the board's extra memory, or at the filled table. `tableOffset` has had a last case waiting for this since "How pictures are stored": when the wiring is a list of four numbers and not a word, each position shows the table with that number.

The filled table is a cheap way to cover the screen. One register holds a tile and another a palette, and the whole table reads as that. A game can wipe to a plain colour, or show a border pattern, with two writes.

```js
  board.tableRead = address => {
    const where = address & 0x3FF;
    if (where < 960) { my.lastTile = where; return null; }
    my.backgroundFetches = 2;
    return my.extraStyle === 1 ? (extra[my.lastTile] >> 6) * 0x55 : null;
  };
```

`tableRead` is the question `pictureRead` has been asking boards since §#board, *do you want to answer this one yourself?*, and this is the first board that sometimes does. Mostly it answers `null`, meaning no, and only takes notes. When the chip reads a tile number, the board notes which of the 960 places in the table it came from. When the chip reads a colour byte, the board knows the next two tile fetches belong to the background. That is the counting promised above.

The last line is the board's best trick.

### A palette for every tile

"How a scanline is drawn" explained why colour on this console changes in squares of sixteen pixels: the tables have only two bits of palette for every four tiles. In its second style, the extra memory is a table of its own that lies exactly over the visible one. Each of its 960 bytes belongs to one tile. The top two bits are that tile's palette. The other six choose which 4K sheet, out of 64, the tile's picture is taken from.

So every tile gets its own palette, and the squares shrink from sixteen pixels to eight. And a background can draw on 16,384 different tiles at once where it used to have 256. Koei used this to put Japanese text and painted portraits on the same screen.

When the chip asks for the colour byte, the board answers with the palette from the extra memory, copied into all four quarters of the byte so that it does not matter which quarter the chip picks. Then the tile fetch that follows is steered to the sheet the same byte names:

```js
  board.ppuRead = address => {
    const isBackground = my.backgroundFetches > 0;
    if (isBackground) my.backgroundFetches--;
    const within = address & 0x3FF, drawing = beam.y < 240 && showingAnything();

    if (isBackground && my.extraStyle === 1) {
      const sheet = (extra[my.lastTile] & 0x3F) | (my.highBits << 6);
      return cart.pictures[place(sheet * 4 + ((address >> 10) & 3)) + within];
    }
    const tallSprites = (ppu.control & 0x20) !== 0;
    const useBackground = tallSprites && drawing ? isBackground : my.backgroundWrittenLast;
    return cart.pictures[(useBackground ? my.backgroundWindow : board.pictureWindow)[address >> 10] + within];
  };
```

The first half is the per-tile sheet. The second half is the choice between the two sets from the section before.

### Counting lines by watching

Board 4 counted lines through one address wire, and a game had to arrange its tile sheets to suit. This board watches the whole pattern of the chip's fetches. At the end of every line the chip reads the same table address three times running, which it does at no other time, and the board takes that as the start of a line. It works however the sheets are arranged.

We do not model the three reads. §#dot calls `startOfLine` on dot 4 of every line it draws, which is when the real board would have finished noticing.

```js
  board.startOfLine = y => {
    my.backgroundFetches = 0;
    if (y >= 240) { my.inFrame = false; return; }
    if (!my.inFrame) { my.inFrame = true; my.linesSeen = 0; }
    else if (++my.linesSeen === my.lineWanted) my.pending = true;
    board.wantsInterrupt = my.pending && my.armed;
  };
```

The game names a line, and the interrupt arrives at the start of that line: no counting down, no reloading, and the counter starts itself afresh at the top of each picture.

### The mailboxes

Last, the registers. They live from `$5000` to `$5FFF`, below the save memory, where no board so far has had anything. A plain board passes writes above `$8000` to `command` and ignores the rest, so this board replaces `cpuRead` and `cpuWrite` outright.

```js
  const plainRead = board.cpuRead;
  board.cpuRead = address => {
    if (address >= 0x8000) {
      const at = my.memoryAt[(address >> 13) & 3];
      return at < 0 ? plainRead.call(board, address) : memory[at + (address & 0x1FFF)];
    }
    if (address >= 0x6000) return memory[((my.program[0] & 7) << 13) + (address & 0x1FFF)];
    if (address >= 0x5C00) return my.extraStyle >= 2 ? extra[address & 0x3FF] : 0;
    if (address === 0x5205) return (my.factors[0] * my.factors[1]) & 0xFF;
    if (address === 0x5206) return (my.factors[0] * my.factors[1]) >> 8;
    if (address !== 0x5204) return 0;

    runPictureChip();
    const news = (my.pending ? 0x80 : 0) | (my.inFrame && beam.y < 240 && showingAnything() ? 0x40 : 0);
    my.pending = board.wantsInterrupt = false;
    return news;
  };

  board.cpuWrite = (address, value) => {
    if (address >= 0x8000) {
      const at = my.memoryAt[(address >> 13) & 3];
      if (at >= 0) memory[at + (address & 0x1FFF)] = value;
      return;
    }
    if (address >= 0x6000) memory[((my.program[0] & 7) << 13) + (address & 0x1FFF)] = value;
    else if (address >= 0x5C00) { if (my.extraStyle < 3) extra[address & 0x3FF] = value; }
    else if (address === 0x5100) my.programStyle = value & 3;
    else if (address === 0x5101) my.pictureStyle = value & 3;
    else if (address === 0x5104) my.extraStyle = value & 3;
    else if (address === 0x5105) board.mirroring = [0, 2, 4, 6].map(shift => (value >> shift) & 3);
    else if (address === 0x5106) fill.fill(value, 0, 960);
    else if (address === 0x5107) fill.fill((value & 3) * 0x55, 960);
    else if (address >= 0x5113 && address <= 0x5117) my.program[address - 0x5113] = value;
    else if (address >= 0x5120 && address <= 0x5127) { my.spriteSheets[address - 0x5120] = value | (my.highBits << 8); my.backgroundWrittenLast = false; }
    else if (address >= 0x5128 && address <= 0x512B) { my.backgroundSheets[address - 0x5128] = value | (my.highBits << 8); my.backgroundWrittenLast = true; }
    else if (address === 0x5130) my.highBits = value & 3;
    else if (address === 0x5203) my.lineWanted = value;
    else if (address === 0x5204) { my.armed = (value & 0x80) !== 0; board.wantsInterrupt = my.pending && my.armed; }
    else if (address === 0x5205 || address === 0x5206) my.factors[address - 0x5205] = value;
    showProgramWindows();
    showPictureWindows();
  };

  board.freeze = () => my;
  board.thaw = frozen => Object.assign(my, frozen);
  showProgramWindows();
  showPictureWindows();
};
```

Most of this is a list. Three entries are worth a sentence.

`$5204` is the line counter's news: one bit for *an interrupt is waiting* and one for *a picture is being drawn right now*. Reading it clears the first. Before answering, the board brings the picture chip up to the present, for the reason every mailbox in "Counting dots" does.

`$5205` and `$5206` are a multiplier. Write two bytes and read back their sixteen-bit product. The 6502 cannot multiply, and doing it with shifts and adds costs a hundred cycles or more, so for a strategy game full of arithmetic this was worth a corner of the chip.

The extra memory at `$5C00` has four styles, and they decide who may touch it. In the first two it belongs to the picture: the processor can write it and cannot read it back. In the third it is ordinary memory, readable and writable. In the fourth it can only be read.

### What is missing, and a warning

Two parts of the real board are not here. It has two more pulse voices and a channel for raw samples, heard only on a Japanese console, like the voices in the last chapter. And it can split the screen down a vertical line, with the left side scrolling separately, which two games used.

The warning is about evidence. The banks, the tables, the multiplier, the line counter and the per-tile palettes are each checked by a test in "How we know it works", against cartridges those tests build for themselves, and the board has been watched running the three small programs the community has written to exercise it. No test here has run a real game on this board, and the same is true of the three boards in the chapter before.

## Where the colours come from

"How pictures are stored" gave the television's 64 colours as a table of numbers and did not say where the numbers came from. And the mask byte at `$2001` has eight switches, of which the book has used four: show the background, show the sprites, and the two that hide the left edge. The other four change the colour of the whole picture. The table and the switches have one explanation, and this chapter gives it, because the way this console makes colour is unlike any machine since.

The picture chip does not know what red is. It has no red, green and blue outputs. It has one pin, and on that pin it makes the signal a television of 1983 expected to find coming down an aerial. Colour in that signal is a matter of *timing*.

### One wire, three numbers

A black-and-white signal is a voltage that goes up for bright and down for dark. Colour was added to it later, in a way that old sets could ignore. A fast ripple is laid on top of the brightness, 3.58 million waves a second. How tall the ripple is says how strong the colour is. *When* its peaks arrive, measured against a short burst of plain ripple sent at the start of every line, says which colour.

The picture chip makes its ripple the cheapest way there is. Its master clock ticks twelve times in one wave of the ripple. So it has twelve square waves on hand, each up for six ticks and down for six, each starting one tick later than the last. A colour number's low four bits choose one of them. That gives twelve hues, numbered 1 to 12. Hue 0 leaves the output high all the time, which is no ripple at all, so it makes greys and white. Hue 13 leaves it low, for darker greys. Hues 14 and 15 are black.

The top two bits of the colour number choose a pair of voltages for the wave to swing between. That is the whole palette: four rows of brightness, twelve hues across, and a few greys.

```js replaces #television
const lowVolts = [0.350, 0.518, 0.962, 1.550];
const highVolts = [1.094, 1.506, 1.962, 1.962];
const blackVolts = 0.518, whiteVolts = 1.962;

function waveIsUp(hue, twelfth) { return (hue + twelfth + 8) % 12 < 6; }

function signalAt(number, tint, twelfth) {
  const hue = number & 15, row = hue > 13 ? 1 : number >> 4;
  const high = hue > 12 ? lowVolts[row] : highVolts[row];
  const low = hue === 0 ? highVolts[row] : lowVolts[row];

  let volts = waveIsUp(hue, twelfth) ? high : low;
  const dimmed = (tint & 1 && waveIsUp(12, twelfth)) || (tint & 2 && waveIsUp(4, twelfth)) || (tint & 4 && waveIsUp(8, twelfth));
  if (dimmed) volts *= 0.746;
  return (volts - blackVolts) / (whiteVolts - blackVolts);
}

const orangeWave = Float64Array.from({ length: 12 }, (_, twelfth) => 1.6 * Math.cos(Math.PI * twelfth / 6));
const purpleWave = Float64Array.from({ length: 12 }, (_, twelfth) => 1.6 * Math.sin(Math.PI * twelfth / 6));

function channel(amount) { return Math.round(255 * Math.min(1, Math.max(0, amount))); }

function colourFrom(brightness, orange, purple) {
  const red   = channel(brightness + 0.946882 * orange + 0.623557 * purple);
  const green = channel(brightness - 0.274788 * orange - 0.635691 * purple);
  const blue  = channel(brightness - 1.108545 * orange + 1.709007 * purple);
  return 0xFF000000 | (blue << 16) | (green << 8) | red;
}

function colourFromSignal(number, tint) {
  let brightness = 0, orange = 0, purple = 0;
  for (let twelfth = 0; twelfth < 12; twelfth++) {
    const level = signalAt(number, tint, twelfth) / 12;
    brightness += level;
    orange += level * orangeWave[twelfth];
    purple += level * purpleWave[twelfth];
  }
  return colourFrom(brightness, orange, purple);
}
```

`lowVolts` and `highVolts` are the four pairs, measured on the chip's pin. `waveIsUp` says whether the square wave for a hue is up on a given tick. `signalAt` is the chip's side of the bargain: the voltage on the pin for one colour number at one tick, on a scale where black is 0 and white is 1.

`colourFromSignal` plays the television. It walks the twelve ticks of one wave and does to them what the set's circuits do. The average of the twelve voltages is the brightness. Multiplying by a cosine and a sine in step with the ripple, and averaging, gives two more numbers that say how much ripple there is and when it peaks. Television engineers call the pair I and Q. We call them `orange` and `purple`, because more of the first pushes a colour towards orange and away from blue, and more of the second pushes it towards purple and away from green. `colourFrom` is the standard recipe for turning those three numbers into red, green and blue.

The 1.6 is the *colour* knob on the front of the set. Turned down to zero it gives a black-and-white picture. We have set it where the result agrees with the table this block replaces. The two never differ by more than 6 parts in 255, which is why the picture has not visibly changed.

Square waves are also why the palette looks as it does: strong, slightly sour colours, no true red, two columns of blue. Nobody chose them. They are what twelve evenly spaced delays come out as.

### Tint and grey

Now the four switches. They are the only way a game can alter the whole picture with a single write.

| Bit of `$2001` | What it does |
|---|---|
| 0 | Grey: every colour loses its hue |
| 5 | Tint red: green and blue are dimmed |
| 6 | Tint green: red and blue are dimmed |
| 7 | Tint blue: red and green are dimmed |

The grey switch forces the low four bits of the colour number to zero. That makes every colour hue 0, the one with no ripple, so what is left is the brightness alone: one of four greys.

The tint switches work on the signal. Each one pulls the voltage down by about a quarter during six of the twelve ticks, the six where one particular hue would be up. A wave that is lower for half its length is dimmer on average. It has also had a ripple added to it, timed opposite to the hue that was pulled down. So "tint red" does not add red. It takes away green and blue, and the picture gets darker as well as redder. With all three switches on, every tick is pulled down and the lean cancels: the picture only dims, which games use for a fade or for a pause screen.

The middle of `signalAt` is that rule. The next block uses it to work out eight palettes once, when the page loads: one for each combination of the three tints, the plain one first. `colourOf` then looks up the same slot as before in whichever table the switches choose.

```js #tints replaces #colour
const tints = [];
for (let tint = 0; tint < 8; tint++)
  tints.push(Uint32Array.from({ length: 64 }, (_, number) => colourFromSignal(number, tint)));

function colourOf(slot) {
  const keep = ppu.mask & 0x01 ? 0x30 : 0x3F;
  return tints[ppu.mask >> 5][ppu.palette[slot] & keep];
}
```

Because `colourOf` is asked afresh for every dot in `showDot`, a game can change the tint part-way down the screen and it takes hold on the very dot. The classic use is water: tint blue from a certain line down, and everything below it is under the surface, sprites and all, at no cost in palettes.

European consoles wire the red and green switches the other way round. "Fifty hertz" deals with that.

This chapter made one simplification, and it is a large one. It asked what colour a television shows when the same colour number goes on for ever. Pixels do not go on for ever. The next chapter asks what happens at the edges.

## What the television does to it

Every picture this book has drawn so far is made of clean squares. No player in 1988 ever saw one. They saw what a television made of the signal, and the television could not follow it.

The trouble is in the last chapter's numbers. Colour is a ripple, and the set finds a colour by watching the ripple for a whole wave or more. But a pixel does not last a whole wave. It lasts eight ticks of the chip's clock and a wave takes twelve. By the time the set has seen enough of one pixel to know its colour, the next pixel has begun.

So the set is always looking at a stretch of signal that belongs to two or three pixels, and reporting one colour for it. Three things follow, and anyone who played on a real set will know all three.

- **Colours spread sideways.** A red pixel between two blue ones is not red. It is whatever the set makes of some red and some blue.
- **Edges grow fringes.** Where the brightness jumps, as at the edge of a white letter, the jump itself looks to the set like a moment of ripple. It paints a sliver of colour there that is in neither pixel.
- **Fine patterns melt.** A checkerboard of two colours changes faster than the set can follow, and it shows one colour that is neither. Artists knew, and used it to get colours and shadings the palette does not have.

### Keeping what was sent

To play the television we need what went down the wire, not what we decided it looked like. So for every dot the machine keeps the colour number and the tint that were sent. This is the `record` that `showDot` has been calling since "Counting dots".

```js
const sent = new Uint16Array(256 * 240);
const startOfWave = new Uint8Array(240);

function record(x, y, slot) {
  const number = ppu.palette[slot] & (ppu.mask & 0x01 ? 0x30 : 0x3F);
  sent[y * 256 + x] = (ppu.mask >> 5) * 64 + number;
  if (x === 0) startOfWave[y] = beam.dotsDone * 8 % 12;
}

const signals = [];
for (let tint = 0; tint < 8; tint++)
  signals.push(Float32Array.from({ length: 64 * 12 }, (_, n) => signalAt(Math.floor(n / 12), tint, n % 12)));
```

There is one more thing to keep, and it is the subtle one. The ripple does not start afresh on every line. It runs on from the moment the console is switched on, and a line is 341 dots, which is not a whole number of waves. So each line begins a third of a wave later than the line above, and each picture begins somewhere else again. `startOfWave` notes, for each line, how far through a wave the ripple was at the line's first dot. It works that out from the count of every dot since power-on, which "Counting dots" has been keeping in `beam.dotsDone`.

`signals` is `signalAt` from the last chapter worked out ahead of time: for each tint and each colour number, the voltage at each of the twelve ticks.

### Playing the set

```js
const ticksInLine = 24 + 256 * 8 + 24;
const brightnessSoFar = new Float64Array(ticksInLine);
const orangeSoFar = new Float64Array(ticksInLine);
const purpleSoFar = new Float64Array(ticksInLine);

function television(picture) {
  for (let y = 0; y < 240; y++) {
    let twelfth = startOfWave[y], tick = 24, brightness = 0, orange = 0, purple = 0;
    for (let x = 0; x < 256; x++) {
      const code = sent[y * 256 + x], signal = signals[code >> 6], from = (code & 63) * 12;
      for (const end = tick + 8; tick < end; tick++) {
        const level = signal[from + twelfth];
        brightnessSoFar[tick] = brightness += level;
        orangeSoFar[tick] = orange += level * orangeWave[twelfth];
        purpleSoFar[tick] = purple += level * purpleWave[twelfth];
        if (++twelfth === 12) twelfth = 0;
      }
    }
    brightnessSoFar.fill(brightness, tick);
    orangeSoFar.fill(orange, tick);
    purpleSoFar.fill(purple, tick);

    for (let x = 0; x < 256; x++) {
      const middle = 24 + x * 8 + 3;
      picture[y * 256 + x] = colourFrom((brightnessSoFar[middle + 6] - brightnessSoFar[middle - 6]) / 12,
                                        (orangeSoFar[middle + 12] - orangeSoFar[middle - 12]) / 24,
                                        (purpleSoFar[middle + 12] - purpleSoFar[middle - 12]) / 24);
    }
  }
}
```

The first loop walks along one line of signal, eight ticks to a pixel, 2,048 ticks to a line, with room for a little black before and after. Each pixel's stretch is cut from that colour's wave at wherever the ripple has got to, so two pixels of the same colour side by side join up into one unbroken wave.

As it goes it keeps three running totals: of the signal, and of the signal multiplied by each of the two waves from the last chapter. The totals are a way to avoid work. The sum of any stretch of the line is the total at its end less the total just before its start, so the second loop can ask for the sum of twenty-four ticks with one subtraction and never add anything up twice.

The second loop is the set. For each pixel of the picture it looks at the signal around the middle of that pixel and does what `colourFromSignal` did: averages for brightness, and averages the two products for colour. The difference is that the stretch it looks at is no longer all one colour. Brightness is taken from twelve ticks, which is one whole wave and so a pixel and a half. Colour is taken from twenty-four, which is three pixels. A real set is blurrier about colour than about brightness in just this way, and the standard was designed around the fact that eyes are too.

Where the picture is one flat colour, every stretch is all one colour, and the answer is exactly the one in the last chapter's table. That is checked by a test. Everything interesting happens at edges.

### Why the fringes crawl

Look closely at the edge of anything on a real set and the fringe is not still. It creeps.

That is `startOfWave`. The same white letter on a black ground gets a different fringe on each of three lines running, because the ripple is a third of a wave further on each time. A vertical edge comes out as a faint diagonal weave. And because a frame is not a whole number of waves either, the weave is in a different place in the next picture.

Now the missing dot from "The last cycle of an instruction" can be seen doing its job. A frame is two thirds of a wave short of a whole number, so with every frame the same length the pattern would take three frames to come round, and the eye would see it climbing steadily. With one dot dropped from every other frame, the pattern comes round in two. It flips between two positions sixty times a second, too fast to follow, and the eye settles on the average. Nintendo could not get rid of the weave, so they made it flicker.

### On the page

```js host
let blurred = false;

document.getElementById("television").addEventListener("click", event => {
  blurred = !blurred;
  event.target.textContent = blurred ? "Clean squares" : "Television";
  canvas.focus();
});
```

Press Television in the console beside this text and `paint` hands the picture to the function above. Look at the mortar between the bricks, which picks up colours that are not in the palette. Then swap to the second cartridge and look at the water. Its deep part is a checkerboard of two blues, drawn that way on purpose. Through the set the squares are gone, and what is left is a blue between the two, with a faint slanting grain, that is not in the console's palette.

This is a plain set, and three things about it are simpler than the real one. It gives one colour for each pixel, where a real tube has no pixels and shows the blur at a finer grain than this. It filters with the simplest filter there is, an average, where real sets used several designs that differ in how sharp they are and how much fringe they leave. And it treats a European console the same way, though the European signal is built differently: it reverses the ripple on every other line, which cancels most of the fringes, at the cost of colours that smear downwards a little instead.

## What the speaker does to it

The picture got a television, and the sound deserves the same care. `samples` holds what the sound chip puts on its two pins. Nobody ever heard that. Between the pins and the socket on the back of the console there is a small circuit of resistors and capacitors, and it changes the sound in three ways.

- **It cannot pass a steady level.** A capacitor in the path blocks anything that does not change. This matters more than it sounds. The chip's output never goes below zero, so a note is a wave sitting on top of a steady push, and the fifth voice can park the level anywhere. Without the capacitor the loudspeaker's cone would be held off-centre the whole time, and would jump whenever the sound was switched on or off.
- **It thins the bass.** A second capacitor does the same again, more fiercely. Everything below about 440 hertz, the A above middle C, is turned down, and the lower the note the more it loses. The triangle voice plays down there. On a console its bass is a good deal quieter than the numbers coming out of the chip suggest.
- **It dulls the top.** Above about 14,000 hertz the sound falls away. That takes the hardest edge off the square waves.

Each of the three is the simplest filter there is: one resistor and one capacitor. Such a filter is described by one number, the frequency at which it has turned the sound down by about a third. It needs to remember only the last sample that went in and the last that came out.

```js
function makeFilter(hertz, keepsHigh) {
  const share = 1 / (1 + 2 * Math.PI * hertz / SAMPLE_RATE);
  let before = 0, after = 0;
  return sample => {
    after = keepsHigh ? share * (after + sample - before) : after + (1 - share) * (sample - after);
    before = sample;
    return after;
  };
}

const circuit = [makeFilter(90, true), makeFilter(440, true), makeFilter(14000, false)];

function speaker(sound) {
  for (let n = 0; n < sound.length; n++) for (const filter of circuit) sound[n] = filter(sound[n]);
}
```

The filter that keeps high sounds looks at how much the input has *changed* since the last sample, adds that to what it last said, and lets the total leak away a little. A steady input stops changing, so nothing is added and the leak takes the output to zero. The filter that keeps low sounds does the opposite. It moves part of the way from what it last said towards the input, so it cannot follow anything that wiggles quickly.

`speaker` passes a batch of samples through all three, in place. `playSamples` in "Turning it on" calls it on each frame's sound just before handing it to the browser. The machine's own `samples` are left as the chip made them until then, which is what the tests want to measure.

These are the numbers for the American console. The Japanese one has a simpler circuit: one filter that blocks the steady level, at 37 hertz, and nothing else. The same tune has more bass on a Japanese machine, and people who grew up on either side tend to think theirs is the right one.

## Fifty hertz

Everything so far describes the console sold in Japan and the Americas. The one sold in Europe and Australia from 1986 looks the same and is a different machine inside, because the televisions were different.

A television of that time drew one picture for every swing of the electricity in the wall. In the Americas and Japan that is sixty a second. In Europe it is fifty. A European set also draws more lines in each picture, since it has more time to draw them. So Nintendo made a second picture chip that counts 312 lines where the first counts 262, and a second processor to go with it.

| | Americas, Japan | Europe |
|---|---|---|
| Frames a second | 60.1 | 50.0 |
| Lines in a frame | 262 | 312 |
| Lines of vertical blank | 20 | 70 |
| Processor cycles a second | 1,789,773 | 1,662,607 |
| Dots for each processor cycle | 3 | 3.2 |

The last row is the awkward one. Both chips in a console are driven from one crystal, each dividing its ticking down by a whole number. In the American console the processor divides by 12 and the picture chip by 4, so there are exactly three dots to a cycle. In the European one the numbers are 16 and 5. Three dots, three dots, three dots, three dots, four dots, and round again.

That is why `runPictureChip` in "Counting dots" multiplies and rounds down, when it could have simply run three dots for each cycle. With 3.2 in `dotsPerCycle` the same line of code gives the same uneven rhythm as the hardware.

The sound chip is the same design run from a slower clock, which would make every note about a semitone flat and every drum longer. Nintendo corrected the tables that could be corrected: the metronome's beat times, the noise voice's periods and the fifth voice's speeds are all different. The pulse and triangle voices have no table to fix. A game has to store different period numbers for Europe, and plenty did not, so plenty of European games play a little flat.

```js
const america = {
  linesPerFrame, dotsPerCycle, processorHz, skipsADot,
  beatTimes: [...beatTimes], noisePeriods: [...noisePeriods], samplerPeriods: [...samplerPeriods],
};
const europe = {
  linesPerFrame: 312, dotsPerCycle: 3.2, processorHz: 1662607, skipsADot: false,
  beatTimes: [8313, 16627, 24939, 33253, 41565],
  noisePeriods: [4, 8, 14, 30, 60, 88, 118, 148, 188, 236, 354, 472, 708, 944, 1890, 3778],
  samplerPeriods: [398, 354, 316, 298, 276, 236, 210, 198, 176, 148, 132, 118, 98, 78, 66, 50],
};
let region = "america";
```

The American numbers are not written out again. They are whatever the book has said up to this point, collected. `skipsADot` is the missing dot from "The last cycle of an instruction", which the European chip does not have.

```js
function chooseRegion(name) {
  if (name === region) return;
  region = name;
  const standard = name === "europe" ? europe : america;
  ({ linesPerFrame, dotsPerCycle, processorHz, skipsADot } = standard);
  beatTimes.splice(0, 5, ...standard.beatTimes);
  noisePeriods.splice(0, 16, ...standard.noisePeriods);
  samplerPeriods.splice(0, 16, ...standard.samplerPeriods);

  for (const table of [tints, signals]) {
    [table[1], table[2]] = [table[2], table[1]];
    [table[5], table[6]] = [table[6], table[5]];
  }

  beam.y = beam.dot = 0;
  beam.dotsDone = Math.floor(cpu.clock * dotsPerCycle);
}
```

The two swaps in the middle are the promise made at the end of "Where the colours come from". The European picture chip has its red and green tint switches crossed, so we cross the tables, both the table of colours and the table of signals behind it.

The last two lines are housekeeping. The beam might be on line 300 of a frame that now has 262, and the count of dots owed was worked out at the old rate.

### Which console does a cartridge want?

This is harder than it should be. The sixteen-byte header from "The cartridge" was designed by people who were not thinking about Europe. A newer form of the header has a byte for it, and the old form has a single bit that almost nobody set.

```js
function regionOf(file) {
  const newHeader = (file[7] & 0x0C) === 0x08;
  const european = newHeader ? (file[12] & 3) === 1 : (file[9] & 1) === 1;
  return european ? "europe" : "america";
}
```

`insertCartridge` asks this of every file. Since the answer is so often missing, the page also looks for `(Europe)` or `(E)` in the file's name, which is how collectors label them, and has a button to switch by hand. Both are in the next chapter.

### What a game sees

A game written for sixty frames a second and run at fifty is slow: everything that moves a fixed distance per frame moves at five sixths of its speed, and the music drags. Many European releases were exactly that. The careful ones were adjusted, and those run too fast and too sharp on an American console.

The difference that breaks games outright is the vertical blank. Seventy lines against twenty is three and a half times as long with the beam off, which is three and a half times as much work a game can do on the picture each frame. A game written in Europe that uses all of that time will run out of it on an American console and scribble on the screen. Some of the games with a reputation for being glitchy in emulators are only being run on the wrong console.

## Turning it on

Inserting a cartridge builds its board, decides which of the two consoles it wants, clears the console's memory, and wakes the processor. If the cartridge has a battery and a saved game is handed in with it, the save goes back into its memory first; the chapter after this one says where saves are kept. From then on, calling `runFrame` sixty times a second is the whole job.

The sound chip is woken ten cycles before the processor. The processor spends its first cycles finding its start address while the sound chip's metronome is already running, and one of the test cartridges measures the gap. The reset button wakes both again and leaves memory alone. It also puts the metronome back in whichever of its two modes the game last chose, as the real chip does.

```js
function insertCartridge(file, savedGame) {
  const inserted = readCartridge(file);
  board = makeBoard(inserted);                          // a file we cannot play stops here, and the old cartridge stays in
  cartridge = inserted;
  if (savedGame && savedGame.length === cartridge.saveMemory.length) cartridge.saveMemory.set(savedGame);
  chooseRegion(regionOf(file));
  memory.fill(0);
  ppu.tables.fill(0);
  ppu.palette.fill(0);
  ppu.sprites.fill(0);
  ppu.control = ppu.mask = ppu.status = 0;
  ppu.camera = ppu.nextCamera = ppu.fineX = 0;
  ppu.halfWritten = false;
  wires = ppu.echo = 0;
  landingDot = -1;
  wakeSoundChip(0);
  Object.assign(sampler, { level: 0, interrupt: false, hasByte: false, silent: true, bitsLeft: 8 });
  cpu.a = cpu.x = cpu.y = cpu.sp = 0;
  cpu.stolenCycles = cpu.clock = soundDone = 0;
  beam.y = beam.dot = beam.dotsDone = 0;
  wakeProcessor();
}

function wakeSoundChip(metronomeSetting) {
  writeSoundChip(0x4015, 0);
  writeSoundChip(0x4017, metronomeSetting);
  metronomeInterrupt = false;
  beatTimer += 10;                                     // the sound chip is awake about ten cycles before the processor
}

function pressReset() {
  ppu.control = ppu.mask = 0;
  wakeSoundChip((fiveBeats ? 0x80 : 0) | (metronomeIsQuiet ? 0x40 : 0));
  wakeProcessor();
}
```

Everything up to this point is the machine, and none of it knows what a browser is. It needs four things from the world outside: somewhere to put `screen`, somewhere to send `samples`, someone to call `hold`, and a clock. The rest of this chapter is the glue for a web page. The blocks are marked *host* because they are the only part you would rewrite to run the machine somewhere else.

### Picture and pace

A browser calls `tick` each time the display is ready for a new image. Displays run at different speeds, so we do not assume one call means one frame. We keep count of how much real time has passed and run as many NES frames as that time has earned. How long a frame lasts follows from the numbers in "Fifty hertz": 341 dots a line, so many lines, so many dots a second. It comes to 16.64 milliseconds for an American console and 20.00 for a European one.

`paint` puts the picture on the page, either as clean squares or, if the Television button has been pressed, the way "What the television does to it" worked out.

`tick` mentions four things from chapters still to come, each one line. Time can run backwards, and every frame is kept for that purpose: "Stopping time". Controllers are asked what is pressed: "The light gun and a second player". And after the picture is painted, `showInside` may paint some more: "Looking inside".

```js host
const canvas = document.getElementById("screen");
const context = canvas.getContext("2d");
const image = context.createImageData(256, 240);
const pixels = new Uint32Array(image.data.buffer);

let playing = false, lastTime = 0, timeOwed = 0;

function frameMs() { return 1000 * 341 * linesPerFrame / (processorHz * dotsPerCycle); }

function tick(now) {
  requestAnimationFrame(tick);
  const elapsed = Math.min(now - lastTime, 100);
  lastTime = now;
  if (!playing) return;

  timeOwed += elapsed;
  while (timeOwed >= frameMs()) {
    if (rewinding) stepBack();
    else { readGamepads(); runFrame(); keepMoment(); }
    playSamples();
    timeOwed -= frameMs();
  }
  paint();
}

function paint() {
  if (blurred) television(pixels);
  else pixels.set(screen);
  context.putImageData(image, 0, 0);
  showInside();
}
requestAnimationFrame(tick);
```

### Sound

Browsers do not let a page make noise until the reader asks for it, so sound starts when the Sound button is pressed. After each frame we wrap that frame's samples in a small buffer and schedule it to play immediately after the previous one.

```js host
let audio = null, soundOn = false, soundClock = 0;

function playSamples() {
  const ready = soundOn && audio.state === "running" && samples.length > 0;
  if (!ready || soundClock > audio.currentTime + 0.25) { samples.length = 0; return; }

  speaker(samples);
  const buffer = audio.createBuffer(1, samples.length, SAMPLE_RATE);
  buffer.getChannelData(0).set(samples);
  samples.length = 0;

  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.connect(audio.destination);
  soundClock = Math.max(soundClock, audio.currentTime + 0.04);
  source.start(soundClock);
  soundClock += buffer.duration;
}

document.getElementById("sound").addEventListener("click", event => {
  if (!audio) audio = new AudioContext({ sampleRate: SAMPLE_RATE });
  soundOn = !soundOn;
  if (soundOn) audio.resume(); else audio.suspend();
  event.target.textContent = soundOn ? "Sound off" : "Sound on";
});
```

On their way out the samples pass through `speaker`, which belongs to "What the speaker does to it". Among other things it removes the steady offset in the chip's output, which a loudspeaker cannot play and which would otherwise thump every time the sound starts or stops.

### Buttons

The keys work only while the screen has the keyboard's attention, so that arrow keys still scroll the book the rest of the time. Click the screen to play. There are two tables of keys because there are two controllers, and the second player's keys are on the left of the keyboard.

```js host
const keys = {
  ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
  KeyX: "a", KeyZ: "b", Enter: "start", ShiftLeft: "select", ShiftRight: "select",
};
const secondKeys = { KeyW: "up", KeyS: "down", KeyA: "left", KeyD: "right", KeyG: "a", KeyF: "b", KeyT: "start", KeyR: "select" };

function onKey(event, isDown) {
  const player = keys[event.code] ? 0 : 1;
  const button = keys[event.code] || secondKeys[event.code];
  if (!button) return;
  hold(button, isDown, player);
  event.preventDefault();
}
canvas.addEventListener("keydown", event => onKey(event, true));
canvas.addEventListener("keyup", event => onKey(event, false));
canvas.addEventListener("blur", () => { controllers[0].held = controllers[1].held = 0; });
```

### Cartridges

Choose a `.nes` file, or drag one onto the screen. The file is read inside your browser and goes nowhere else.

A file whose name says it is European switches the console to fifty hertz, and the button marked 60 Hz or 50 Hz switches it by hand, for the many files that do not say. Switching in the middle of a game is allowed. A real console cannot do it, and the game will not expect it.

```js host
const note = document.getElementById("note");

async function loadFile(file) {
  try {
    changeCartridge(new Uint8Array(await file.arrayBuffer()));
    if (/\((E|Europe|PAL|Australia)\b/i.test(file.name)) chooseRegion("europe");
    note.textContent = "Playing " + file.name;
    showRegion();
    playing = true;
    canvas.focus();
  } catch (problem) {
    note.textContent = problem.message;
  }
}

const hertz = document.getElementById("hertz");
function showRegion() { hertz.textContent = region === "europe" ? "50 Hz" : "60 Hz"; }
hertz.addEventListener("click", () => {
  chooseRegion(region === "europe" ? "america" : "europe");
  showRegion();
  canvas.focus();
});

document.getElementById("rom").addEventListener("change", event => {
  if (event.target.files[0]) loadFile(event.target.files[0]);
});
canvas.addEventListener("dragover", event => event.preventDefault());
canvas.addEventListener("drop", event => {
  event.preventDefault();
  if (event.dataTransfer.files[0]) loadFile(event.dataTransfer.files[0]);
});

document.getElementById("reset").addEventListener("click", () => { pressReset(); canvas.focus(); });
document.getElementById("pause").addEventListener("click", event => {
  playing = !playing;
  event.target.textContent = playing ? "Pause" : "Resume";
});
```

One thing is still missing: a cartridge in the slot when the book opens. The appendix makes one.

## Batteries

The Legend of Zelda was the first game on this console that could be put down and picked up again a week later. It did it with the plainest possible trick. The cartridge has 8K of ordinary memory at `$6000`, which "The cartridge" has been calling `saveMemory`, and soldered next to it is a coin battery. When the console is switched off the battery keeps that one chip powered. The game is not saved anywhere. Its memory is simply never turned off.

Bit 1 of byte 6 in the header says whether the battery is there, and `readCartridge` in §#header has been noting it down as `battery`. Without one, the memory at `$6000` is still present on many boards. It is just scratch space, and forgets like any other.

For us the battery is a promise to make across visits: hand the same 8K back the next time the same cartridge goes in. The machine's part is small. It gives the memory out, and it accepts it back when a cartridge is inserted, which is the second argument `insertCartridge` has taken since the last chapter.

```js
let cartridge = null;

function batteryMemory() {
  return cartridge && cartridge.battery ? cartridge.saveMemory : null;
}
```

The rest is the page's job. A browser offers a small store of text that survives the page being closed, and that is our battery.

Two questions need answers. *Which* cartridge is this? Files have names, but names change, so we take a fingerprint of the contents instead: a number worked out from every byte, which will be the same next time and different for a different game. And how do 8,192 bytes go into a store that holds only text? Encoded in base 64, which spends four letters on every three bytes.

```js host
let saveKey = "", lastSaved = "";

function fingerprint(bytes) {
  let print = 0x811C9DC5;
  for (const byte of bytes) print = Math.imul(print ^ byte, 0x01000193) >>> 0;
  return print.toString(16);
}

function keepSave() {
  const memory = batteryMemory();
  if (!memory) return;
  const text = btoa(String.fromCharCode(...memory));
  if (text === lastSaved) return;
  try { localStorage.setItem(saveKey, text); lastSaved = text; } catch (refused) {}
}

function changeCartridge(file) {
  keepSave();                                          // the cartridge coming out keeps what it has
  const key = "literate-nes:" + fingerprint(file);
  let text = "";
  try { text = localStorage.getItem(key) || ""; } catch (refused) {}
  insertCartridge(file, text ? Uint8Array.from(atob(text), letter => letter.charCodeAt(0)) : null);
  saveKey = key;                                       // only now: a file that was refused never gets this far
  lastSaved = text;
  forgetMoments();
}

setInterval(keepSave, 3000);
addEventListener("pagehide", keepSave);
```

A real cartridge saves at the instant the game writes, because the write *is* the save. We look every three seconds and once more as the page closes, and write only if something changed. Some browsers refuse the store altogether, in a private window for instance. Then the battery is flat, and the game plays on without it.

Three seconds is long enough to lose something, so there is a third moment to look: when a cartridge comes out. Every cartridge on this page goes in through `changeCartridge`, whether it was chosen as a file, dragged onto the screen or swapped by a button. It keeps the old cartridge's memory first, under the old cartridge's name, and takes up the new name only once the new cartridge is in. The order matters twice. Change the name first and the last three seconds of the old game are written nowhere. Change it before a file that turns out not to be a cartridge, and the old game goes on playing while its saves are filed under the wrong name.

`forgetMoments` belongs to "Stopping time": a new cartridge has no past to rewind into. The save never leaves your browser, and nothing but this page can read it.

## The light gun and a second player

The second controller port has been half-built since "Eight buttons, one wire". `readController` already takes a number that says which port is being read, and there have been two entries in `controllers` all along. This chapter plugs things into the second port: another player, or a gun.

### A gun that cannot aim

The console's light gun looks as though it tells the game where it is pointing. It cannot. Inside the barrel there is a lens and one light sensor, and the sensor answers one question: *is the spot I am pointed at bright right now?* There is a trigger, and that is everything.

The game does the rest. When the trigger is pulled it paints the whole screen black for one frame. On the next it paints a white box where a target is, and asks the gun if it sees light. Dark, then bright, means a hit. With two targets it shows two boxes on two frames, one after the other, and sees which frame the gun answers on. The black frame is there to stop a player from winning by pointing at a light bulb.

A flash that short is visible because of how the old television made its picture. A single spot of light swept across the glass, line after line, and each point glowed for a fraction of a millisecond after the spot passed. The sensor is quick enough to catch that glow, and its circuit holds the answer for about as long as the beam takes to draw twenty more lines. This is why the gun does nothing on a modern flat set. There is no moving spot, and the picture arrives late.

```js
const gun = { pluggedIn: false, x: 0, y: 0, trigger: false };

function gunSeesLight() {
  runPictureChip();
  const linesSince = beam.y - gun.y;
  const beamHasPassed = linesSince > 0 || (linesSince === 0 && beam.dot > gun.x);
  if (!beamHasPassed || linesSince > 20) return false;
  const colour = screen[gun.y * 256 + gun.x];
  return (colour & 0xFF) + ((colour >> 8) & 0xFF) + ((colour >> 16) & 0xFF) > 600;
}

function readGun() {
  if (!gun.pluggedIn) return 0;
  return (gunSeesLight() ? 0 : 0x08) | (gun.trigger ? 0x10 : 0);
}
```

We have a `beam`, so we can ask the same question. `gunSeesLight` brings the picture chip up to the present, and then says yes if the beam has passed the place the gun is aimed at, not more than twenty lines ago, and what it drew there was bright. `screen` holds the colours as the television got them, so "bright" is a sum of red, green and blue.

`readGun` is the call that has been at the end of `readController` since that chapter. The gun answers on two wires of the second port, with its sense upside down: bit 3 is set when the gun sees *nothing*. Bit 4 is the trigger.

On the page, the pointer is the gun. A button plugs it in, and from then on the game is told where the pointer is over the screen and whether a button is down.

```js host
const gunSwitch = document.getElementById("gunSwitch");
gunSwitch.addEventListener("click", () => {
  gun.pluggedIn = !gun.pluggedIn;
  gunSwitch.textContent = gun.pluggedIn ? "Unplug gun" : "Light gun";
  canvas.style.cursor = gun.pluggedIn ? "crosshair" : "";
  canvas.focus();
});

canvas.addEventListener("pointermove", event => {
  const box = canvas.getBoundingClientRect();
  gun.x = Math.max(0, Math.min(255, Math.floor((event.clientX - box.left) * 256 / box.width)));
  gun.y = Math.max(0, Math.min(239, Math.floor((event.clientY - box.top) * 240 / box.height)));
});
canvas.addEventListener("pointerdown", () => { gun.trigger = true; });
addEventListener("pointerup", () => { gun.trigger = false; });
```

### A second player

The second player needs nothing new inside the machine. They need keys. `onKey` in "Turning it on" looks a key up in two tables, and a key found in the second one is held on controller 1: W, A, S and D for directions, G and F for the two buttons.

Two people at one keyboard is cramped, and many keyboards cannot report more than a few keys held at once. So the page also reads real controllers.

```js host
const padWiring = { a: 1, b: 0, select: 8, start: 9, up: 12, down: 13, left: 14, right: 15 };
const padWas = [{}, {}];

function readGamepads() {
  if (!navigator.getGamepads) return;
  let player = 0;
  for (const pad of navigator.getGamepads()) {
    if (!pad || pad.mapping !== "standard" || player > 1) continue;
    for (const button in padWiring) {
      const pressed = pad.buttons[padWiring[button]].pressed;
      if (pressed !== padWas[player][button]) hold(button, pressed, player);
      padWas[player][button] = pressed;
    }
    player++;
  }
}
```

Browsers number the buttons of a controller in a standard order, and `padWiring` says which number is which of our eight. The lower face button is B and the right-hand one is A, to match where they sit on the original. The first controller the browser reports is the first player, and the second is the second.

A controller cannot tell the page that a button was pressed. The page has to ask, so `tick` calls `readGamepads` before every frame. It passes on only what has changed since the last time it asked, so that a controller lying untouched on the desk does not let go of the keys somebody is holding on the keyboard.

## Stopping time

A console cannot be paused from outside. Its state is spread across thousands of wires that hold their charge only while the clock runs. Ours is a few arrays and a few dozen numbers, and anything like that can be copied. Copy all of it, and the copy is a moment the machine can be sent back to.

This is the first chapter about something no console could do, and the code is short. The hard part is the word *all*. A machine that comes back with one number missing does not crash. It carries on slightly wrong: a note that never stops, a split screen one line low. So the work in this chapter is mostly a list.

```js
function parts() {
  return {
    memory, cpu, ppu, beam, pulses, triangle, noise, sampler, shortlist,
    saveMemory: cartridge.saveMemory,
    pictures: cartridge.picturesCanChange ? cartridge.pictures : [],
    programWindow: board.programWindow, pictureWindow: board.pictureWindow,
  };
}

function freeze() {
  return structuredClone({
    region, parts: parts(), wiring: board.mirroring, asking: board.wantsInterrupt, private: board.freeze(),
    loose: [controllers[0].cells, controllers[1].cells, latchOpen,
            beat, beatTimer, fiveBeats, metronomeInterrupt, metronomeIsQuiet, soundDone, sampleClock, evenCycle,
            frameIsOdd, wireIsHigh, blankIsQuiet, shortlisted, zeroIsListed, overflowAt, wires, landingDot, landingCamera],
  });
}

function pour(from, into) {
  for (const key in from) {
    if (ArrayBuffer.isView(from[key])) into[key].set(from[key]);
    else if (typeof from[key] === "object" && from[key] !== null) pour(from[key], into[key]);
    else into[key] = from[key];
  }
}

function thaw(frozen) {
  const moment = structuredClone(frozen);
  chooseRegion(moment.region);
  pour(moment.parts, parts());
  board.mirroring = moment.wiring;
  board.wantsInterrupt = moment.asking;
  board.thaw(moment.private);
  [controllers[0].cells, controllers[1].cells, latchOpen,
   beat, beatTimer, fiveBeats, metronomeInterrupt, metronomeIsQuiet, soundDone, sampleClock, evenCycle,
   frameIsOdd, wireIsHigh, blankIsQuiet, shortlisted, zeroIsListed, overflowAt, wires, landingDot, landingCamera] = moment.loose;
  lineIsStale = true;
}
```

`parts` is the first half of the list: the things that are arrays or objects. There is memory, the two chips, the beam, the four voices and the sampler, the sprite shortlist, and what the board is showing in its windows. The cartridge's program is not there, because it cannot change. Its pictures are there only if they are memory and can.

`freeze` copies them. `structuredClone` is the browser's own way to copy a thing and everything inside it, typed arrays included. Beside the parts it puts three things from the board, and then the second half of the list, `loose`: every free-standing number and switch that was declared with `let` somewhere in the book and matters from one instruction to the next.

JavaScript has no way to ask for those by name, so they are written out here, and written out again in `thaw`. This is the most fragile code in the book. A later chapter that adds a `let` and forgets to add it to both lists has broken the feature, and nothing will say so. A test in "How we know it works" stands guard: it freezes a running machine, lets it run on, thaws it, runs it again and insists on the same picture, the same clock and the same place in the program.

The boards are the reason for `board.freeze` and `board.thaw`. Each board keeps what it remembers in variables of its own, out of reach from here. So each one hands them over when asked and takes them back later. Boards 1, 4 and 9 got a line apiece for this, and the boards from "Sound on the cartridge" and "The biggest board" keep everything in one object so that they can hand over the object. A plain board remembers nothing and answers `null`.

`pour` puts a moment back. It does not swap the old arrays for the saved ones. It copies the saved bytes *into* the arrays that are already there, because the rest of the book holds on to those arrays. `memory` and `pulses` are constants and cannot be pointed anywhere else, and board 5 took a piece of `ppu.tables` for itself when it was built and would never hear of a replacement.

`thaw` clones the moment before pouring it, so that a moment can be gone back to more than once. Its last line tells the picture chip that whatever it had half-drawn belongs to another time.

What a moment leaves out is anything that is on its way out of the machine: the picture on the screen and the sound not yet played. After a thaw the screen shows the old frame until the next one is drawn.

### Backwards

A moment for a small cartridge is about fifteen thousand bytes. That is small enough to take one after every frame and keep the last ten seconds' worth.

```js host
const moments = [];
let rewinding = false, keptMoment = null;

function keepMoment() {
  moments.push(freeze());
  if (moments.length > 600) moments.shift();
}

function stepBack() {
  if (moments.length === 0) return;
  thaw(moments.pop());
  runFrame();
  samples.length = 0;
}

function forgetMoments() {
  moments.length = 0;
  keptMoment = null;
}

function rewindWhile(element, down, up, wanted = () => true) {
  element.addEventListener(down, event => { if (wanted(event)) { rewinding = true; event.preventDefault(); } });
  element.addEventListener(up, event => { if (wanted(event)) rewinding = false; });
}
rewindWhile(canvas, "keydown", "keyup", event => event.code === "Backspace");
rewindWhile(document.getElementById("rewind"), "pointerdown", "pointerup");
document.getElementById("rewind").addEventListener("pointerleave", () => { rewinding = false; });

document.getElementById("keep").addEventListener("click", () => { keptMoment = freeze(); canvas.focus(); });
document.getElementById("return").addEventListener("click", () => {
  if (keptMoment) { thaw(keptMoment); moments.length = 0; }
  canvas.focus();
});
```

`keepMoment` runs after each frame and throws away the oldest when there are more than six hundred. To go backwards, `stepBack` takes the newest moment off the pile, thaws it and runs one frame, so that there is a picture to show. That frame is thrown away with the next step back, and its sound is thrown away at once. Time runs backwards in silence.

While Backspace or the Rewind button is held, `tick` calls `stepBack` where it would have called `runFrame`. Let go, and the game carries on from wherever that was. A missed jump costs a second.

Keep and Return are the same thing without the pile. One moment is frozen when asked for, and thawed when asked for. Changing the cartridge forgets it, since a moment from one game poured into another would be nonsense.

Neither survives closing the page. A moment could be written to the browser's storage next to the battery saves, and that would take a dozen lines. We have not written them.

## Looking inside

Everything so far has shown the machine from outside: a picture and a sound. This chapter opens the lid. Because the machine is a program, looking at it while it runs costs almost nothing, and the views here are the ones this book's own mistakes were found with.

### Reading a program back

The processor reads bytes and acts on them. A *disassembler* reads the same bytes and writes down what the processor would do: `A9 05` comes back as `LDA #$05`. People who take games apart live in this view.

We already have what it needs. The table of instructions built in "The fifty-six instructions" holds each instruction's name, and for most of them the way it finds its operand. Building the listing from the same table has a pleasant result. The listing cannot disagree with the machine about what a byte means.

```js
const operandShapes = {
  imm: "#$nn", zp: "$nn", zpx: "$nn,X", zpy: "$nn,Y", izx: "($nn,X)", izy: "($nn),Y",
  abs: "$nnnn", abx: "$nnnn,X", aby: "$nnnn,Y", ind: "($nnnn)", rel: "$nnnn", acc: "A",
};
const simpleModes = { 0x20: "abs", 0x4C: "abs", 0x6C: "ind", 0x93: "izy", 0x9B: "aby", 0x9C: "abx", 0x9E: "aby", 0x9F: "aby" };

function peek(address) {
  if (address < 0x2000) return memory[address & 0x07FF];
  return address < 0x4020 ? 0 : board.cpuRead(address) ?? 0;
}

function describe(address) {
  const opcode = peek(address);
  const instruction = instructions[opcode];
  if (!instruction) return { text: "???", length: 1 };

  const mode = instruction.kind === "branch" ? "rel" : instruction.mode || simpleModes[opcode];
  const shape = mode ? operandShapes[mode] : "";
  const length = 1 + (shape.match(/nn/g) || []).length - (mode === "rel" ? 1 : 0);
  const hex = (value, digits) => value.toString(16).toUpperCase().padStart(digits, "0");

  let operand = length === 3 ? peek(address + 1) | (peek(address + 2) << 8) : peek(address + 1);
  if (mode === "rel") operand = (address + 2 + (operand < 0x80 ? operand : operand - 256)) & 0xFFFF;
  const written = shape.replace(/n+/, digits => hex(operand, digits.length));
  return { text: (instruction.name + " " + written).trim(), length };
}
```

`operandShapes` is how each way of finding an operand is written down by convention: a `#` for a value given outright, brackets for an address found through another address, `,X` for one with X added. The run of `n`s shows where the number goes and how many digits it has. That is also how `describe` knows how long an instruction is, by counting pairs of `n`s. A branch is the one cheat. It is written with the full address it would jump to, four digits, but takes only one byte in the program.

`simpleModes` fills in the few instructions that the table marks as *simple* and so have no recorded mode, though they do have operands: the jumps, and five of the undocumented ones.

`peek` is a read that changes nothing. A listing must be able to look at any address without the machine noticing, and reading a mailbox is not innocent. Reading `$2002` lowers a flag, and reading `$4016` uses up a button. So `peek` sees memory and the cartridge and reads every mailbox as zero.

The listing is checked the way the processor is. The test in "How we know it works" that follows a real console through eight thousand instructions also compares every line of this listing with the one the console's own log gives.

### Three views

The page gets a panel that folds away, and three things in it.

```js host
const inside = document.getElementById("inside");
const listing = document.getElementById("listing");
const sheetsContext = document.getElementById("sheets").getContext("2d");
const tablesContext = document.getElementById("tables").getContext("2d");
const sheetsImage = sheetsContext.createImageData(256, 144);
const tablesImage = tablesContext.createImageData(256, 240);
const sheetsPixels = new Uint32Array(sheetsImage.data.buffer);
const tablesPixels = new Uint32Array(tablesImage.data.buffer);

function tilePixel(sheet, tile, x, y) {
  const address = sheet * 0x1000 + tile * 16 + y;
  const row = at => cartridge.pictures[board.pictureWindow[at >> 10] + (at & 0x3FF)];
  return ((row(address) >> (7 - x)) & 1) | (((row(address + 8) >> (7 - x)) & 1) << 1);
}

function drawSheets() {
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 256; x++) {
      const pixel = tilePixel(x >> 7, (y >> 3) * 16 + ((x >> 3) & 15), x & 7, y & 7);
      sheetsPixels[y * 256 + x] = tints[0][ppu.palette[pixel] & 0x3F];
    }
  for (let y = 128; y < 144; y++)
    for (let x = 0; x < 256; x++) sheetsPixels[y * 256 + x] = tints[0][ppu.palette[x >> 3] & 0x3F];
  sheetsContext.putImageData(sheetsImage, 0, 0);
}

function drawTables() {
  const sheet = ppu.control & 0x10 ? 1 : 0;
  for (let y = 0; y < 240; y++)
    for (let x = 0; x < 256; x++) {
      const column = x >> 2, row = y >> 2;                           // a tile is 4 pixels across at half size
      const start = 0x2000 + (row >= 30 ? 0x800 : 0) + (column >= 32 ? 0x400 : 0);
      const tileX = column & 31, tileY = row % 30;
      const tile = pictureRead(start + tileY * 32 + tileX);
      const colourByte = pictureRead(start + 0x3C0 + (tileY >> 2) * 8 + (tileX >> 2));
      const palette = (colourByte >> (((tileY & 2) << 1) | (tileX & 2))) & 3;
      const pixel = tilePixel(sheet, tile, (x & 3) * 2, (y & 3) * 2);
      tablesPixels[y * 256 + x] = tints[0][ppu.palette[pixel ? palette * 4 + pixel : 0] & 0x3F];
    }
  tablesContext.putImageData(tablesImage, 0, 0);

  const left = ((ppu.nextCamera & 0x1F) * 8 + ppu.fineX + (ppu.nextCamera & 0x400 ? 256 : 0)) / 2;
  const top = (((ppu.nextCamera >> 5) & 0x1F) * 8 + ((ppu.nextCamera >> 12) & 7) + (ppu.nextCamera & 0x800 ? 240 : 0)) / 2;
  tablesContext.strokeStyle = "#ff4030";
  for (const x of [left, left - 256])
    for (const y of [top, top - 240]) tablesContext.strokeRect(x + 0.5, y + 0.5, 128, 120);
}

function writeListing() {
  const hex = (value, digits) => value.toString(16).toUpperCase().padStart(digits, "0");
  const rows = ["A " + hex(cpu.a, 2) + "  X " + hex(cpu.x, 2) + "  Y " + hex(cpu.y, 2) + "  SP " + hex(cpu.sp, 2)
              + "  line " + beam.y + " dot " + beam.dot];
  for (let address = cpu.pc, n = 0; n < 8; n++) {
    const { text, length } = describe(address);
    rows.push((n === 0 ? "> " : "  ") + hex(address, 4) + "  " + text);
    address = (address + length) & 0xFFFF;
  }
  listing.textContent = rows.join("\n");
}

function showInside() {
  if (!inside.open) return;
  drawSheets();
  drawTables();
  writeListing();
}

document.getElementById("oneStep").addEventListener("click", () => {
  playing = false;
  document.getElementById("pause").textContent = "Resume";
  step();
  runPictureChip();
  runSound();
  paint();
});
inside.addEventListener("toggle", paint);
```

`drawSheets` shows the two sheets of tiles the picture chip can reach at this moment, 256 tiles each, side by side, with the palette's 32 slots in a strip underneath. A tile has no colours of its own, so the sheets are drawn in the first background palette. Watching this view while a game on a bigger board runs is the quickest way to understand bank switching: the sheets flicker from one set of drawings to another as the board changes its windows.

`drawTables` shows all four tile tables at half size, as one picture of 512 by 480 squeezed into the space of the screen, with the camera's view outlined in red. The game's screen is that red box. Everything outside it is what the game has drawn and not yet shown, or shown and not yet drawn over. With horizontal wiring the bottom half repeats the top. With vertical wiring the right repeats the left. Scroll a game and the box slides and wraps round the edges.

`writeListing` puts the registers, the beam's position and the next eight instructions into text. The button under it pauses the machine and runs exactly one instruction, then brings the other two chips level so that every view is true to that instant.

`showInside` is called by `paint` after every frame, and does nothing while the panel is shut, so the views cost nothing until they are opened.

## Cheat codes

In 1990 a small plastic wedge went on sale that plugged into the console, with the game plugged into the back of it. The player typed in a code of six or eight letters from a booklet, and the game was changed: more lives, higher jumps, a different starting level. Nintendo went to court to stop it and lost.

The wedge did the least that a thing in that position could do. It sat on the wires between the processor and the cartridge and watched the addresses go by. When the processor asked for one particular address in the program, the wedge answered in the cartridge's place, with a byte of its own. That is all a code is: an address, and a byte to give there.

### Reading a code

Sixteen letters stand for the numbers 0 to 15, so each letter is four bits. Six letters are twenty-four bits: fifteen for an address in the cartridge's half of the map, eight for the byte, and one that says whether two more letters follow. The bits are stirred, so that a code does not look like an address and two codes for neighbouring bytes do not look alike. Each letter gives its low three bits to one number and its top bit to the number its neighbour belongs to.

```js
const cheatLetters = "APZLGITYEOXUKSVN";

function readCheat(code) {
  const n = [...code.toUpperCase()].map(letter => cheatLetters.indexOf(letter));
  if ((n.length !== 6 && n.length !== 8) || n.includes(-1)) throw new Error("A code is six or eight of the letters " + cheatLetters + ".");
  const last = n[n.length - 1];
  return {
    address: 0x8000 | ((n[3] & 7) << 12) | ((n[5] & 7) << 8) | ((n[4] & 8) << 8) | ((n[2] & 7) << 4) | ((n[1] & 8) << 4) | (n[4] & 7) | (n[3] & 8),
    value: ((n[1] & 7) << 4) | ((n[0] & 8) << 4) | (n[0] & 7) | (last & 8),
    wanted: n.length === 8 ? ((n[7] & 7) << 4) | ((n[6] & 8) << 4) | (n[6] & 7) | (n[5] & 8) : -1,
  };
}
```

An eight-letter code carries one more byte, `wanted`. It exists because of "Bigger cartridges". On a board that slides its windows, the address `$A005` is a different byte of the program from one moment to the next, and a code that changed all of them would wreck the game. So the longer code says what the byte ought to be before it is changed. The wedge compares, and answers only when the cartridge was about to say that.

### Putting it in

Our wedge goes where the real one went: between the processor and the board. `read` in "Wires that remember" asks `board.cpuRead` for every byte of the program. We take that function away and leave another in its place, which asks the old one and usually passes the answer on.

```js
function enterCheat(code) {
  const { address, value, wanted } = readCheat(code);
  const honest = board.cpuRead;
  board.cpuRead = asked => {
    const byte = honest.call(board, asked);
    return asked === address && (wanted < 0 || byte === wanted) ? value : byte;
  };
}
```

The wedge had room for three codes. Each call here wraps the one before, so there is room for as many as you like. They last as long as the board does, which is until the next cartridge goes in. Reset leaves them alone, and so does going back in time, since a moment from "Stopping time" is poured into the same board.

The listing in "Looking inside" reads the program through the same function, so it shows the changed instruction and not the one in the ROM.

```js host
document.getElementById("cheat").addEventListener("click", () => {
  const code = (prompt("A code of six or eight letters. For the first cartridge, try PAYALA or GTAEAP.") || "").trim();
  try {
    if (code) { enterCheat(code); note.textContent = "Code " + code.toUpperCase() + " is in until the next cartridge"; }
  } catch (problem) {
    note.textContent = problem.message;
  }
  canvas.focus();
});
```

### Where codes come from

Nobody at the company had the games' source. They did what "Looking inside" lets you do: ran the game, found the place in memory where the lives were kept, and then looked through the program for the instruction that took one away.

The best-known code of all is `SXIOPO`, for Super Mario Bros. It reads as address `$91D9`, byte `$AD`. At that address the game has the three bytes `CE 5A 07`, which is `DEC $075A`: take one from the number of lives. `$AD` in place of `$CE` makes it `LDA $075A`, which looks at the number of lives and leaves it alone. The instruction is the same length, so everything after it still lines up. Most codes are like this. They change one opcode into a harmless one of the same size, or change the number in an instruction such as `LDA #$03`.

The appendix cartridge has no lives to lose, but it can be cheated all the same. Its program says `LDA #$02` where it chooses the ball's tile, and the `$02` sits at address `$8073`. The code for *byte `$01` at `$8073`* is `PAYALA`, and with it the ball is a brick. `GTAEAP` reaches into the routine that beeps and raises the note by an octave.

## An assembler

"Looking inside" turned bytes back into words: `A9 05` into `LDA #$05`. This chapter goes the other way. It is the tool every game for this console was written with, and the two cartridges at the end of this book are written with it.

An *assembler* reads a program written one instruction to a line and produces the bytes. The job has an easy half and a hard half. The easy half is looking things up: `LDA #$05` is the instruction called `LDA` in the mode called `imm`, and the table of instructions already knows that pair is opcode `$A9`. The hard half is addresses. A jump needs to know where its target ended up, and that depends on the size of everything before the target, which may include the jump.

### What a line can say

| Line | Meaning |
|---|---|
| `loop:` | This place in the program is called `loop` |
| `score = $10` | The name `score` means the number `$10` |
| `LDA score` | An instruction. Its operand is written the way "Where an instruction finds its data" listed |
| `.byte 1, 2, 3` | These bytes, exactly: for tables and pictures |
| `.word loop, 500` | The same, two bytes each, low half first |
| `; anything` | A note for the reader. The assembler skips it |

A number can be written in hexadecimal with a `$`, in binary with a `%`, or in plain decimal. Wherever a number can go, so can a name, or a small sum like `table+1`. A `<` in front takes the low byte of what follows and a `>` takes the high byte, for loading a two-byte address one half at a time.

```js
function valueOf(text, places, mustExist) {
  text = text.trim();
  if (text[0] === "<") return valueOf(text.slice(1), places, mustExist) & 0xFF;
  if (text[0] === ">") return valueOf(text.slice(1), places, mustExist) >> 8;

  return text.split(/(?=[+-])/).reduce((sum, term) => {
    const sign = term[0] === "-" ? -1 : 1;
    const word = term.replace(/^[+-]/, "").trim();
    if (word[0] === "$") return sum + sign * parseInt(word.slice(1), 16);
    if (word[0] === "%") return sum + sign * parseInt(word.slice(1), 2);
    if (/^\d/.test(word)) return sum + sign * Number(word);
    if (mustExist && !(word in places)) throw new Error("Nothing is called " + word + ".");
    return sum + sign * places[word];
  }, 0);
}
```

A name nobody has defined yet gives `undefined`, and arithmetic on that gives *not a number*. For the moment that is exactly what it should mean.

### From words to an opcode

The instruction table is indexed by opcode. An assembler needs it the other way round, indexed by name and mode. One loop turns it over.

```js
const opcodeFor = {};
for (const wantOfficial of [true, false])
  instructions.forEach((instruction, opcode) => {
    if ((wasOfficial[opcode] === true) !== wantOfficial) return;
    const mode = instruction.kind === "branch" ? "rel" : instruction.mode || simpleModes[opcode] || "none";
    opcodeFor[instruction.name + " " + mode] ??= opcode;
  });

const operandForms = [
  [/^#(.+)$/, ["imm"]],
  [/^\((.+),X\)$/i, ["izx"]],
  [/^\((.+)\),Y$/i, ["izy"]],
  [/^\((.+)\)$/, ["ind"]],
  [/^(.+),X$/i, ["zpx", "abx"]],
  [/^(.+),Y$/i, ["zpy", "aby"]],
  [/^A?$/i, ["acc", "none"]],
  [/^(.+)$/, ["zp", "abs", "rel"]],
];
```

The loop goes round twice so that the official instructions get in first. Several of the unofficial ones share a name with an official one, and `NOP` should mean the real `NOP`. An unofficial instruction with a name of its own, like `LAX`, is there for anyone who wants it.

`operandForms` is the table from "Looking inside" read backwards. That chapter had a shape for each mode and filled in the digits. This one has a pattern for each shape and takes the digits out. Most shapes fit two modes, a short one for addresses in the zero page and a long one for everything else, and the assembler has to choose.

### Two walks

Now the hard half. The assembler walks the program twice.

On the first walk it cannot know where anything is, because it has not got there yet. It does not need to. It needs only the *size* of each line, so that it can count bytes and learn where every label falls. On the second walk every name is known, and it writes the real bytes.

```js
function assemble(source, origin, known = {}) {
  const places = { ...known };
  const isLong = [];
  let bytes;

  for (const lastWalk of [false, true]) {
    bytes = [];
    source.split("\n").forEach((text, lineNumber) => {
      const here = origin + bytes.length;
      const number = words => valueOf(words, places, lastWalk);
      let line = text.replace(/;.*/, "").trim();

      const label = /^(\w+):\s*(.*)$/.exec(line);
      if (label) { places[label[1]] = here; line = label[2]; }
      const naming = /^(\w+)\s*=\s*(.+)$/.exec(line);
      if (naming) { places[naming[1]] = number(naming[2]); return; }
      if (line === "") return;

      const [, word, rest] = /^(\.?\w+)\s*(.*)$/.exec(line);
      if (word === ".byte") { for (const item of rest.split(",")) bytes.push(number(item) & 0xFF); return; }
      if (word === ".word") { for (const item of rest.split(",")) bytes.push(number(item) & 0xFF, (number(item) >> 8) & 0xFF); return; }

      for (const [form, modes] of operandForms) {
        const found = form.exec(rest);
        const fitting = modes.filter(mode => word.toUpperCase() + " " + mode in opcodeFor);
        if (!found || fitting.length === 0) continue;

        const value = found[1] ? number(found[1]) : 0;
        if (!lastWalk) isLong[lineNumber] = !(value < 256);
        const mode = isLong[lineNumber] ? fitting[fitting.length - 1] : fitting[0];
        bytes.push(opcodeFor[word.toUpperCase() + " " + mode]);

        if (mode === "rel") {
          const hop = value - (here + 2);
          if (lastWalk && (hop < -128 || hop > 127)) throw new Error("Line " + (lineNumber + 1) + ": too far to branch.");
          bytes.push(hop & 0xFF);
        }
        else if (/nnnn/.test(operandShapes[mode])) bytes.push(value & 0xFF, (value >> 8) & 0xFF);
        else if (/nn/.test(operandShapes[mode])) bytes.push(value & 0xFF);
        return;
      }
      throw new Error("Line " + (lineNumber + 1) + " makes no sense: " + text.trim());
    });
  }
  return { bytes, places };
}
```

The top of the loop peels a line apart: the note goes, then a label, then a naming, then the two directives. What is left is an instruction, and the inner loop tries each form of operand until one fits and the instruction has a mode to match.

The choice between short and long is made on the first walk and remembered in `isLong`. If the operand's value is known by then and is less than 256, the instruction is short. If the value is large, or not yet known, it is long. That is why a program gives names to its zero-page variables at the top, before the first line that uses them. A name that turns up later is assumed to be a full address, and nearly always is one, because it is a label.

The choice must be remembered and not made again. On the second walk every name is known, and a line that was counted as three bytes might look as if it could be two. If it shrank, every label after it would be one byte out, and so would every jump to them.

The other two arguments are where the program will sit in memory, which the assembler needs because jumps hold real addresses, and a list of names that are already known. The second cartridge uses that list to let one piece of a program find another.

A real assembler does more. It has macros, it can do arithmetic of every kind, and it complains more helpfully. But every game on this console could have been written with what is here, slowly.

## Appendix: a cartridge of our own

A book about a console should come with a game, and this one cannot ship anyone else's. So here is a very small cartridge written for the occasion, and after it a larger one. This first one is simple: a ball bounces around a brick wall and beeps when it hits an edge. The direction pad steers it. A beeps on demand.

It is small enough to read in full, and it uses every part of the plain console from the first half of the book: the reset vector, the two-write address mailbox, a table of tiles, the palette, the NMI, the sprite gulp, the controller's shift register, and a pulse voice with a fade.

### Drawing tiles

A tile is written as eight rows of eight characters. A dot is colour 0 and the digits are colours 1 to 3. The function splits each pixel into its low and high bit, the way "How pictures are stored" described.

```js
function drawTile(rows) {
  const lowBits = [], highBits = [];
  for (const row of rows) {
    let low = 0, high = 0;
    for (const pixel of row) {
      const colour = pixel === "." ? 0 : Number(pixel);
      low = (low << 1) | (colour & 1);
      high = (high << 1) | (colour >> 1);
    }
    lowBits.push(low);
    highBits.push(high);
  }
  return [...lowBits, ...highBits];
}

const demoTiles = [
  drawTile(["........", "........", "........", "........", "........", "........", "........", "........"]),
  drawTile(["33333331",
            "32222221",
            "32222221",
            "32222221",
            "32222221",
            "32222221",
            "32222221",
            "11111111"]),
  drawTile(["..1111..",
            ".112221.",
            "11222222",
            "12222223",
            "12222233",
            "22222233",
            ".222333.",
            "..3333.."]),
];
```

### The program

The game keeps five bytes of state at the bottom of memory: the ball's position, its direction, and the buttons. The listing gives them names first. Its copy of the sprite list lives at `$0200`.

The program is written in assembly language and handed to `assemble` from the last chapter, which turns it into bytes that start at address `$8000`.

```js
const demoProgram = assemble(`
  ballX = $00
  ballY = $01
  goingX = $02
  goingY = $03
  pad = $04

reset:
  SEI                 ; no interrupts while we set up
  CLD
  LDX #$FF
  TXS                 ; the pile starts at the top
warmUp1:
  BIT $2002           ; wait for the picture chip: it needs
  BPL warmUp1         ; two frames after power-on
warmUp2:
  BIT $2002
  BPL warmUp2

  LDA #$FF            ; park all 64 sprites below the screen
  LDX #$00
hideSprites:
  STA $0200,X
  INX
  BNE hideSprites

  LDA #$3F            ; point at the palette, $3F00
  STA $2006
  LDA #$00
  STA $2006
  LDX #$00
copyPalette:
  LDA palette,X
  STA $2007
  INX
  CPX #$20
  BNE copyPalette

  LDA #$20            ; point at the first table, $2000
  STA $2006
  LDA #$00
  STA $2006
  LDA #$01            ; tile 1 is the brick
  LDY #$04            ; 4 × 240 = 960 tiles: one full screen
nextQuarter:
  LDX #$F0
layBrick:
  STA $2007
  DEX
  BNE layBrick
  DEY
  BNE nextQuarter

  LDA #$80            ; ball starts mid-screen
  STA ballX
  STA ballY
  LDA #$01            ; moving right and down
  STA goingX
  STA goingY
  STA $4015           ; switch on the first pulse voice

  LDA #$00            ; camera at the top left
  STA $2005
  STA $2005
  LDA #$1E            ; show background and sprites
  STA $2001
  LDA #$80            ; ask for the NMI
  STA $2000
forever:
  JMP forever         ; everything else happens in the NMI

everyFrame:
  LDA ballY           ; write the ball into the sprite list
  STA $0200           ; its Y
  LDA #$02
  STA $0201           ; tile 2 is the ball
  LDA #$00
  STA $0202           ; palette 0, no flips
  STA $2003
  LDA ballX
  STA $0203           ; its X
  LDA #$02            ; gulp page 2 into the picture chip
  STA $4014

  LDA #$01            ; photograph the buttons
  STA $4016
  LDA #$00
  STA $4016
  LDX #$08            ; read all eight
readButton:
  LDA $4016
  LSR A               ; the button drops into carry
  ROL pad             ; and is rolled into $04
  DEX
  BNE readButton

  LDA pad             ; now: A B Sel Start Up Down Left Right
  LSR A               ; Right?
  BCC notRight
  LDX #$01
  STX goingX
notRight:
  LSR A               ; Left?
  BCC notLeft
  LDX #$FF
  STX goingX
notLeft:
  LSR A               ; Down?
  BCC notDown
  LDX #$01
  STX goingY
notDown:
  LSR A               ; Up?
  BCC notUp
  LDX #$FF
  STX goingY
notUp:
  BIT pad             ; A is the top bit
  BPL notA
  JSR beep
notA:

  LDA ballX           ; move sideways
  CLC
  ADC goingX
  STA ballX
  CMP #$08            ; hit the left wall?
  BCS notLeftWall
  LDX #$01
  STX goingX
  JSR beep
notLeftWall:
  LDA ballX
  CMP #$F0            ; hit the right wall?
  BCC notRightWall
  LDX #$FF
  STX goingX
  JSR beep
notRightWall:

  LDA ballY           ; move up or down
  CLC
  ADC goingY
  STA ballY
  CMP #$10            ; hit the ceiling?
  BCS notCeiling
  LDX #$01
  STX goingY
  JSR beep
notCeiling:
  LDA ballY
  CMP #$D8            ; hit the floor?
  BCC notFloor
  LDX #$FF
  STX goingY
  JSR beep
notFloor:
  RTI                 ; done until the next frame

beep:
  LDA #$84            ; half-on square wave, fading
  STA $4000
  LDA #$C9            ; period 201: about 554 Hz, a C sharp
  STA $4002
  LDA #$08
  STA $4003           ; strike the note
  RTS

palette:
  .byte $0F, $07, $17, $27   ; background: black, dark mortar, brick, a lit edge
  .byte $0F, $0F, $0F, $0F
  .byte $0F, $0F, $0F, $0F
  .byte $0F, $0F, $0F, $0F
  .byte $0F, $30, $21, $11   ; sprites: white and two blues
  .byte $0F, $0F, $0F, $0F
  .byte $0F, $0F, $0F, $0F
  .byte $0F, $0F, $0F, $0F
`, 0x8000);
```

The shape is the shape of nearly every NES game. A reset routine sets the stage and then spins in a loop that does nothing. Sixty times a second the NMI arrives, and one step of the game happens: show the result of the last step, read the buttons, move things, return.

### Building the file

What is left is to put the pieces in the order §#header expects: sixteen bytes of header, 16K of program, 8K of pictures. The three interrupt addresses go in the last six bytes of the program, where the processor will look for them.

```js
function demoCartridge() {
  const file = new Uint8Array(16 + 16384 + 8192);
  file.set([0x4E, 0x45, 0x53, 0x1A, 1, 1, 0, 0]);          // "NES", one program bank, one picture bank, board 0
  file.set(demoProgram.bytes, 16);

  const { everyFrame, reset, forever } = demoProgram.places;
  const vectors = [everyFrame, reset, forever];              // NMI, reset, IRQ
  vectors.forEach((address, n) => {
    file[16 + 0x3FFA + n * 2] = address & 0xFF;
    file[16 + 0x3FFA + n * 2 + 1] = address >> 8;
  });

  file.set(demoTiles.flat(), 16 + 16384);
  return file;
}
```

The program is assembled for address `$8000`, but the vectors are fetched from `$FFFA`. Both work because a 16K program appears twice, as the `wrap` function arranged back in §#board.

### Into the slot

The last block of the page's own code pushes the cartridge in and lets the clock run. This is the line that started the ball you have been watching since the first page.

```js host
changeCartridge(demoCartridge());
playing = true;
```

## Appendix: a bigger cartridge

The cartridge with the bouncing ball used the first half of this book. This one uses the second half. A paper plane flies over hills and water that go on for ever. The direction pad moves the plane, and holding A makes it fly faster. A bar at the top counts the distance. There is a tune.

It is not much of a game. It is here because it does, in under six hundred lines of assembly, the four things that separate the games of 1989 from the games of 1985: it scrolls through a world bigger than the picture chip's tables, it holds part of the screen still while the rest moves, it is on a board that swaps banks and counts lines, and it plays music while it does the rest.

### Three speeds on one screen

The screen is three bands. The bar at the top does not move. The land under it slides to the left, one pixel a frame. The water at the bottom slides at twice that speed, so that it seems nearer.

The picture chip has one camera. So the camera has to be moved twice during every picture: once where the bar ends and once where the water begins. This cartridge does the first with sprite zero and the second with board 4's line counter, so that the two ways can be read side by side.

### The pictures

```js
const flightPictures = new Uint8Array(16384);

function putTile(bank, number, rows) { flightPictures.set(drawTile(rows), bank * 1024 + number * 16); }
function slid(rows, by) { return rows.map(row => row.slice(by) + row.slice(0, by)); }

const waterTop  = ["11221122", "22222222", "23222322", "22322232", "23232323", "32323232", "23232323", "32323232"];
const waterDeep = ["23232323", "32323232", "23232323", "32323232", "23232323", "32323232", "23232323", "32323232"];
putTile(0, 0, waterTop);
putTile(0, 1, waterDeep);
putTile(4, 0, slid(waterTop, 2));
putTile(4, 1, slid(waterDeep, 1));

const scenery = [
  ["........", "........", "........", "........", "........", "........", "........", "........"],   // $80 sky
  ["........", "....1111", "..111111", ".1111111", "11111111", "11111111", ".1111111", "........"],   // $81 cloud, left end
  ["...11...", ".111111.", "11111111", "11111111", "11111111", "11111111", "11111111", "........"],   // $82 cloud, middle
  ["........", "1111....", "111111..", "1111111.", "11111111", "11111111", "1111111.", "........"],   // $83 cloud, right end
  ["22222222", "22222222", "23223222", "33333333", "33233333", "33333333", "33333323", "33333333"],   // $84 grass
  ["33333333", "33333323", "33333333", "32333333", "33333333", "33333233", "33333333", "33333333"],   // $85 earth
  ["33333333", "33333333", "33333333", "33333333", "33333333", "33333333", "33333333", "33333333"],   // $86 the bank
  ["22222222", "22222222", "22222222", "22222222", "22222222", "22222222", "22222222", "22222222"],   // $87 the status bar
];
scenery.forEach((rows, number) => putTile(2, number, rows));

const letters = {
  0: ".###. #...# #..## #.#.# ##..# #...# .###.", 1: "..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.",
  2: ".###. #...# ....# ...#. ..#.. .#... #####", 3: "####. ....# ....# .###. ....# ....# ####.",
  4: "...#. ..##. .#.#. #..#. ##### ...#. ...#.", 5: "##### #.... ####. ....# ....# #...# .###.",
  6: ".###. #.... #.... ####. #...# #...# .###.", 7: "##### ....# ...#. ..#.. .#... .#... .#...",
  8: ".###. #...# #...# .###. #...# #...# .###.", 9: ".###. #...# #...# .#### ....# ....# .###.",
  D: "####. #...# #...# #...# #...# #...# ####.", I: ".###. ..#.. ..#.. ..#.. ..#.. ..#.. .###.",
  S: ".#### #.... #.... .###. ....# ....# ####.", T: "##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..",
  A: ".###. #...# #...# ##### #...# #...# #...#", N: "#...# ##..# #.#.# #..## #...# #...# #...#",
  C: ".###. #...# #.... #.... #.... #...# .###.", E: "##### #.... #.... ####. #.... #.... #####",
};
const tileOf = {};
Object.keys(letters).forEach((letter, n) => {
  const ink = n < 10 ? "1" : "3";
  const rows = letters[letter].split(" ").map(row => "2" + row.replace(/#/g, ink).replace(/\./g, "2") + "22");
  putTile(2, 8 + n, ["22222222", ...rows]);
  tileOf[letter] = 0x88 + n;
});

putTile(8, 0, ["11111111", "........", "........", "........", "........", "........", "........", "........"]);
putTile(8, 1, ["........", "111.....", ".111111.", "..111111", "...22222", "....2222", ".....222", "......3."]);
putTile(8, 2, ["........", "........", "........", "11111...", "22222211", "2211....", "1.......", "........"]);
```

The cartridge has 16K of pictures, twice what the picture chip can see, cut into sixteen banks of 1K. `putTile` puts a tile at a place in a bank. Board 4 then decides which banks show through which windows, and the program at the bottom of this chapter chooses these:

| Tiles | What is there | Banks |
|---|---|---|
| `$00`–`$7F` of the background sheet | the water | 0 and 1, or 4 and 5 |
| `$80`–`$FF` of the background sheet | sky, land, letters | 2 and 3 |
| the sprite sheet | the plane | 8 to 11 |

The water is drawn twice, the second time slid a little sideways. Every sixteen frames the program writes one number to the board, and the first half of the background sheet shows the other drawing. Every water tile on the screen changes at once, and nothing was written to the tables. This is how games on this board animate waterfalls, conveyor belts and flashing lights, at a cost of one write.

The deep water is a checkerboard of two blues. There is a reason, and "What the television does to it" is where it shows.

The letters are five pixels by seven, written with `#` for ink. The loop gives each one a black surround, puts it in the next free tile, and remembers in `tileOf` which tile that was.

### A world too long to store

```js
const land = Array.from({ length: 256 }, (_, column) => {
  const turn = column * Math.PI / 128;
  const height = Math.round(5.5 + 3.5 * Math.sin(4 * turn) + 2 * Math.sin(11 * turn + 1));
  const high = [0, 0, 0, 1, 2, 2, 3][column % 32 - 3] || 0;
  const low = [0, 1, 2, 3][column % 64 - 39] || 0;
  return height | (high << 4) | (low ? (low | 4) << 4 : 0);
});

function asBytes(numbers) {
  const lines = [];
  for (let n = 0; n < numbers.length; n += 16) lines.push("  .byte " + numbers.slice(n, n + 16).join(", "));
  return lines.join("\n");
}
```

The world is 256 columns of tiles, each column eight pixels wide. A column is one byte: the low four bits are the height of the hill there, and the high four say whether a piece of cloud floats above it and how high. The hills are two sine waves added together, worked out here by JavaScript so that the cartridge does not have to. `asBytes` turns a list of numbers into `.byte` lines for the assembler.

The two tile tables side by side hold 64 columns, and 33 of them are on the screen at any moment. So the world cannot be drawn once and scrolled across. It has to be drawn *while* it scrolls: each time the picture has slid a full column to the left, the program draws one new column of scenery into the tables, just beyond the right-hand edge of the picture, on top of a column that slid off the left-hand edge long ago. "The eight mailboxes" mentioned that `$2007` can step down a column where it usually steps along a row. This is what that is for.

### The tune

```js
const scale = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const periods = [0, ...Array.from({ length: 37 }, (_, n) => Math.round(1789773 / (16 * 130.81 * 2 ** (n / 12))) - 1)];

function tune(notes) {
  const lines = notes.split(" ").map(note => {
    const [name, length] = note.split(":");
    const number = name === "-" ? 0 : 1 + scale.indexOf(name.slice(0, -1)) + 12 * (name.slice(-1) - 3);
    return "  .byte " + number + ", " + length * 12;
  });
  return lines.join("\n") + "\n  .byte $FF";
}

const flightMusic = assemble(`
periods:
  .word ${periods.join(", ")}
melody:
${tune("E5:2 G5:2 A5:2 G5:2 E5:2 D5:2 C5:4 D5:2 E5:2 G5:2 E5:2 D5:6 -:2 " +
       "E5:2 G5:2 A5:2 C6:2 B5:2 A5:2 G5:4 A5:2 G5:2 E5:2 D5:2 C5:6 -:2")}
bass:
${tune("C4:4 G4:4 A3:4 E4:4 F3:4 C4:4 G3:4 D4:4 C4:4 G4:4 A3:4 E4:4 F3:4 G3:4 C4:6 -:2")}
`, 0x8000);

const flightLand = assemble(`
land:
${asBytes(land)}
`, 0x8000);
```

A note is a name and a length, like `E5:2`, and a dash is a rest. `tune` turns each into two bytes: a number for the pitch, counted in semitones from the C below middle C, and a length in frames. Twelve frames is a fifth of a second, which makes it a brisk tune.

The sound chip does not know about notes. It wants a period, and `periods` is the table that turns one into the other: the processor's clock, divided by sixteen times the frequency of the note, less one. Each semitone up multiplies the frequency by the twelfth root of two.

Both the music and the landscape are assembled to sit at `$8000`. They cannot both be there at once. That is the point: they are in different banks, and the program swaps in the one it needs.

### Setting the stage

The program comes in five pieces. This is the first: the names of things, and what happens once when the power comes on.

```js
const flightStart = `
  scroll = $00          ; how far the world has slid, low eight bits
  table = $01           ; and the ninth bit: which table the left edge is in
  column = $02          ; the world column at the left edge
  old = $03
  pad = $04
  planeX = $05
  planeY = $06
  pending = $07         ; is there a column waiting to be drawn?
  target = $08          ; which column of the tables it goes in
  shape = $09
  top = $0A
  frames = $0B
  waterScroll = $0C
  waterTable = $0D
  note = $0E
  drawing = $0F
  distance = $10        ; four decimal digits, ones first
  tune = $14            ; two pointers into the music
  wait = $18            ; frames until each voice's next note
  buffer = $0300        ; one column of tiles, rows 4 to 29

  sky = $80
  grass = $84
  earth = $85
  bank = $86
  bar = $87
  zero = $88
  normal = %10001000    ; control byte: NMI on, sprites from the second sheet
  downward = %10001100  ; the same, with $2007 stepping down a column
  waterLine = 186       ; the line the board is asked to interrupt on

reset:
  SEI
  CLD
  LDX #$FF
  TXS
  LDA #$40
  STA $4017             ; the metronome keeps its interrupt to itself
  LDA #0
  STA $2000
  STA $2001
  STA $E000             ; the board's line counter is off
  STA $A000             ; vertical wiring: two tables side by side
  TAX
clear:
  STA $00,X
  INX
  BNE clear
warmUp1:
  BIT $2002
  BPL warmUp1
warmUp2:
  BIT $2002
  BPL warmUp2

  LDX #5                ; six registers choose the pictures
pictures:
  STX $8000
  LDA sheets,X
  STA $8001
  DEX
  BPL pictures

  LDA #$3F              ; the palette
  STA $2006
  LDA #$00
  STA $2006
  TAX
colours:
  LDA palette,X
  STA $2007
  INX
  CPX #32
  BNE colours

  LDA #$F0              ; every sprite below the screen
  LDX #0
hide:
  STA $0200,X
  INX
  BNE hide

  LDA #$20              ; the status bar: four rows of solid tiles,
  JSR layBar            ; at the top of both tables
  LDA #$24
  JSR layBar
  LDA #$20              ; and a word on its second row
  STA $2006
  LDA #$42
  STA $2006
word:
  LDA title,X
  STA $2007
  INX
  CPX #8
  BNE word

  LDA #$23              ; which palette each part of the screen uses,
  JSR paint             ; for both tables
  LDA #$27
  JSR paint

  LDA #%00000100        ; step down a column, and no NMI yet
  STA $2000
first:                  ; draw the first 64 columns of the world
  LDA drawing
  JSR buildColumn
  JSR flushColumn
  INC drawing
  LDA drawing
  CMP #64
  BNE first

  LDA #30               ; sprite zero, hidden behind the bottom edge of the bar
  STA $0200
  LDA #0
  STA $0201
  LDA #%00100000
  STA $0202
  LDA #16
  STA $0203
  LDA #$40
  STA planeX
  LDA #$60
  STA planeY

  LDA #%00000101        ; first pulse voice and the triangle
  STA $4015
  LDA #$08
  STA $4001
  LDX #3
voices:
  LDA start,X
  STA tune,X
  DEX
  BPL voices
  LDA #1
  STA wait
  STA wait+2

  LDA #normal
  STA $2000
  CLI
forever:
  JMP forever

layBar:
  STA $2006
  LDA #$00
  STA $2006
  LDA #bar
  LDX #128
solid:
  STA $2007
  DEX
  BNE solid
  RTS

paint:
  STA $2006
  LDA #$C0
  STA $2006
  LDX #0
painting:
  LDA areas,X
  STA $2007
  INX
  CPX #64
  BNE painting
  RTS
`;
```

Most of this is the ball cartridge's opening again: wait for the picture chip, load the palette, fill the tables. Four things are new.

The board is told which pictures to show, with six pairs of writes. The first write of each pair chooses a register and the second gives it a bank.

The whole world's first 64 columns are drawn by calling the two routines that will later draw one column at a time. While that happens the NMI must stay off, because the NMI routine is going to assume the stage is set. That is why the control byte here is written out by hand and `downward` is not used.

Sprite zero is put where the next section needs it: with its one solid row on the last line of the bar, and marked to go behind the background so that nobody sees it.

And the last instruction before the loop is `CLI`. The ball cartridge never allowed interrupts, because it had only the NMI, which does not ask. This one wants to hear from the board.

### Sixty times a second

```js
const flightFrame = `
; ---- sixty times a second

everyFrame:
  PHA
  TXA
  PHA
  TYA
  PHA

  LDA #0                ; the sprite list
  STA $2003
  LDA #$02
  STA $4014

  LDA pending           ; a new column of scenery, if one is waiting
  BEQ noColumn
  LDA #downward
  STA $2000
  JSR flushColumn
  LDA #0
  STA pending
noColumn:
  LDA #normal
  STA $2000
  LDA #$20              ; the distance, on the status bar
  STA $2006
  LDA #$4B
  STA $2006
  LDX #3
digit:
  LDA distance,X
  CLC
  ADC #zero
  STA $2007
  DEX
  BPL digit

  LDA #%00011110        ; picture on
  STA $2001
  LDA #0                ; camera at the top left of the first table,
  STA $2005             ; where the status bar is
  STA $2005
  LDA #normal
  STA $2000

  LDA #waterLine        ; ask the board for an interrupt above the water
  STA $C000
  STA $C001
  STA $E000
  STA $E001

  INC frames            ; every sixteen frames, the other drawing of the water
  LDA frames
  AND #%00010000
  LSR
  LSR
  TAX
  LDA #0
  STA $8000
  STX $8001

waitForClear:           ; sprite zero: first wait for last frame's hit to be forgotten,
  BIT $2002
  BVS waitForClear
waitForHit:             ; then for this frame's
  BIT $2002
  BVC waitForHit
  LDA scroll            ; the beam is at the bottom of the bar. Slide the world.
  STA $2005
  STA $2005
  LDA table
  ORA #normal
  STA $2000
  CLI                   ; from here the board may interrupt

  JSR readPad
  JSR fly
  JSR travel
  JSR music
  JSR showPlane

  PLA
  TAY
  PLA
  TAX
  PLA
  RTI

; ---- when the board's counter runs out

atTheWater:
  PHA
  STA $E000             ; thank you, that will do
  LDA waterScroll       ; the water slides twice as fast as the land
  STA $2005
  STA $2005
  LDA waterTable
  ORA #normal
  STA $2000
  PLA
  RTI
`;
```

The NMI routine has the vertical blank to change the picture in, and it does that first: the sprite list, a new column of scenery if one is waiting, and the four digits of the distance. Then it puts the camera at the top left of the first table, where the bar is.

Now the first split. The routine has to move the camera when the beam reaches the bottom of the bar, and it has no way to know when that is. So it waits, as "Why sprite zero matters" described, going round a loop that reads the status byte. There are two loops because the bit from the *last* frame's hit is still up when the routine starts, and stays up until the chip clears it at the top of the new picture.

When the bit comes on, the beam is on the last line of the bar. Two writes move the camera, and they do not take hold at the same moment. "Counting dots" said the sideways part of the camera is copied at dot 257. The few pixels' worth of position that live in `fineX` are not copied at all. They change at once, in the middle of the line. On most lines that would show as a tear. Here the line is solid black from edge to edge, and a solid line looks the same wherever it is slid to.

The second split is the board's. Four writes arm its counter: count this many lines from the top, then interrupt. The line asked for is 186, which is in the band of plain dark green between the land and the water, and that band is plain for the same reason the bottom of the bar is. Look for a flat strip above a status bar or below a horizon in any game for this console. It is usually hiding a seam.

When the counter runs out the processor is sent to `atTheWater`, wherever it was. That routine is ten instructions. It tells the board to stop asking, moves the camera to where the water should be, and returns.

Compare the two. Waiting for sprite zero costs the processor everything from the NMI to line 31 of the picture, which is a fifth of every frame spent going round a loop. The board's interrupt costs ten instructions. And it could be asked for at any line, where sprite zero can be hit only once. That difference is what a board 4 cartridge's extra chip was for.

### The game

```js
const flightGame = `
; ---- the game

readPad:
  LDA #1
  STA $4016
  LSR
  STA $4016
  LDX #8
button:
  LDA $4016
  LSR
  ROL pad               ; A B Select Start Up Down Left Right
  DEX
  BNE button
  RTS

fly:
  LDA pad
  AND #%00001000
  BEQ notUp
  LDA planeY
  CMP #42
  BCC notUp
  DEC planeY
  DEC planeY
notUp:
  LDA pad
  AND #%00000100
  BEQ notDown
  LDA planeY
  CMP #168
  BCS notDown
  INC planeY
  INC planeY
notDown:
  LDA pad
  AND #%00000010
  BEQ notLeft
  LDA planeX
  CMP #10
  BCC notLeft
  DEC planeX
  DEC planeX
notLeft:
  LDA pad
  AND #%00000001
  BEQ notRight
  LDA planeX
  CMP #224
  BCS notRight
  INC planeX
  INC planeX
notRight:
  RTS

travel:
  LDA scroll
  STA old
  LDX #1                ; one pixel a frame,
  BIT pad
  BPL onward
  INX                   ; or two while A is held
onward:
  INC scroll
  BNE sameTable
  LDA table
  EOR #1
  STA table
sameTable:
  DEX
  BNE onward

  LDA scroll            ; the water is at twice the land's position
  ASL
  STA waterScroll
  LDA #0
  ROL
  STA waterTable

  LDA scroll            ; have we crossed into a new column of tiles?
  EOR old
  AND #%00001000
  BEQ sameColumn
  INC column
  LDX #0                ; one more on the distance
count:
  INC distance,X
  LDA distance,X
  CMP #10
  BNE counted
  LDA #0
  STA distance,X
  INX
  CPX #4
  BNE count
counted:
  LDA column            ; and get the column 32 ahead ready to be drawn
  CLC
  ADC #32
  JSR buildColumn
  LDA #1
  STA pending
sameColumn:
  RTS

buildColumn:            ; world column A, into the buffer
  PHA
  AND #63
  STA target
  LDA #6                ; the landscape lives in program bank 1
  STA $8000
  LDA #1
  STA $8001
  PLA
  TAX
  LDA land,X
  STA shape
  AND #%00001111        ; how high the hill is here
  STA top
  LDA #18
  SEC
  SBC top
  STA top

  LDY #0
  LDA #sky
skyward:
  CPY top
  BCS landed
  STA buffer,Y
  INY
  BNE skyward
landed:
  LDA #grass
  STA buffer,Y
  INY
  LDA #earth
under:
  CPY #19
  BCS shore
  STA buffer,Y
  INY
  BNE under
shore:
  LDA #bank
  STA buffer+19
  LDA #0                ; tile 0 is the top of the water
  STA buffer+20
  LDA #1                ; tile 1 is the rest of it
  LDY #21
deep:
  STA buffer,Y
  INY
  CPY #26
  BNE deep

  LDA shape             ; a piece of cloud?
  LSR
  LSR
  LSR
  LSR
  TAX
  AND #%00000011
  BEQ noCloud
  ORA #sky
  LDY #1
  CPX #4
  BCC highCloud
  LDY #4
highCloud:
  STA buffer,Y
noCloud:
  RTS

flushColumn:            ; the buffer, into the tables at column "target"
  LDA target
  CMP #32
  BCC firstTable
  AND #31
  ORA #$80
  TAX
  LDA #$24
  BNE send
firstTable:
  ORA #$80
  TAX
  LDA #$20
send:
  STA $2006
  STX $2006
  LDX #0
sending:
  LDA buffer,X
  STA $2007
  INX
  CPX #26
  BNE sending
  RTS

showPlane:
  LDA planeY
  STA $0204
  STA $0208
  LDA #1
  STA $0205
  STA $0206
  STA $020A
  LDA #2
  STA $0209
  LDA planeX
  STA $0207
  CLC
  ADC #8
  STA $020B
  RTS
`;
```

`travel` slides the world. The position is nine bits: eight in `scroll` and the ninth, which says which of the two tables is at the left edge, in `table`. The water's position is the same number doubled.

A new column is needed whenever the position crosses a multiple of eight. The test looks at one bit, the bit worth eight, before and after the move. If it has changed, a boundary was crossed, whether the step was one pixel or two.

`buildColumn` is where the cartridge earns its board. The landscape is not in the part of the program that is always visible. Two writes to the board bring it in at `$8000`, and one read takes the byte for this column. The rest of the routine turns that byte into 26 tiles in a buffer: sky down to the top of the hill, a tile of grass, earth below it, the bank, and the water.

The buffer is filled now, while the picture is being drawn, and waits. `flushColumn` sends it to the tables during the next vertical blank, when it is safe to. That routine's only difficulty is working out the address. Columns 0 to 31 are in the first table and 32 to 63 are in the second, and in both the column starts on row 4, under the bar.

### The music

```js
const flightSong = `
; ---- the music

music:
  LDA #6                ; the tune lives in program bank 0
  STA $8000
  LDA #0
  STA $8001
  LDX #0                ; the melody, on the first pulse voice
  JSR voice
  LDX #2                ; the bass, on the triangle

voice:
  DEC wait,X
  BNE resting
nextNote:
  LDA (tune,X)
  CMP #$FF              ; the end of the tune: go round again
  BNE play
  LDA start,X
  STA tune,X
  LDA start+1,X
  STA tune+1,X
  JMP nextNote
play:
  STA note
  JSR along
  LDA (tune,X)
  STA wait,X
  JSR along
  TXA                   ; the pulse's mailboxes start at $4000
  ASL                   ; and the triangle's at $4008
  ASL
  TAY
  LDA note
  BNE strike
  LDA hush,X
  STA $4000,Y
resting:
  RTS
strike:
  LDA sound,X
  STA $4000,Y
  LDA note
  ASL
  TAX
  LDA periods,X
  STA $4002,Y
  LDA periods+1,X
  ORA #%00001000
  STA $4003,Y
  RTS

along:
  INC tune,X
  BNE alongDone
  INC tune+1,X
alongDone:
  RTS
`;
```

The music routine runs once a frame. Each voice has a countdown, and when it reaches zero the voice reads its next two bytes and plays them.

One routine serves both voices, and the X register says which. With X at 0 it works on the melody and the first pulse voice. With X at 2 it works on the bass and the triangle. This is the job the addressing mode written `(tune,X)` was made for: X picks which of several pointers kept in the zero page to follow. It is the rarest mode in most programs and exactly right here.

The mailboxes take a second trick. The pulse voice's four are at `$4000` and the triangle's at `$4008`, eight apart. X is 0 or 2, so four times X is the distance to add, and that goes in Y.

The pulse plays each note with a fade, so it sounds plucked. The triangle cannot fade, and is told to hold its note until a rest says stop.

### Tables, and the file

```js
const flightTables = `
; ---- tables

start:
  .word melody, bass
sound:
  .byte $86, 0, $FF     ; a pulse that fades; a triangle that holds
hush:
  .byte $30, 0, $80
sheets:
  .byte 0, 2, 8, 9, 10, 11
title:
  .byte ${[..."DISTANCE"].map(letter => tileOf[letter]).join(", ")}
palette:
  .byte $21, $30, $2A, $1A   ; sky: cloud white and two greens
  .byte $21, $30, $11, $01   ; water: foam and two blues
  .byte $21, $0F, $0F, $0F
  .byte $21, $30, $0F, $28   ; the bar: white, black, yellow
  .byte $21, $0F, $0F, $0F   ; sprite zero, which nobody sees
  .byte $21, $30, $10, $16   ; the plane: white, grey, a red tail
  .byte $21, $0F, $0F, $0F
  .byte $21, $0F, $0F, $0F
areas:
${asBytes([...Array(8).fill(0xFF), ...Array(40).fill(0), ...Array(16).fill(0x55)])}
`;

const flightProgram = assemble([flightStart, flightFrame, flightGame, flightSong, flightTables].join("\n"), 0xE000,
                                { ...flightMusic.places, ...flightLand.places });
```

The last piece is data, and then the five pieces are joined and assembled to sit at `$E000`. That is the top 8K of the processor's address space, the only part of a board 4 cartridge that is certain to be showing when the power comes on. The names from the music and the landscape are passed in, so that `LDA land,X` knows where `land` is.

`areas` is the 64 colour bytes that end each table: the bar's palette for the top four rows, the water's for the bottom six, and the sky's between.

```js
function flightCartridge() {
  const file = new Uint8Array(16 + 32768 + 16384);
  file.set([0x4E, 0x45, 0x53, 0x1A, 2, 2, 0x40, 0]);       // "NES", 32K of program, 16K of pictures, board 4
  file.set(flightMusic.bytes, 16);
  file.set(flightLand.bytes, 16 + 8192);
  file.set(flightProgram.bytes, 16 + 24576);

  const { everyFrame, reset, atTheWater } = flightProgram.places;
  [everyFrame, reset, atTheWater].forEach((address, n) => {
    file[16 + 0x7FFA + n * 2] = address & 0xFF;
    file[16 + 0x7FFA + n * 2 + 1] = address >> 8;
  });

  file.set(flightPictures, 16 + 32768);
  return file;
}
```

The file is 32K of program in four banks. The music is in the first, the landscape in the second, the third is empty, and the program is in the last with the three interrupt addresses at its end. A real game would have filled the other 24K with levels. Byte 6 of the header says board 4.

### Into the slot

The page has a button that swaps between the two cartridges.

```js host
const swap = document.getElementById("swap");
let flying = false;

swap.addEventListener("click", () => {
  flying = !flying;
  changeCartridge(flying ? flightCartridge() : demoCartridge());
  swap.textContent = flying ? "First cartridge" : "Second cartridge";
  note.textContent = flying ? "Playing the second cartridge: arrows fly, X is faster" : "Playing the cartridge built in the appendix";
  canvas.focus();
});
```

Open "Looking inside" while the plane is flying and all of this can be watched. The tables show the two screens side by side, with new columns of scenery appearing ahead of the picture as it slides. The red box is drawn where the camera was left when the picture ended, which is the water's position, so it runs on ahead of the land at twice the speed. The sheets show the water flicking between its two drawings.

## How we know it works

A book can read well and be wrong on every page. A program cannot hide that way: it runs or it does not. So the claims this book makes about the machine are checked by running it, and the checks are part of the book. Blocks marked *test* are left out of the emulator and out of this page's script. The weaver collects them into a third file, and one command runs them all.

Two kinds of check follow. The first kind needs nothing but the book. The second kind uses cartridges written by the people who took real consoles apart: small programs that poke at one corner of the hardware and report whether it answered the way a console does. Nearly every sentence in this book that says *exactly* is backed by one of them.

### The machine hands itself over

First the tests need a way in. This is the last block of the machine. Where there is something called `module` to receive it, which is true when the file is loaded by Node and false in a browser, the machine hands over the functions and tables a test will want to reach.

```js
if (typeof module !== "undefined") module.exports = {
  insertCartridge, pressReset, runFrame, step, hold, read, write, runSound, runPictureChip, chooseRegion,
  batteryMemory, freeze, thaw, describe, readCheat, enterCheat, assemble, drawTile, demoCartridge, flightCartridge, television, speaker, sent, startOfWave,
  cpu, ppu, beam, gun, memory, screen, samples, instructions, tints,
  getBoard: () => board,
};
```

### A fresh machine every time

The machine keeps its state in plain variables, so two tests sharing one copy would trip over each other. Each test loads the file anew.

```js test
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const romDir = path.join(__dirname, "roms");
const fetching = process.argv.includes("--fetch");
const wanted = [];                                      // every community cartridge the tests name
const check = fetching ? () => {} : test;

function freshMachine() {
  const file = path.join(__dirname, "nes.js");
  delete require.cache[require.resolve(file)];
  return require(file);
}

function rom(name) {
  const file = path.join(romDir, name);
  return fs.existsSync(file) ? new Uint8Array(fs.readFileSync(file)) : null;
}
```

The same file has a second job. Run with `--fetch` it tests nothing and downloads the cartridges instead; that is what `fetching` and `wanted` are for, and the last block of this chapter does it.

### The book on its own

The first test is about the weaver: the page must hold the whole machine, and the bare machine must hold none of the page.

```js test
check("the book weaves a page that contains the whole machine", () => {
  const page = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
  assert.ok(!/\{\{\w+\}\}/.test(page), "a template slot was left unfilled");
  assert.ok(page.includes("function runFrame()"));
  assert.ok(page.includes("insertCartridge(demoCartridge());"), "the host blocks are in the page");
  assert.ok(!page.slice(page.lastIndexOf("<script>")).includes("freshMachine"), "test code leaked into the page's script");
  const machine = fs.readFileSync(path.join(__dirname, "nes.js"), "utf8");
  assert.ok(!machine.includes("document."), "host code leaked into nes.js");
});
```

The page's own glue cannot be loaded the way the machine is, because it expects a browser around it. So the next test builds the least browser that will do: a document whose every element says yes to everything, a store that is a plain table, and a note of who is listening for which click. Then it runs the page's script inside that.

It checks the promise from "Batteries" at its weakest moment. A game writes to its battery memory, and before the three seconds are up the cartridge is changed, first by the button and then by a file. Each time the memory must already be in the store when the new cartridge starts. A file that is not a cartridge is tried as well, and must not disturb the game that is still in.

```js test
function openPage() {
  const page = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
  const wrapped = page.slice(page.lastIndexOf("<script>") + 8, page.lastIndexOf("</script>"));
  const script = wrapped.slice(wrapped.indexOf("{") + 1, wrapped.lastIndexOf("}"));   // out of its wrapper, so we can reach in
  const store = new Map(), listeners = {}, elements = {};
  const anything = () => new Proxy(function () {}, { get: (_, name) => name === Symbol.toPrimitive ? () => "" : anything(), apply: () => anything() });
  const element = id => elements[id] ||= new Proxy({}, {
    get(_, name) {
      if (name === "addEventListener") return (kind, heard) => { listeners[id + "." + kind] = heard; };
      if (name === "getContext") return () => ({ createImageData: () => ({ data: new Uint8ClampedArray(256 * 240 * 4) }), putImageData() {} });
      return anything();
    },
    set: () => true,
  });
  const window = {
    document: { getElementById: element, querySelector: element, querySelectorAll: () => [], addEventListener() {}, createElement: element },
    localStorage: { getItem: key => store.get(key) ?? null, setItem: (key, text) => store.set(key, text) },
    requestAnimationFrame() {}, setInterval() {}, addEventListener() {}, navigator: { getGamepads: () => [] },
    atob, btoa, console, Uint8Array, Uint32Array, Float32Array, Math,
  };
  require("node:vm").runInNewContext(script, window);
  return { window, store, click: id => listeners[id + ".click"]({ target: element(id), preventDefault() {} }) };
}

check("changing the cartridge keeps the save of the one that comes out", async () => {
  const { window, store, click } = openPage();
  const game = numberedCartridge(0, 2, 8), other = numberedCartridge(0, 2, 8);
  game[6] |= 0x02;
  other[6] |= 0x02;
  other[20] = 1;                                        // one byte apart, so a different fingerprint
  const asFile = (bytes, name) => ({ name, arrayBuffer: async () => bytes.buffer });
  const saved = () => [...store.values()].map(text => atob(text).charCodeAt(0));

  await window.loadFile(asFile(game, "game.nes"));
  window.write(0x6000, 0x5A);
  click("swap");                                        // the button, before any timer has gone off
  assert.deepStrictEqual(saved(), [0x5A], "the button lost the save");

  await window.loadFile(asFile(game, "game.nes"));
  assert.strictEqual(window.read(0x6000), 0x5A, "the save did not come back");
  window.write(0x6000, 0x77);
  await window.loadFile(asFile(other, "other.nes"));    // another file, again before any timer
  assert.deepStrictEqual(saved(), [0x77], "choosing a file lost the save");

  window.write(0x6000, 0x11);
  await window.loadFile(asFile(new Uint8Array(64), "not a cartridge"));
  window.write(0x6000, 0x22);
  click("swap");
  assert.deepStrictEqual(saved().sort((a, b) => a - b), [0x22, 0x77], "a refused file sent the save to the wrong place");
});
```

Then the appendix cartridge, which uses a little of everything.

```js test
check("the appendix cartridge draws a wall, bounces a ball and beeps", () => {
  const nes = freshMachine();
  nes.insertCartridge(nes.demoCartridge());
  for (let frame = 0; frame < 10; frame++) nes.runFrame();

  const colours = new Set(nes.screen);
  assert.ok(colours.size >= 4, "expected bricks and a ball, saw " + colours.size + " colours");
  const before = [nes.memory[0], nes.memory[1]];
  nes.runFrame();
  assert.notDeepStrictEqual([nes.memory[0], nes.memory[1]], before, "the ball did not move");

  nes.samples.length = 0;
  for (let frame = 0; frame < 200; frame++) nes.runFrame();        // long enough to reach a wall
  assert.ok(Math.abs(nes.samples.length - 200 * 44100 / 60.0988) < 50, "wrong number of samples");
  let quietest = Infinity, loudest = -Infinity;
  for (const sample of nes.samples) { quietest = Math.min(quietest, sample); loudest = Math.max(loudest, sample); }
  assert.ok(loudest - quietest > 0.01, "no beep was heard");
});

check("the direction pad steers the ball", () => {
  const nes = freshMachine();
  nes.insertCartridge(nes.demoCartridge());
  for (let frame = 0; frame < 5; frame++) nes.runFrame();
  nes.hold("left", true);
  for (let frame = 0; frame < 3; frame++) nes.runFrame();
  assert.strictEqual(nes.memory[2], 0xFF, "direction should be leftward");
});

check("a board the book has not built is refused by name", () => {
  const nes = freshMachine();
  const file = nes.demoCartridge();
  file[6] = 0x30; file[7] = 0x60;                                   // board 99
  assert.throws(() => nes.insertCartridge(file), /board 99/);
});
```

Colour next. The grey switch must leave only greys, a tint must dim the other two primaries and spare its own, and the colours worked out from the signal in "Where the colours come from" must agree with the table that chapter set out to explain. The test reads that table out of the book's own source, because the table is no longer in the program.

```js test
const channels = colour => [colour & 0xFF, (colour >> 8) & 0xFF, (colour >> 16) & 0xFF];

check("the mask byte can drain the colour or tint the picture", () => {
  const nes = freshMachine();
  nes.insertCartridge(nes.demoCartridge());
  for (let frame = 0; frame < 5; frame++) nes.runFrame();
  const plain = channels(nes.screen[100 * 256 + 100]);
  assert.ok(Math.abs(plain[0] - plain[2]) > 20, "the brick should be a colour to begin with");

  nes.write(0x2001, 0x1F);                                          // grey
  nes.runFrame(); nes.runFrame();
  for (const colour of new Set(nes.screen)) {
    const [red, green, blue] = channels(colour);
    assert.ok(Math.abs(red - green) <= 1 && Math.abs(green - blue) <= 1, "not grey: " + [red, green, blue]);
  }

  nes.write(0x2001, 0x9E);                                          // tint blue
  nes.runFrame(); nes.runFrame();
  const tinted = channels(nes.screen[100 * 256 + 100]);
  assert.ok(tinted[0] < plain[0] * 0.9 && tinted[1] < plain[1] * 0.9, "red and green should dim: " + tinted + " from " + plain);

  const white = channels(nes.tints[0][0x30]), dimmed = channels(nes.tints[7][0x30]);
  assert.ok(dimmed.every((level, n) => level < white[n] * 0.8), "all three tints together should only darken");
});

check("the colours worked out from the signal match the table they replaced", () => {
  const nes = freshMachine();
  const book = fs.readFileSync(path.join(__dirname, "nes.lit.md"), "utf8");
  const table = book.match(/const television = \[([^\]]+)\]/)[1].split(",").filter(entry => entry.trim()).map(Number);
  assert.strictEqual(table.length, 64);
  let worst = 0;
  for (let number = 0; number < 64; number++) {
    if ((number & 15) > 13) continue;                               // the two black columns
    const ours = channels(nes.tints[0][number]);
    const theirs = [table[number] >> 16, (table[number] >> 8) & 0xFF, table[number] & 0xFF];
    for (let n = 0; n < 3; n++) worst = Math.max(worst, Math.abs(ours[n] - theirs[n]));
  }
  assert.ok(worst <= 6, "worst difference was " + worst + " out of 255");
});
```

Time. A frame must last the right number of processor cycles on both consoles, and make the right number of sound samples. With the picture switched on, the American chip drops one dot from every other frame, so its frames average half a cycle rather than two thirds over 29,780.

```js test
check("a frame is the right length on both consoles", () => {
  const nes = freshMachine();
  for (const [region, cycles, samples] of [["america", 29780.5, 733.8], ["europe", 33247.5, 881.9]]) {
    nes.insertCartridge(nes.demoCartridge());
    nes.chooseRegion(region);
    nes.runFrame();
    const before = nes.cpu.clock;
    nes.samples.length = 0;
    for (let frame = 0; frame < 100; frame++) nes.runFrame();
    assert.ok(Math.abs((nes.cpu.clock - before) / 100 - cycles) < 0.1, region + ": " + (nes.cpu.clock - before) / 100 + " cycles a frame");
    assert.ok(Math.abs(nes.samples.length / 100 - samples) < 0.5, region + ": " + nes.samples.length / 100 + " samples a frame");
  }
});

check("a cartridge can say it wants the European console", () => {
  const nes = freshMachine();
  const count = () => { nes.runFrame(); const before = nes.cpu.clock; nes.runFrame(); return nes.cpu.clock - before; };
  const file = nes.demoCartridge();
  file[9] = 1;                                                      // the old header's one bit
  nes.insertCartridge(file);
  assert.ok(count() > 33000);
  file[9] = 0; file[7] = 0x08; file[12] = 1;                        // the new header's byte
  nes.insertCartridge(file);
  assert.ok(count() > 33000);
  nes.insertCartridge(nes.demoCartridge());
  assert.ok(count() < 30000);
});
```

### Cartridges made for the test

Most boards cannot be tested with the appendix cartridge, which is too small to have banks. So the tests build their own: every 8K of program is filled with its own bank number, and every 1K of pictures likewise. Read any address and the byte that comes back says which bank is showing there. `machineOn` puts such a cartridge into a fresh machine, and `showing` reads off what its windows hold.

```js test
function numberedCartridge(boardNumber, programBanks, pictureBanks) {
  const file = new Uint8Array(16 + programBanks * 8192 + pictureBanks * 1024);
  file.set([0x4E, 0x45, 0x53, 0x1A, programBanks / 2, pictureBanks / 8, (boardNumber & 15) << 4, boardNumber & 0xF0]);
  for (let bank = 0; bank < programBanks; bank++) file.fill(bank, 16 + bank * 8192, 16 + (bank + 1) * 8192);
  for (let bank = 0; bank < pictureBanks; bank++) file.fill(bank, 16 + programBanks * 8192 + bank * 1024, 16 + programBanks * 8192 + (bank + 1) * 1024);
  return file;
}

function machineOn(boardNumber, programBanks, pictureBanks) {
  const nes = freshMachine();
  nes.insertCartridge(numberedCartridge(boardNumber, programBanks, pictureBanks));
  return nes;
}

function showing(nes) {
  return {
    program: [0x8000, 0xA000, 0xC000, 0xE000].map(address => nes.read(address)),
    pictures: [0, 1, 2, 3, 4, 5, 6, 7].map(window => nes.getBoard().ppuRead(window * 1024)),
    mirroring: nes.getBoard().mirroring,
  };
}

check("a battery keeps its memory from one insertion to the next", () => {
  const nes = freshMachine();
  const file = numberedCartridge(0, 2, 8);
  nes.insertCartridge(file);
  assert.strictEqual(nes.batteryMemory(), null, "no battery, nothing to keep");

  file[6] |= 0x02;
  nes.insertCartridge(file);
  nes.write(0x6000, 0x5A);
  nes.write(0x7FFF, 0xA5);
  const kept = Uint8Array.from(nes.batteryMemory());
  assert.strictEqual(kept.length, 8192);

  nes.insertCartridge(file);
  assert.strictEqual(nes.read(0x6000), 0, "a fresh cartridge is blank");
  nes.insertCartridge(file, kept);
  assert.deepStrictEqual([nes.read(0x6000), nes.read(0x7FFF)], [0x5A, 0xA5]);
});

check("board 7 swaps all the program and picks one table", () => {
  const nes = machineOn(7, 32, 0);
  nes.write(0x8000, 0x13);
  assert.deepStrictEqual(showing(nes).program, [12, 13, 14, 15]);
  assert.strictEqual(showing(nes).mirroring, "high");
  nes.write(0xFFFF, 0x00);
  assert.deepStrictEqual(showing(nes).program, [0, 1, 2, 3]);
  assert.strictEqual(showing(nes).mirroring, "low");
});

check("boards 11, 34 and 66 unpack one byte into program and pictures", () => {
  let nes = machineOn(11, 16, 64);
  nes.write(0x8000, 0x52);
  assert.deepStrictEqual(showing(nes).program, [8, 9, 10, 11]);
  assert.deepStrictEqual(showing(nes).pictures, [40, 41, 42, 43, 44, 45, 46, 47]);

  nes = machineOn(66, 16, 32);
  nes.write(0x8000, 0x31);
  assert.deepStrictEqual(showing(nes).program, [12, 13, 14, 15]);
  assert.deepStrictEqual(showing(nes).pictures, [8, 9, 10, 11, 12, 13, 14, 15]);

  nes = machineOn(34, 16, 0);
  nes.write(0x8000, 2);
  assert.deepStrictEqual(showing(nes).program, [8, 9, 10, 11]);
});

check("board 71 listens only at the top of the address space", () => {
  const nes = machineOn(71, 32, 0);
  assert.deepStrictEqual(showing(nes).program, [0, 1, 30, 31]);
  nes.write(0x8000, 5);
  assert.deepStrictEqual(showing(nes).program, [0, 1, 30, 31]);
  nes.write(0xC000, 5);
  assert.deepStrictEqual(showing(nes).program, [10, 11, 30, 31]);
});

check("board 9 swaps sheets when the picture chip fetches tile $FD or $FE", () => {
  const nes = machineOn(9, 16, 128);
  assert.deepStrictEqual(showing(nes).program, [0, 13, 14, 15]);
  nes.write(0xA000, 7);
  assert.deepStrictEqual(showing(nes).program, [7, 13, 14, 15]);

  nes.write(0xB000, 2); nes.write(0xC000, 3);                       // left half: sheet 2 after $FD, sheet 3 after $FE
  nes.write(0xD000, 4); nes.write(0xE000, 5);                       // right half: sheet 4 after $FD, sheet 5 after $FE
  const board = nes.getBoard();
  board.ppuRead(0x0FD8); board.ppuRead(0x1FDB);
  assert.deepStrictEqual(showing(nes).pictures, [8, 9, 10, 11, 16, 17, 18, 19]);
  assert.strictEqual(board.ppuRead(0x1FE8), 19, "the magic tile itself comes from the old sheet");
  assert.deepStrictEqual(showing(nes).pictures, [8, 9, 10, 11, 20, 21, 22, 23]);
  board.ppuRead(0x0FE0);                                            // the wrong row of the tile: nothing happens
  assert.deepStrictEqual(showing(nes).pictures, [8, 9, 10, 11, 20, 21, 22, 23]);
  board.ppuRead(0x0FE8);
  assert.deepStrictEqual(showing(nes).pictures, [12, 13, 14, 15, 20, 21, 22, 23]);

  nes.write(0xF000, 1);
  assert.strictEqual(board.mirroring, "horizontal");
});
```

The boards that make sound need an ear. `pitch` lets the sound chip run for a while with the processor standing still, then counts how many times the output wave climbs through its middle. That is the note's frequency, and it can be compared with what the board's arithmetic says it should be. `cyclesUntilInterrupt` does the same for the boards' timers.

```js test
function pitch(nes, seconds) {
  nes.samples.length = 0;
  nes.cpu.clock += Math.round(1789773 * seconds);
  nes.runSound();
  const wave = nes.samples;
  const middle = (Math.max(...wave) + Math.min(...wave)) / 2;
  let climbs = 0;
  for (let n = 1; n < wave.length; n++) if (wave[n - 1] < middle && wave[n] >= middle) climbs++;
  return climbs / seconds;
}

function cyclesUntilInterrupt(nes) {
  for (let cycles = 1; cycles < 100000; cycles++) {
    nes.cpu.clock++;
    nes.runSound();
    if (nes.getBoard().wantsInterrupt) return cycles;
  }
  return Infinity;
}

check("boards 24 and 26 swap banks, count, and play three more voices", () => {
  const nes = machineOn(24, 32, 64);
  nes.write(0x8000, 3); nes.write(0xC000, 9);
  assert.deepStrictEqual(showing(nes).program, [6, 7, 9, 31]);
  nes.write(0xD002, 40); nes.write(0xE003, 50);
  assert.deepStrictEqual([showing(nes).pictures[2], showing(nes).pictures[7]], [40, 50]);
  nes.write(0xB003, 0x0C);
  assert.strictEqual(showing(nes).mirroring, "high");

  nes.write(0x9000, 0x7F); nes.write(0x9001, 0xFF); nes.write(0x9002, 0x81);      // a pulse of period 511
  assert.ok(Math.abs(pitch(nes, 0.5) - 1789773 / (16 * 512)) < 3, "the pulse is out of tune");
  nes.write(0x9002, 0x01);
  nes.write(0xB000, 0x20); nes.write(0xB001, 0xFF); nes.write(0xB002, 0x81);      // a sawtooth of period 511
  assert.ok(Math.abs(pitch(nes, 0.5) - 1789773 / (14 * 512)) < 3, "the sawtooth is out of tune");

  nes.write(0xF000, 0xF0); nes.write(0xF001, 0x06);                 // count 16 cycles
  assert.strictEqual(cyclesUntilInterrupt(nes), 16);
  nes.write(0xF002, 0);
  assert.ok(!nes.getBoard().wantsInterrupt, "the board should let go when told");
  nes.write(0xF000, 0xFE); nes.write(0xF001, 0x02);                 // count 2 lines
  assert.ok(Math.abs(cyclesUntilInterrupt(nes) - 2 * 341 / 3) <= 1);

  const crossed = machineOn(26, 32, 64);
  crossed.write(0xD001, 40);
  assert.strictEqual(showing(crossed).pictures[2], 40, "board 26 has two address wires crossed");
});

check("board 69 swaps banks, counts cycles, and plays three more voices", () => {
  const nes = machineOn(69, 32, 64);
  const set = (choice, value) => { nes.write(0x8000, choice); nes.write(0xA000, value); };
  set(9, 5); set(10, 6); set(11, 7);
  assert.deepStrictEqual(showing(nes).program, [5, 6, 7, 31]);
  set(3, 33);
  assert.strictEqual(showing(nes).pictures[3], 33);
  set(8, 0x04);
  assert.strictEqual(nes.read(0x6000), 4, "program at $6000");
  set(8, 0xC0);
  nes.write(0x6000, 0x77);
  assert.strictEqual(nes.read(0x6000), 0x77, "memory at $6000");
  set(12, 3);
  assert.strictEqual(showing(nes).mirroring, "high");

  set(14, 0x10); set(15, 0x00); set(13, 0x81);
  assert.strictEqual(cyclesUntilInterrupt(nes), 17);
  set(13, 0x00);
  assert.ok(!nes.getBoard().wantsInterrupt);

  const sound = (register, value) => { nes.write(0xC000, register); nes.write(0xE000, value); };
  sound(0, 0x00); sound(1, 0x01); sound(7, 0x3E); sound(8, 0x0F);   // the first tone, period 256, full volume
  assert.ok(Math.abs(pitch(nes, 0.5) - 1789773 / (32 * 256)) < 3, "the tone is out of tune");
});
```

Board 5 gets the appendix cartridge with a different number in its header. The bouncing ball does not know what board it is on, so once the three registers that put the program in place are set by hand, the game runs as before, and the test can try the board's tricks on a real picture.

```js test
function demoOnBoard5(nes) {
  const file = nes.demoCartridge();
  file[6] = 0x50;
  nes.insertCartridge(file);
  nes.write(0x5114, 0x80); nes.write(0x5115, 0x81); nes.write(0x5116, 0x80);
  for (let frame = 0; frame < 5; frame++) nes.runFrame();
}

check("board 5 rearranges program, memory and pictures four ways each", () => {
  const nes = machineOn(5, 64, 256);
  assert.strictEqual(nes.read(0xE000), 63, "the last bank is at the top when the power comes on");
  nes.write(0x5100, 3); nes.write(0x5114, 0x85); nes.write(0x5115, 0x86); nes.write(0x5116, 0x87); nes.write(0x5117, 0x88);
  assert.deepStrictEqual(showing(nes).program, [5, 6, 7, 8]);
  nes.write(0x5100, 2); nes.write(0x5115, 0x8A);
  assert.deepStrictEqual(showing(nes).program, [10, 11, 7, 8]);
  nes.write(0x5100, 1); nes.write(0x5117, 0x8D);
  assert.deepStrictEqual(showing(nes).program, [10, 11, 12, 13]);
  nes.write(0x5100, 0); nes.write(0x5117, 0x96);
  assert.deepStrictEqual(showing(nes).program, [20, 21, 22, 23]);

  nes.write(0x5100, 3); nes.write(0x5114, 0x02);
  nes.write(0x8000, 0xAB);
  assert.strictEqual(nes.read(0x8000), 0xAB, "memory in a program window");
  nes.write(0x5113, 2);
  assert.strictEqual(nes.read(0x6000), 0xAB, "the same memory seen at $6000");

  nes.write(0x5205, 200); nes.write(0x5206, 150);
  assert.strictEqual(nes.read(0x5205) | (nes.read(0x5206) << 8), 30000, "the multiplier");

  nes.write(0x5101, 3);
  for (let n = 0; n < 8; n++) nes.write(0x5120 + n, 10 + n);
  assert.deepStrictEqual(showing(nes).pictures, [10, 11, 12, 13, 14, 15, 16, 17]);
  for (let n = 0; n < 4; n++) nes.write(0x5128 + n, 30 + n);
  assert.deepStrictEqual(showing(nes).pictures, [30, 31, 32, 33, 30, 31, 32, 33], "the set written last is the one in use");
  nes.write(0x5101, 1); nes.write(0x5123, 2); nes.write(0x5127, 3);
  assert.deepStrictEqual(showing(nes).pictures, [8, 9, 10, 11, 12, 13, 14, 15]);
  nes.write(0x5101, 0); nes.write(0x5127, 2);
  assert.deepStrictEqual(showing(nes).pictures, [16, 17, 18, 19, 20, 21, 22, 23]);
});

check("board 5 has a table of its own and a table that is all one tile", () => {
  const nes = machineOn(5, 64, 256);
  const tableByte = address => { nes.write(0x2006, address >> 8); nes.write(0x2006, address & 0xFF); nes.read(0x2007); return nes.read(0x2007); };
  nes.write(0x5105, 0xE4);                                          // the four positions show tables 0, 1, the board's own, the filled one
  nes.write(0x5106, 0x42); nes.write(0x5107, 2);
  assert.strictEqual(tableByte(0x2C00), 0x42, "the filled table's tile");
  assert.strictEqual(tableByte(0x2FC0), 0xAA, "the filled table's colour");
  nes.write(0x5C05, 0x99);
  assert.strictEqual(tableByte(0x2805), 0x99, "the board's memory as a table");
  assert.strictEqual(nes.read(0x5C05), 0, "which the processor cannot read back in this style");
  nes.write(0x5104, 2);
  assert.strictEqual(nes.read(0x5C05), 0x99, "and can in this one");
});

check("board 5 counts lines by watching, and lets every tile choose its own colours", () => {
  const nes = freshMachine();
  demoOnBoard5(nes);
  nes.write(0x5203, 100); nes.write(0x5204, 0x80);
  while (!nes.getBoard().wantsInterrupt) { nes.step(); nes.runPictureChip(); }
  assert.strictEqual(nes.beam.y, 100, "the interrupt should come at the start of line 100");
  assert.ok(nes.beam.dot < 30);
  assert.strictEqual(nes.read(0x5204), 0xC0, "interrupt waiting, and a picture being drawn");
  assert.ok(!nes.getBoard().wantsInterrupt, "reading the news clears it");

  const brick = nes.screen[100 * 256 + 100];
  nes.write(0x5104, 1);
  for (let tile = 0; tile < 960; tile++) nes.write(0x5C00 + tile, tile % 32 < 16 ? 0x00 : 0x41);
  nes.runFrame(); nes.runFrame();
  assert.strictEqual(nes.screen[100 * 256 + 100], brick, "the left half keeps sheet 0 and palette 0");
  assert.strictEqual(nes.screen[100 * 256 + 200], nes.tints[0][0x0F], "the right half takes its tiles from an empty sheet");
});
```

Three more, for the chapters that have no cartridge of their own to be judged by.

```js test
check("the light gun sees a bright spot just after the beam has drawn it", () => {
  const nes = freshMachine();
  nes.insertCartridge(nes.demoCartridge());
  for (let frame = 0; frame < 5; frame++) nes.runFrame();
  assert.strictEqual(nes.read(0x4017) & 0x18, 0, "no gun, no gun bits");
  nes.memory[2] = nes.memory[3] = 0;                                // hold the ball still
  nes.runFrame(); nes.runFrame();

  const brightest = nes.screen.findIndex(colour => channels(colour).every(level => level > 220));
  assert.ok(brightest >= 0, "the ball should have a white highlight");
  Object.assign(nes.gun, { pluggedIn: true, x: brightest % 256, y: brightest >> 8, trigger: true });
  while (nes.beam.y !== nes.gun.y + 2) { nes.step(); nes.runPictureChip(); }
  assert.strictEqual(nes.read(0x4017) & 0x18, 0x10, "trigger pulled, light seen");
  while (nes.beam.y !== nes.gun.y + 40) { nes.step(); nes.runPictureChip(); }
  assert.strictEqual(nes.read(0x4017) & 0x18, 0x18, "the glow has faded");

  Object.assign(nes.gun, { x: 100, y: 100, trigger: false });       // a brick: not bright enough
  while (nes.beam.y !== 102) { nes.step(); nes.runPictureChip(); }
  assert.strictEqual(nes.read(0x4017) & 0x18, 0x08);
});

check("a frozen moment thaws into the same future", () => {
  const nes = freshMachine();
  const file = nes.demoCartridge();
  file[6] = 0x40;                                                   // the same game, on board 4
  nes.insertCartridge(file);
  for (let frame = 0; frame < 30; frame++) nes.runFrame();
  nes.write(0xC000, 37); nes.write(0xC001, 0); nes.write(0xE001, 0);     // give the board something private to remember
  const fingerprint = () => {
    let print = 0;
    for (const colour of nes.screen) print = (Math.imul(print, 31) + colour) >>> 0;
    return [print, nes.cpu.clock, nes.cpu.pc, nes.memory[0], nes.memory[1], JSON.stringify(nes.getBoard().freeze())].join();
  };

  const moment = nes.freeze();
  for (let frame = 0; frame < 90; frame++) nes.runFrame();
  const future = fingerprint();
  nes.hold("left", true);
  for (let frame = 0; frame < 20; frame++) nes.runFrame();
  nes.hold("left", false);
  assert.notStrictEqual(fingerprint(), future);

  nes.thaw(moment);
  for (let frame = 0; frame < 90; frame++) nes.runFrame();
  assert.strictEqual(fingerprint(), future);
});
```

The camera in mid-line. The test draws one solid tile into an empty table, waits for the beam to be a hundred dots along line 50, and points the camera at that tile. On a console the tile appears two columns ahead of the beam and nowhere else on the line. On the line below it is at the left edge, because that is where a line starts.

```js test
check("a new address in mid-line takes hold where the beam is, not at the left edge", () => {
  const nes = machineOn(0, 2, 0);                                   // no picture ROM, so the tiles are ours to draw
  const fill = (address, bytes) => {
    nes.write(0x2006, address >> 8);
    nes.write(0x2006, address & 0xFF);
    for (const byte of bytes) nes.write(0x2007, byte);
  };
  fill(0x0010, new Array(8).fill(0xFF));                            // tile 1 is solid colour 1
  fill(0x2283, [1]);                                                // and sits alone at row 20, column 3
  fill(0x3F00, [0x0F, 0x30]);                                       // black backdrop, white tile
  fill(0x2000, []);
  nes.write(0x2001, 0x0A);

  const tick = () => { nes.cpu.clock++; nes.runPictureChip(); };
  while (nes.beam.y !== 50 || nes.beam.dot < 100) tick();
  const column = ((nes.beam.dot - 1) >> 3) + 2;
  fill(0x0283, []);                                                 // the same tile, as a place for the camera
  while (nes.beam.y !== 52) tick();

  const white = nes.tints[0][0x30];
  const lit = y => Array.from({ length: 256 }, (_, x) => x).filter(x => nes.screen[y * 256 + x] === white);
  const eight = from => Array.from({ length: 8 }, (_, n) => from + n);
  assert.deepStrictEqual(lit(49), [], "the line above saw nothing");
  assert.deepStrictEqual(lit(50), eight(column * 8), "the tile should appear two columns ahead of the beam");
  assert.deepStrictEqual(lit(51), eight(0), "and at the left edge on the next line");
});
```

The speaker. A steady level must die away to nothing, a note near the middle of the keyboard must come through nearly whole, and a deep hum must mostly be lost.

```js test
check("the speaker blocks a steady level, thins the bass and passes a tune", () => {
  const heard = hertz => {
    const { speaker } = freshMachine();
    const sound = Array.from({ length: 44100 }, (_, n) => hertz ? Math.sin(2 * Math.PI * hertz * n / 44100) : 0.5);
    speaker(sound);
    return Math.max(...sound.slice(22050).map(Math.abs));           // how loud, once it has settled
  };
  assert.ok(heard(0) < 0.001, "a steady level came through: " + heard(0));
  assert.ok(heard(1000) > 0.85 && heard(1000) < 1, "a tune was changed too much: " + heard(1000));
  assert.ok(heard(55) < 0.1, "the lowest bass should be nearly gone: " + heard(55));
  assert.ok(heard(220) > heard(110) && heard(110) > heard(55), "lower should be quieter");
});
```

Cheat codes. The two codes that decode correctly here are the ones every description of the scheme uses as its examples. Then the code this book made up for its own cartridge has to turn the ball into a brick, and a long code on a board with windows has to wait for the right bank.

```js test
check("a cheat code changes one byte of the program, and only the byte it means", () => {
  const nes = freshMachine();
  assert.deepStrictEqual(nes.readCheat("SXIOPO"), { address: 0x91D9, value: 0xAD, wanted: -1 });
  assert.deepStrictEqual(nes.readCheat("zexpygla"), { address: 0x94A7, value: 0x02, wanted: 0x03 });
  assert.throws(() => nes.readCheat("HELLO"), /six or eight/);

  nes.insertCartridge(nes.demoCartridge());
  for (let frame = 0; frame < 5; frame++) nes.runFrame();
  assert.strictEqual(nes.ppu.sprites[1], 2, "the ball should start as tile 2");
  const around = [nes.read(0x8072), nes.read(0x8074)];
  nes.enterCheat("PAYALA");
  nes.enterCheat("GTAEAP");
  nes.runFrame();
  assert.strictEqual(nes.ppu.sprites[1], 1, "the ball should now be the brick");
  assert.deepStrictEqual([nes.read(0x8072), nes.read(0x8074)], around, "the bytes either side are untouched");
  assert.strictEqual(nes.describe(0x8072).text, "LDA #$01", "the listing shows the cheated instruction");
  assert.strictEqual(nes.read(0x8108), 0x64, "an earlier code still holds after a later one");

  nes.insertCartridge(numberedCartridge(2, 8, 0));
  assert.strictEqual(nes.read(0x8073), 0, "a new cartridge has no codes in it");
  nes.enterCheat("OPEZIALE");                                       // $99 at $A005, but only over a $03
  assert.strictEqual(nes.read(0xA005), 1, "bank 1 is showing, so the code keeps quiet");
  nes.write(0x8000, 1);
  assert.strictEqual(nes.read(0xA005), 0x99, "bank 3 is showing, so the code speaks");
  assert.strictEqual(nes.read(0xA006), 3);
});
```

The assembler is checked against the disassembler, since each undoes the other. Every opcode the machine knows is written out as bytes, read back as words, and assembled again. The words must survive the round trip, and for the official instructions so must the bytes.

```js test
check("the assembler and the disassembler undo each other", () => {
  const nes = freshMachine();
  let sameBytes = 0;
  for (let opcode = 0; opcode < 256; opcode++) {
    if (!nes.instructions[opcode]) continue;
    nes.memory.set([opcode, 0x34, 0x12], 0x300);
    const { text, length } = nes.describe(0x300);
    const { bytes } = nes.assemble(text, 0x300);
    nes.memory.set(bytes, 0x300);
    assert.strictEqual(nes.describe(0x300).text, text, "opcode " + opcode.toString(16));
    if (bytes[0] === opcode) { sameBytes++; assert.deepStrictEqual(bytes, [opcode, 0x34, 0x12].slice(0, length)); }
  }
  assert.ok(sameBytes >= 151, "only " + sameBytes + " opcodes came back as themselves");

  const { bytes, places } = nes.assemble("near = $10\n LDA near\n LDA far\n LDA #>far\nfar: .word far+1", 0xC000);
  assert.deepStrictEqual(bytes, [0xA5, 0x10, 0xAD, 0x07, 0xC0, 0xA9, 0xC0, 0x08, 0xC0]);
  assert.strictEqual(places.far, 0xC007);
  assert.throws(() => nes.assemble(" JMP nowhere", 0x8000), /nowhere/);
  assert.throws(() => nes.assemble(" BNE far\n" + " NOP\n".repeat(200) + "far:", 0x8000), /too far/);
});
```

The second cartridge is judged by its picture. From one frame to the next the bar must not move, the land must move one pixel, and the water two. That is both splits working. Then the distance must count columns, A must double the speed, and there must be music.

```js test
check("the second cartridge slides its land and water at two speeds under a bar that stays", () => {
  const nes = freshMachine();
  nes.insertCartridge(nes.flightCartridge());
  for (let frame = 0; frame < 25; frame++) nes.runFrame();          // well clear of the water changing its drawing
  const before = nes.screen.slice();
  nes.runFrame();

  const slidBy = (y, by) => { for (let x = 8; x < 240; x++) if (nes.screen[y * 256 + x] !== before[y * 256 + x + by]) return false; return true; };
  assert.ok(slidBy(20, 0), "the bar moved");
  assert.ok(slidBy(145, 1) && !slidBy(145, 0), "the land should slide one pixel a frame");
  assert.ok(slidBy(192, 2) && !slidBy(192, 0), "the water should slide two");
  assert.ok(slidBy(188, 0) && slidBy(31, 0), "the seams should be hidden in flat strips");

  assert.strictEqual(nes.getBoard().mirroring, "vertical");
  const scrolled = nes.memory[0x00];
  assert.strictEqual(nes.memory[0x10], scrolled >> 3, "the distance counts columns");
  nes.hold("a", true);
  for (let frame = 0; frame < 10; frame++) nes.runFrame();
  assert.strictEqual(nes.memory[0x00], scrolled + 20, "holding A should double the speed");

  nes.samples.length = 0;
  for (let frame = 0; frame < 30; frame++) nes.runFrame();
  assert.ok(Math.max(...nes.samples) - Math.min(...nes.samples) > 0.05, "there should be a tune");
});
```

The television has one property that can be stated exactly: a flat colour must come out as the colour in the table. And one that can only be stated roughly: a checkerboard must come out flatter than it went in.

```js test
check("the television leaves a flat colour alone and melts a checkerboard", () => {
  const nes = freshMachine();
  const picture = new Uint32Array(256 * 240);
  const channels = colour => [colour & 0xFF, (colour >> 8) & 0xFF, (colour >> 16) & 0xFF];

  for (const [tint, number] of [[0, 0x16], [0, 0x2A], [0, 0x30], [3, 0x11], [7, 0x27]]) {
    nes.sent.fill(tint * 64 + number);
    nes.startOfWave.forEach((_, y) => { nes.startOfWave[y] = (y * 4) % 12; });
    nes.television(picture);
    const wanted = channels(nes.tints[tint][number]);
    for (const at of [10 * 256 + 100, 100 * 256 + 20, 239 * 256 + 230])
      channels(picture[at]).forEach((value, n) => assert.ok(Math.abs(value - wanted[n]) <= 1, "colour " + number + " came out wrong"));
  }

  const spread = values => Math.max(...values) - Math.min(...values);
  for (let at = 0; at < nes.sent.length; at++) nes.sent[at] = ((at & 1) ^ ((at >> 8) & 1)) ? 0x11 : 0x01;
  nes.television(picture);
  const row = Array.from(picture.subarray(100 * 256 + 20, 100 * 256 + 230), colour => channels(colour)[2]);
  const clean = spread([channels(nes.tints[0][0x11])[2], channels(nes.tints[0][0x01])[2]]);
  assert.ok(spread(row) < clean * 0.75, "the checkerboard should blur: " + spread(row) + " against " + clean);
});
```

### What the community's cartridges say

The oldest and bluntest check is `nestest`. It comes with a log made on real hardware: the program counter, every register, the flags and the cycle count, written down before each of 8,991 instructions. We run the same program and compare line by line. The first 5,003 lines use only official instructions; the rest work through the unofficial ones.

The log also spells each instruction out in assembly language, so it checks the disassembler from "Looking inside" for free. The log marks unofficial instructions with a star and calls one of them by a different name, and after the instruction it adds the value it found in memory, which we do not print. The test trims those off.

```js test
const missing = name => !rom(name) && "run `npm run roms`";
wanted.push("other/nestest.nes", "other/nestest.log");

check("nestest: registers, flags, cycle count and disassembly match a real console", { skip: missing("other/nestest.nes") }, () => {
  const nes = freshMachine();
  const log = fs.readFileSync(path.join(romDir, "other/nestest.log"), "utf8").split("\n").filter(Boolean);
  assert.strictEqual(log.length, 8991);
  nes.insertCartridge(rom("other/nestest.nes"));
  nes.cpu.pc = 0xC000;                                             // the cartridge's no-picture entry point
  let cycles = 7;

  const hex = (value, width) => value.toString(16).toUpperCase().padStart(width, "0");
  for (let n = 0; n < log.length; n++) {
    const { cpu } = nes;
    const flags = (cpu.negative ? 0x80 : 0) | (cpu.overflow ? 0x40 : 0) | 0x20 | (cpu.decimal ? 8 : 0)
                | (cpu.interruptsOff ? 4 : 0) | (cpu.zero ? 2 : 0) | (cpu.carry ? 1 : 0);
    const ours = `${hex(cpu.pc, 4)} A:${hex(cpu.a, 2)} X:${hex(cpu.x, 2)} Y:${hex(cpu.y, 2)} P:${hex(flags, 2)} SP:${hex(cpu.sp, 2)} CYC:${cycles}`;
    const theirs = log[n].slice(0, 4) + " " + log[n].slice(48, 73) + " " + log[n].slice(log[n].indexOf("CYC:"));
    assert.strictEqual(ours, theirs, "first difference at log line " + (n + 1));

    const written = log[n].slice(15, 48).replace("*", " ").replace("ISB", "ISC").split(/ [=@] /)[0].trim();
    assert.strictEqual(nes.describe(cpu.pc).text, written, "disassembly at log line " + (n + 1));
    cycles += nes.step();
  }
});
```

The other cartridges are mostly by Shay Green, who signs himself blargg, and they report in one of three ways depending on their age.

- The newest write into save memory. `$6000` holds `$80` while the test runs and a result code after, where 0 is a pass, and there is text from `$6004`. A code of `$81` means *press the reset button now*.
- The 2005 sprite cartridges print `PASSED` or `FAILED` on the screen.
- The 2005 picture and sound cartridges leave a code in ordinary memory at `$F0`, where 1 is a pass.

```js test
function runBlargg(nes, maxFrames) {
  let started = false, resetAt = -1;
  for (let frame = 0; frame < maxFrames; frame++) {
    nes.runFrame();
    const signed = nes.read(0x6001) === 0xDE && nes.read(0x6002) === 0xB0 && nes.read(0x6003) === 0x61;
    const status = nes.read(0x6000);
    if (signed && status === 0x80) { started = true; resetAt = -1; }
    if (signed && status === 0x81 && resetAt < 0) resetAt = frame + 10;        // a finger takes a moment to arrive
    if (frame === resetAt) nes.pressReset();
    if (started && signed && status < 0x80) {
      let text = "";
      for (let at = 0x6004; nes.read(at) !== 0 && at < 0x7000; at++) text += String.fromCharCode(nes.read(at));
      return { passed: status === 0, text: text.trim() };
    }
  }
  return { passed: false, text: "did not finish in " + maxFrames + " frames" };
}

function runOnScreen(nes) {
  for (let frame = 0; frame < 600; frame++) nes.runFrame();
  const text = String.fromCharCode(...nes.ppu.tables.subarray(0, 960)).replace(/[^ -~]+/g, " ").replace(/ +/g, " ").trim();
  return { passed: /PASSED/i.test(text), text };
}

function runCode(nes) {
  for (let frame = 0; frame < 600; frame++) nes.runFrame();
  return { passed: nes.memory[0xF0] === 1, text: "result code " + nes.memory[0xF0] };
}

function judge(name, run, region, maxFrames) {
  const nes = freshMachine();
  nes.insertCartridge(rom(name));
  nes.chooseRegion(region);
  return run(nes, maxFrames);
}
```

Each claim is one line. `passes` says a cartridge must pass. `knownToFail` is for the cartridges this book admits to failing: the test pins down *that* they fail and says why. The day a new chapter fixes one, the test goes red, and that is the reminder to move the line and update the prose.

```js test
function passes(folder, names, claim, run = runBlargg, region = "america") {
  for (const name of names.map(name => folder + "/" + name + ".nes")) {
    wanted.push(name);
    check(claim + " [" + name + "]", { skip: missing(name) }, () => {
      const { passed, text } = judge(name, run, region, 6000);
      assert.ok(passed, text);
    });
  }
}

function knownToFail(folder, names, why, run = runBlargg, region = "america") {
  for (const name of names.map(name => folder + "/" + name + ".nes")) {
    wanted.push(name);
    check("known gap: " + why + " [" + name + "]", { skip: missing(name) }, () => {
      const { passed } = judge(name, run, region, 1500);
      assert.ok(!passed, name + " passes now: move it to `passes` and update the book");
    });
  }
}
```

**The processor.** Every instruction, official or not, gives the right answer and takes the right number of cycles, branches included. Interrupts arrive on the cycle "The last cycle of an instruction" says they do. The wasted reads are made, and a program can run at addresses where nothing answers, fed by whatever the wires remember.

```js test
passes("instr_test-v5", ["official_only", "all_instrs"], "every instruction behaves");
passes("instr_timing", ["instr_timing"], "every instruction costs the right number of cycles");
passes("branch_timing_tests", ["1.Branch_Basics", "2.Backward_Branch", "3.Forward_Branch"], "branches cost the right number of cycles", runOnScreen);
passes("cpu_interrupts_v2/rom_singles", ["1-cli_latency", "2-nmi_and_brk", "3-nmi_and_irq", "4-irq_and_dma", "5-branch_delays_irq"],
       "interrupts are noticed one cycle before an instruction ends");
passes("cpu_dummy_writes", ["cpu_dummy_writes_oam"], "a modify instruction writes twice");
passes("cpu_dummy_reads", ["cpu_dummy_reads"], "a read one page short is made before the right one", runOnScreen);
passes("cpu_exec_space", ["test_cpu_exec_space_apu", "test_cpu_exec_space_ppuio"], "a program can run where nothing answers, or out of a mailbox");
```

**The reset button.** Pressing it leaves the registers and memory as they were, moves the stack pointer down three, silences the sound chip and restarts its metronome with the setting it had.

```js test
passes("cpu_reset", ["registers", "ram_after_reset"], "the reset button leaves the processor's registers and memory alone");
passes("apu_reset", ["4015_cleared", "4017_timing", "4017_written", "irq_flag_cleared", "len_ctrs_enabled", "works_immediately"],
       "the reset button restarts the sound chip");
```

**The picture chip.** Sprite zero is hit on the right dot. The eight-sprite search behaves like the chip's, bug included. The vertical blank begins and ends on the right dot, a read that races it is settled the way a console settles it, and every other frame is one dot short. A mailbox with nothing to say echoes the last byte, and forgets it in about half a second.

```js test
passes("sprite_hit_tests_2005.10.05", ["01.basics", "02.alignment", "03.corners", "04.flip", "05.left_clip", "06.right_edge", "07.screen_bottom",
       "08.double_height", "09.timing_basics", "10.timing_order", "11.edge_timing"], "sprite zero", runOnScreen);
passes("sprite_overflow_tests", ["1.Basics", "2.Details", "3.Timing", "4.Obscure", "5.Emulator"], "the search for eight sprites", runOnScreen);
passes("blargg_ppu_tests_2005.09.15b", ["palette_ram", "sprite_ram", "vram_access", "vbl_clear_time"], "picture memory through the mailboxes", runCode);
passes("oam_read", ["oam_read"], "the sprite list can be read back");
passes("ppu_vbl_nmi/rom_singles", ["01-vbl_basics", "02-vbl_set_time", "03-vbl_clear_time", "04-nmi_control", "05-nmi_timing", "06-suppression",
       "07-nmi_on_timing", "08-nmi_off_timing", "09-even_odd_frames", "10-even_odd_timing"], "the vertical blank and its interrupt");
passes("ppu_open_bus", ["ppu_open_bus"], "a mailbox that has nothing to say echoes the last byte it carried");
passes("ppu_read_buffer", ["test_ppu_read_buffer"], "reading picture memory is one step late, and the palette is not");
passes("oam_stress", ["oam_stress"], "the sprite list survives being read and written in every order");
```

**The sound chip.** Note lengths, the metronome and its interrupt to the cycle, the fifth voice and its speeds, on both consoles. Two cartridges for each console are known gaps. They write to a voice on the very cycle the metronome ticks, where the chip ticks first and then takes the write, and we do it the other way round.

```js test
const soundTests = ["01.len_ctr", "02.len_table", "03.irq_flag", "04.clock_jitter", "05.len_timing_mode0", "06.len_timing_mode1",
                    "07.irq_flag_timing", "08.irq_timing"];
const sameCycle = "a write on the cycle the metronome ticks is taken before the tick, not after";

passes("apu_test/rom_singles", ["1-len_ctr", "2-len_table", "3-irq_flag", "4-jitter", "5-len_timing", "6-irq_flag_timing", "7-dmc_basics", "8-dmc_rates"],
       "the sound chip");
passes("blargg_apu_2005.07.30", [...soundTests, "09.reset_timing"], "the sound chip, to the cycle", runCode);
passes("pal_apu_tests", soundTests, "the European sound chip, to the cycle", runOnScreen, "europe");
knownToFail("blargg_apu_2005.07.30", ["10.len_halt_timing", "11.len_reload_timing"], sameCycle, runCode);
knownToFail("pal_apu_tests", ["10.len_halt_timing", "11.len_reload_timing"], sameCycle, runOnScreen, "europe");
knownToFail("sprdma_and_dmc_dma", ["sprdma_and_dmc_dma"], "the fifth voice always steals four cycles, where the chip steals between two and four");
```

**The controller.**

```js test
passes("read_joy3", ["thorough_test"], "eight buttons arrive in order through one wire", runOnScreen);
```

**Board 4.** Its counter is ticked by the address wire, by the picture chip and by hand, and the interrupt lands on the right dot. One cartridge is listed as a gap on purpose. There were two versions of this board's chip and they disagree about one case. We build the common one, which that cartridge calls wrong.

```js test
passes("mmc3_test_2/rom_singles", ["1-clocking", "2-details", "3-A12_clocking", "4-scanline_timing", "5-MMC3"], "board 4's counter");
knownToFail("mmc3_test_2/rom_singles", ["6-MMC3_alt"], "this cartridge wants the other version of the chip");
```

### Fetching the cartridges

The community's cartridges are not ours to hand out, so they are not in the repository. Running this file with `--fetch` downloads every one the tests named, from a collection kept on GitHub, into a folder that git ignores. Without them, the tests above are skipped, not failed.

```js test
const source = "https://raw.githubusercontent.com/christopherpow/nes-test-roms/master/";

async function fetchCartridges() {
  let failed = 0;
  for (const name of wanted) {
    const target = path.join(romDir, name);
    if (fs.existsSync(target)) continue;
    const response = await fetch(source + name);
    if (!response.ok) { console.error("could not fetch " + name + ": " + response.status); failed++; continue; }
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, Buffer.from(await response.arrayBuffer()));
    console.log("fetched " + name);
  }
  process.exit(failed ? 1 : 0);
}

if (fetching) fetchCartridges();
```

What these tests cannot say is that a game *looks* right. A cartridge that prints PASSED has checked one behaviour from the inside. Whether the sky in a particular game is the right blue, or a boss flickers the way it did in 1989, takes a person and a console.

## What this book leaves out

A reader who wants to keep going should know exactly where the edges are. Where a test cartridge marks the edge, "How we know it works" has it listed as a known gap.

- **The jam.** The twelve opcodes that freeze a real processor are treated as pauses, and the seven unstable ones always give their most common answer.
- **The tile at a join.** A new address written to `$2006` in the middle of a line takes hold in the right column, but the one tile the chip was fetching at that instant is given to the new address whole, where a console can show a mixture of the two.
- **The harmless wasted reads.** The processor's wasted reads are made where one could land on a mailbox. The ones that can only land on the pile or the zero page are skipped.
- **Writes on the tick.** A write to a sound voice on the very cycle the metronome ticks is taken before the tick. The chip ticks first.
- **How the fifth voice steals.** Fetching a sample byte costs the processor four cycles here. On a console it costs up to four, depending on what the processor was doing, and if it lands on a read of the controller it can make the controller lose a button. Games that play samples read the controller twice and compare for that reason.
- **The rest of some boards.** Board 1 is the common kind: the few cartridges with 512K of program, or more than 8K of memory, borrow spare bits of its picture registers, and we do not lend them. Board 5 has no sound and cannot split the screen sideways. Board 69 plays tones without noise or envelopes. Boards 24 and 26 ignore the less common ways of arranging their picture banks. Board 4 is the commoner of two versions of its chip. None of the four boards from "Sound on the cartridge" and "The biggest board" has been checked against a real game.
- **Other boards.** Fifteen kinds of cartridge are built. There were over two hundred, among them two more with sound chips, one of which is a small FM synthesiser.
- **Other things to plug in.** Two controllers and a light gun are all there is: no four-player adapter, no paddle, no keyboard, no disk drive.
- **A better television.** "What the television does to it" plays a plain set with the simplest filter, at one colour for each pixel, and uses the American signal for both consoles. The speaker's three filters are the American console's as well.
- **Keeping a moment.** Saved moments and the rewind pile are lost when the page is closed.

Each of these is a self-contained piece of work, and the structure of the book shows where it would go.

## The names other people use

This book chose its own words, because the usual ones are abbreviations that explain nothing until you already know what they stand for. But the usual ones are what you will meet everywhere else, above all on the NESdev wiki, where nearly every fact in these chapters was first written down. This table is for the reader who goes on.

| In this book | Elsewhere |
|---|---|
| the processor | the CPU. A Ricoh 2A03, which is a 6502 with the sound chip in the same package; 2A07 in Europe |
| the picture chip | the PPU, *picture processing unit*: 2C02, or 2C07 in Europe |
| the sound chip | the APU, *audio processing unit* |
| the American and the European console | NTSC and PAL, after their television systems |
| a board, and its number | a *mapper*, and its mapper number. Our fifteen are NROM (0), MMC1 (1), UxROM (2), CNROM (3), MMC3 (4), MMC5 (5), AxROM (7), MMC2 (9), Color Dreams (11), VRC6 (24 and 26), BNROM (34), GxROM (66), Sunsoft FME-7 (69) and Camerica (71) |
| the cartridge file and its header | an iNES file, after the emulator that first used the format |
| the program, the pictures | PRG ROM and CHR ROM. Pictures that are memory are CHR RAM |
| save memory | PRG RAM, or SRAM, or work RAM |
| windows, and sliding them | banks, and bank switching |
| the wiring of the tables | mirroring |
| a sheet of tiles | a pattern table |
| a table of tiles | a nametable |
| the colour area at the end of a table | the attribute table |
| the eight mailboxes | the PPU registers: PPUCTRL, PPUMASK, PPUSTATUS, OAMADDR, OAMDATA, PPUSCROLL, PPUADDR and PPUDATA, in order from `$2000` |
| `camera`, `nextCamera`, `fineX`, `halfWritten` | *v*, *t*, *x* and *w*, sometimes called the loopy registers after the person who worked them out |
| the byte `$2007` is one step behind with | the read buffer |
| the sprite list | OAM, *object attribute memory* |
| the short list of eight | secondary OAM |
| the gulp through `$4014` | OAM DMA, or sprite DMA |
| the beam's line and dot | scanline and cycle, or dot |
| the frame-finished flag | the vblank flag |
| tint and grey | colour emphasis and greyscale |
| the address wire | A12 |
| a voice | a channel |
| the fifth voice, and its sampler | the DMC, *delta modulation channel*. Its samples are called DPCM |
| the metronome | the frame counter, or frame sequencer |
| a note's length | the length counter |
| stolen cycles | DMA, or cycle stealing |
| the instructions nobody wrote down | unofficial, undocumented or illegal opcodes |
| wasted reads | dummy reads |
| wires that remember | open bus |
| `orange` and `purple` | I and Q |
| the light gun | the Zapper |
| a moment | a save state |
| the wedge that takes cheat codes | the Game Genie |

## Colophon

The source of this book is one Markdown file. A short script reads it and writes three things: this page, a file called `nes.js` containing only the machine, and a file called `nes.test.js` containing the machine's tests. Blocks marked *host* go into the page and not into `nes.js`, so the bare machine can be run without a browser. Blocks marked *test* go only into the third file.

The source and the script are at [github.com/sadovsky/literate_nes](https://github.com/sadovsky/literate_nes). `npm test` weaves the book and runs every test in it.

The cartridges the tests rely on were written by the NES development community, most of them by Shay Green and Kevin Horton, and the facts in these chapters are theirs and their colleagues': worked out over thirty years with oscilloscopes, logic analysers, and in the end photographs of the chips themselves, and written down on the NESdev wiki for anyone to read.

Before the chapters from "The fifth voice" onward were written, the machine was also run against a dozen freely released homebrew programs on boards 0 to 4, including a vertical shooter with a split status bar on board 4. No commercial game was used to write or test this book.
