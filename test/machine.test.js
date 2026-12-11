// Tests for the tangled machine. Run `npm test`.
//
// The first group needs nothing but the book itself. The second group runs
// cartridges written by the NES development community; fetch them once with
// `npm run roms`. Without them those tests are skipped, not failed.

const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const root = path.join(__dirname, "..");
const romDir = path.join(__dirname, "roms");

// Every test gets a machine of its own: weave once, then load nes.js afresh each time.
execFileSync(process.execPath, [path.join(root, "weave.js"), path.join(root, "nes.lit.md")], { stdio: "ignore" });
function freshMachine() {
  const file = path.join(root, "nes.js");
  delete require.cache[require.resolve(file)];
  return require(file);
}

function rom(name) {
  const file = path.join(romDir, name);
  return fs.existsSync(file) ? new Uint8Array(fs.readFileSync(file)) : null;
}

// ---------- the book on its own ----------

test("the book weaves a page that contains the whole machine", () => {
  const page = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.ok(!/\{\{\w+\}\}/.test(page), "a template slot was left unfilled");
  assert.ok(page.includes("function runFrame()"));
  assert.ok(page.includes("insertCartridge(demoCartridge());"), "the host blocks are in the page");
  const machine = fs.readFileSync(path.join(root, "nes.js"), "utf8");
  assert.ok(!machine.includes("document."), "host code leaked into nes.js");
});

