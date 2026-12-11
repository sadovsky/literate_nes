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
