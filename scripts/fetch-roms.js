#!/usr/bin/env node
// Fetch the community test cartridges the tests run. They are not ours to
// redistribute, so they are downloaded into test/roms/ (which git ignores)
// from the nes-test-roms collection.
//
//   node scripts/fetch-roms.js

const fs = require("node:fs");
const path = require("node:path");

const SOURCE = "https://raw.githubusercontent.com/christopherpow/nes-test-roms/master/";
const wanted = [
  "other/nestest.nes",
  "other/nestest.log",
  "instr_test-v5/official_only.nes",
  "instr_test-v5/all_instrs.nes",
  "instr_timing/instr_timing.nes",
  ...["01.basics", "02.alignment", "03.corners", "04.flip", "05.left_clip", "06.right_edge", "07.screen_bottom",
      "08.double_height", "09.timing_basics", "10.timing_order", "11.edge_timing"].map(name => "sprite_hit_tests_2005.10.05/" + name + ".nes"),
  "sprite_overflow_tests/1.Basics.nes",
  "sprite_overflow_tests/2.Details.nes",
  "sprite_overflow_tests/3.Timing.nes",
  "blargg_ppu_tests_2005.09.15b/palette_ram.nes",
  "blargg_ppu_tests_2005.09.15b/sprite_ram.nes",
  "blargg_ppu_tests_2005.09.15b/vram_access.nes",
  "blargg_ppu_tests_2005.09.15b/vbl_clear_time.nes",
  "ppu_vbl_nmi/rom_singles/01-vbl_basics.nes",
  "ppu_vbl_nmi/rom_singles/02-vbl_set_time.nes",
  "ppu_vbl_nmi/rom_singles/03-vbl_clear_time.nes",
  "ppu_vbl_nmi/rom_singles/05-nmi_timing.nes",
  "apu_test/rom_singles/1-len_ctr.nes",
  "apu_test/rom_singles/2-len_table.nes",
  ...["3-irq_flag", "4-jitter", "5-len_timing", "6-irq_flag_timing", "7-dmc_basics", "8-dmc_rates"].map(name => "apu_test/rom_singles/" + name + ".nes"),
  ...["1-clocking", "2-details", "3-A12_clocking", "4-scanline_timing", "5-MMC3"].map(name => "mmc3_test_2/rom_singles/" + name + ".nes"),
];

(async () => {
  const romDir = path.join(__dirname, "..", "test", "roms");
  let failed = 0;
  for (const name of wanted) {
    const target = path.join(romDir, name);
    if (fs.existsSync(target)) continue;
    const response = await fetch(SOURCE + name);
    if (!response.ok) { console.error("could not fetch " + name + ": " + response.status); failed++; continue; }
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, Buffer.from(await response.arrayBuffer()));
    console.log("fetched " + name);
  }
  process.exit(failed ? 1 : 0);
})();