test("the appendix cartridge draws a wall, bounces a ball and beeps", () => {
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

test("the direction pad steers the ball", () => {
  const nes = freshMachine();
  nes.insertCartridge(nes.demoCartridge());
  for (let frame = 0; frame < 5; frame++) nes.runFrame();
  nes.hold("left", true);
  for (let frame = 0; frame < 3; frame++) nes.runFrame();
  assert.strictEqual(nes.memory[2], 0xFF, "direction should be leftward");
});

test("a board the book has not built is refused by name", () => {
  const nes = freshMachine();
  const file = nes.demoCartridge();
  file[6] = 0x50;                                                  // board 5
  assert.throws(() => nes.insertCartridge(file), /board 5/);
});

test("the mask byte can drain the colour or tint the picture", () => {
  const nes = freshMachine();
  nes.insertCartridge(nes.demoCartridge());
  for (let frame = 0; frame < 5; frame++) nes.runFrame();
  const channels = colour => [colour & 0xFF, (colour >> 8) & 0xFF, (colour >> 16) & 0xFF];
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
  assert.deepStrictEqual(tinted, [Math.floor(plain[0] * 0.75), Math.floor(plain[1] * 0.75), plain[2]]);
});

test("a frame is the right length on both consoles", () => {
  const nes = freshMachine();
  for (const [region, cycles, samples] of [["america", 29780.67, 733.8], ["europe", 33247.5, 881.9]]) {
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

test("a cartridge can say it wants the European console", () => {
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

test("a battery keeps its memory from one insertion to the next", () => {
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

// A cartridge made for the test: every 8K of program is filled with its own bank
// number, and every 1K of pictures likewise, so a read says which bank is showing.
function numberedCartridge(boardNumber, programBanks, pictureBanks) {
  const file = new Uint8Array(16 + programBanks * 8192 + pictureBanks * 1024);
  file.set([0x4E, 0x45, 0x53, 0x1A, programBanks / 2, pictureBanks / 8, (boardNumber & 15) << 4, boardNumber & 0xF0]);
  for (let bank = 0; bank < programBanks; bank++) file.fill(bank, 16 + bank * 8192, 16 + (bank + 1) * 8192);
  for (let bank = 0; bank < pictureBanks; bank++) file.fill(bank, 16 + programBanks * 8192 + bank * 1024, 16 + programBanks * 8192 + (bank + 1) * 1024);
  return file;
}
function showing(nes) {
  return {
    program: [0x8000, 0xA000, 0xC000, 0xE000].map(address => nes.read(address)),
    pictures: [0, 1, 2, 3, 4, 5, 6, 7].map(window => nes.getBoard().ppuRead(window * 1024)),
    mirroring: nes.getBoard().mirroring,
  };
}

test("board 7 swaps all the program and picks one table", () => {
  const nes = freshMachine();
  nes.insertCartridge(numberedCartridge(7, 32, 0));
  nes.write(0x8000, 0x13);
  assert.deepStrictEqual(showing(nes).program, [12, 13, 14, 15]);
  assert.strictEqual(showing(nes).mirroring, "high");
  nes.write(0xFFFF, 0x00);
  assert.deepStrictEqual(showing(nes).program, [0, 1, 2, 3]);
  assert.strictEqual(showing(nes).mirroring, "low");
});

test("boards 11, 34 and 66 unpack one byte into program and pictures", () => {
  let nes = freshMachine();
  nes.insertCartridge(numberedCartridge(11, 16, 64));
  nes.write(0x8000, 0x52);
  assert.deepStrictEqual(showing(nes).program, [8, 9, 10, 11]);
  assert.deepStrictEqual(showing(nes).pictures, [40, 41, 42, 43, 44, 45, 46, 47]);

  nes = freshMachine();
  nes.insertCartridge(numberedCartridge(66, 16, 32));
  nes.write(0x8000, 0x31);
  assert.deepStrictEqual(showing(nes).program, [12, 13, 14, 15]);
  assert.deepStrictEqual(showing(nes).pictures, [8, 9, 10, 11, 12, 13, 14, 15]);

  nes = freshMachine();
  nes.insertCartridge(numberedCartridge(34, 16, 0));
  nes.write(0x8000, 2);
  assert.deepStrictEqual(showing(nes).program, [8, 9, 10, 11]);
});

test("board 71 listens only at the top of the address space", () => {
  const nes = freshMachine();
  nes.insertCartridge(numberedCartridge(71, 32, 0));
  assert.deepStrictEqual(showing(nes).program, [0, 1, 30, 31]);
  nes.write(0x8000, 5);
  assert.deepStrictEqual(showing(nes).program, [0, 1, 30, 31]);
  nes.write(0xC000, 5);
  assert.deepStrictEqual(showing(nes).program, [10, 11, 30, 31]);
});

test("board 9 swaps sheets when the picture chip fetches tile $FD or $FE", () => {
  const nes = freshMachine();
  nes.insertCartridge(numberedCartridge(9, 16, 128));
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

// ---------- the community's test cartridges ----------

const missing = name => !rom(name) && "run `npm run roms`";

// nestest: a log of a real console's state before every instruction.
test("nestest: registers, flags and cycle count match a real console", { skip: missing("other/nestest.nes") }, () => {
  const nes = freshMachine();
  const log = fs.readFileSync(path.join(romDir, "other/nestest.log"), "utf8").split("\n").filter(Boolean);
  assert.strictEqual(log.length, 8991);                            // 5,003 lines of official instructions, then the rest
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
    cycles += nes.step();
  }
});

// Shay Green's cartridges report in one of three ways, depending on their age.
//  - The newest write to save memory: $6000 holds $80 while running, then a
//    result code (0 is a pass), with text from $6004.
//  - The 2005 sprite cartridges print PASSED or FAILED #n on the screen.
//  - The 2005 picture-chip cartridges leave a code in memory at $F0 (1 is a pass).
function runBlargg(name, maxFrames) {
  const nes = freshMachine();
  nes.insertCartridge(rom(name));
  let started = false;
  for (let frame = 0; frame < maxFrames; frame++) {
    nes.runFrame();
    const signed = nes.read(0x6001) === 0xDE && nes.read(0x6002) === 0xB0 && nes.read(0x6003) === 0x61;
    const status = nes.read(0x6000);
    if (signed && status === 0x80) started = true;
    if (signed && status === 0x81) { nes.pressReset(); continue; }  // "press reset now"
    if (started && signed && status < 0x80) {
      let text = "";
      for (let at = 0x6004; nes.read(at) !== 0 && at < 0x7000; at++) text += String.fromCharCode(nes.read(at));
      return { passed: status === 0, text: text.trim() };
    }
  }
  return { passed: false, text: "did not finish in " + maxFrames + " frames" };
}

function runOnScreen(name) {
  const nes = freshMachine();
  nes.insertCartridge(rom(name));
  for (let frame = 0; frame < 600; frame++) nes.runFrame();
  const text = String.fromCharCode(...nes.ppu.tables.subarray(0, 960)).replace(/[^ -~]+/g, " ").replace(/ +/g, " ").trim();
  return { passed: /PASSED/.test(text), text };
}

function runCode(name) {
  const nes = freshMachine();
  nes.insertCartridge(rom(name));
  for (let frame = 0; frame < 600; frame++) nes.runFrame();
  return { passed: nes.memory[0xF0] === 1, text: "result code " + nes.memory[0xF0] };
}

function passes(name, title, run = runBlargg, maxFrames = 3000) {
  test(title + " [" + name + "]", { skip: missing(name) }, () => {
    const { passed, text } = run(name, maxFrames);
    assert.ok(passed, text);
  });
}

// Cartridges the book admits to failing. The test pins down *that* they fail, so
// the day a chapter fixes one, this file says so and the colophon gets updated.
function knownToFail(name, why, run = runBlargg) {
  test("known gap, " + why + " [" + name + "]", { skip: missing(name) }, () => {
    const { passed } = run(name, 1500);
    assert.ok(!passed, name + " passes now: move it to `passes` and update the colophon");
  });
}

// The processor.
passes("instr_test-v5/official_only.nes", "every official instruction behaves", runBlargg, 6000);
passes("instr_test-v5/all_instrs.nes", "every unofficial instruction behaves too", runBlargg, 6000);
passes("instr_timing/instr_timing.nes", "every instruction costs the right number of cycles");

// Sprite zero: eight cartridges ask whether the hit happens, three ask on which dot.
for (const name of ["01.basics", "02.alignment", "03.corners", "04.flip", "05.left_clip", "06.right_edge", "07.screen_bottom", "08.double_height",
                    "09.timing_basics", "10.timing_order", "11.edge_timing"])
  passes("sprite_hit_tests_2005.10.05/" + name + ".nes", "sprite zero hit", runOnScreen);

// The rest of the picture chip.
passes("sprite_overflow_tests/1.Basics.nes", "too many sprites on a line", runOnScreen);
knownToFail("sprite_overflow_tests/2.Details.nes", "the sprite list is read when a line is composed, not during the line before", runOnScreen);
knownToFail("sprite_overflow_tests/3.Timing.nes", "the sprite list is read when a line is composed, not during the line before", runOnScreen);
passes("blargg_ppu_tests_2005.09.15b/palette_ram.nes", "the palette", runCode);
passes("blargg_ppu_tests_2005.09.15b/sprite_ram.nes", "the sprite list", runCode);
passes("blargg_ppu_tests_2005.09.15b/vram_access.nes", "picture memory through the mailboxes", runCode);
passes("ppu_vbl_nmi/rom_singles/01-vbl_basics.nes", "the vertical blank flag");
passes("blargg_ppu_tests_2005.09.15b/vbl_clear_time.nes", "the vertical blank ends on the right dot", runCode);
passes("ppu_vbl_nmi/rom_singles/03-vbl_clear_time.nes", "the vertical blank ends on the right dot");
knownToFail("ppu_vbl_nmi/rom_singles/02-vbl_set_time.nes", "a read on the very dot the vertical blank begins should hide it");
knownToFail("ppu_vbl_nmi/rom_singles/05-nmi_timing.nes", "the NMI is taken between instructions, not on its exact cycle");

// Sound.
passes("apu_test/rom_singles/1-len_ctr.nes", "note lengths count down");
passes("apu_test/rom_singles/2-len_table.nes", "the table of note lengths");
passes("apu_test/rom_singles/3-irq_flag.nes", "the metronome's interrupt");
passes("apu_test/rom_singles/4-jitter.nes", "the metronome starts on the right cycle");
passes("apu_test/rom_singles/5-len_timing.nes", "note lengths count down on the right cycle");
knownToFail("apu_test/rom_singles/6-irq_flag_timing.nes", "the metronome raises its interrupt once, where the chip holds it for three cycles");
passes("apu_test/rom_singles/7-dmc_basics.nes", "the fifth voice");
passes("apu_test/rom_singles/8-dmc_rates.nes", "the fifth voice's sixteen speeds");

// Board 4, whose counter is ticked by an address wire.
passes("mmc3_test_2/rom_singles/1-clocking.nes", "board 4 counts rises of the address wire");
passes("mmc3_test_2/rom_singles/2-details.nes", "board 4's counter reloads and stops");
passes("mmc3_test_2/rom_singles/3-A12_clocking.nes", "board 4's counter can be ticked by hand");
passes("mmc3_test_2/rom_singles/5-MMC3.nes", "board 4 behaves like the common revision of the chip");
knownToFail("mmc3_test_2/rom_singles/4-scanline_timing.nes", "the processor notices an interrupt a few dots early");
