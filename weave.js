#!/usr/bin/env node
// weave.js: turn the literate source into a book and a program.
//
//   node weave.js nes.lit.md
//
// writes  index.html   (the book, with the emulator running inside it)
//         nes.js       (only the machine's code blocks, for use without a browser)
//    and  nes.test.js  (only the test blocks: run it with `node --test nes.test.js`)
//
// No dependencies. The Markdown understood here is the small subset the book uses:
// headings, paragraphs, lists, tables, fenced code, raw HTML blocks, and inline
// `code`, **bold**, *italic*, [links](https://...). A fence opened with ```js is part of the emulator.
// ```js host is part of the web page only. ```js test is part of the tests only. A trailing #name labels a block so that
// prose can refer to it as §#name. A block opened with ```js replaces #name takes the
// place of the earlier block with that label: the book shows both, the program gets
// only the later one.

const fs = require("fs");
const path = require("path");

const sourcePath = process.argv[2] || "nes.lit.md";
const outDir = path.dirname(path.resolve(sourcePath));
const source = fs.readFileSync(sourcePath, "utf8").replace(/\r\n/g, "\n").split("\n");

// ---------- pass one: split the file into blocks ----------

const blocks = [];
for (let i = 0; i < source.length; ) {
  const text = source[i];
  if (text.trim() === "") { i++; continue; }

  const fence = text.match(/^```(\w*)\s*(host|test)?\s*(?:#(\w+))?\s*(?:replaces\s+#(\w+))?\s*$/);
  if (fence) {
    const body = [];
    for (i++; i < source.length && !source[i].startsWith("```"); i++) body.push(source[i]);
    i++;
    blocks.push({ type: "code", language: fence[1], host: fence[2] === "host", test: fence[2] === "test", label: fence[3], replaces: fence[4], code: body.join("\n") });
    continue;
  }

  const heading = text.match(/^(#{1,3}) (.*)$/);
  if (heading) { blocks.push({ type: "heading", level: heading[1].length, text: heading[2] }); i++; continue; }

  const gather = test => { const rows = []; while (i < source.length && test(source[i])) rows.push(source[i++]); return rows; };

  if (text.startsWith("<")) blocks.push({ type: "html", html: gather(row => row.trim() !== "").join("\n") });
  else if (text.startsWith("|")) blocks.push({ type: "table", rows: gather(row => row.startsWith("|")) });
  else if (/^- /.test(text)) blocks.push({ type: "list", ordered: false, items: gather(row => /^- /.test(row)).map(row => row.slice(2)) });
  else if (/^\d+\. /.test(text)) blocks.push({ type: "list", ordered: true, items: gather(row => /^\d+\. /.test(row)).map(row => row.replace(/^\d+\. /, "")) });
  else blocks.push({ type: "paragraph", text: gather(row => row.trim() !== "" && !/^(```|#{1,3} |\||- |<)/.test(row)).join(" ") });
}

// ---------- number the code blocks and the chapters ----------

const labels = {};
let sectionNumber = 0, chapterNumber = 0;
const chapters = [];
let inAppendix = false;
for (const block of blocks) {
  if (block.type === "heading" && block.level === 2) inAppendix = block.text.startsWith("Appendix");
  if (block.type === "code" && block.language === "js") {
    block.cartridge = inAppendix;                        // the cartridges are not counted as part of the machine
    block.number = ++sectionNumber;
    if (block.label) labels[block.label] = block.number;
  }
  if (block.type === "heading" && block.level === 2) {
    const unnumbered = /^(How to read|Appendix|How we know|Colophon|What this book leaves out)/.test(block.text);
    block.chapter = unnumbered ? null : ++chapterNumber;
    block.id = "ch-" + block.text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    chapters.push(block);
  }
}

// ---------- let later blocks replace earlier ones ----------

for (const block of blocks) {
  if (!block.replaces) continue;
  const earlier = blocks.find(other => other.label === block.replaces && other.number < block.number);
  if (!earlier) throw new Error("No earlier block is labelled #" + block.replaces);
  earlier.replacedBy = block;
  block.replacing = earlier;
}

// ---------- tangle ----------

const live = blocks.filter(b => b.type === "code" && b.language === "js" && !b.replacedBy);
const join = chosen => chosen.map(b => b.code).join("\n\n");
const machine = join(live.filter(b => !b.host && !b.test));
const page = join(live.filter(b => !b.test));
const tests = join(live.filter(b => b.test));

const banner = "\"use strict\";\n// Tangled from " + path.basename(sourcePath) + ". Do not edit: edit the book.\n\n";
fs.writeFileSync(path.join(outDir, "nes.js"), banner + machine + "\n");
fs.writeFileSync(path.join(outDir, "nes.test.js"), banner + tests + "\n");

// ---------- weave ----------

const escape = text => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function inline(text) {
  return text.split(/(`[^`]+`)/).map(piece => {
    if (piece.startsWith("`") && piece.endsWith("`") && piece.length > 2) return "<code>" + escape(piece.slice(1, -1)) + "</code>";
    return escape(piece)
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\*([^*]+)\*/g, "<em>$1</em>")
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, "<a href=\"$2\">$1</a>")
      .replace(/§#(\w+)/g, (_, name) => {
        if (!(name in labels)) throw new Error("No block is labelled #" + name);
        return "<a class=\"ref\" href=\"#s" + labels[name] + "\">§" + labels[name] + "</a>";
      });
  }).join("");
}

const keywords = new Set("const let var function return if else for while of in new throw try catch async await switch case break continue typeof".split(" "));
function highlightAssembly(text) {
  return text.split("\n").map(row => {
    const [, words, note] = /^([^;]*)(;.*)?$/.exec(row);
    const shown = escape(words).replace(/(\$[0-9A-Fa-f]+\b|%[01]+\b|(?<![\w$])\d+\b)/g, "<span class=\"n\">$1</span>");
    return shown + (note ? "<span class=\"c\">" + escape(note) + "</span>" : "");
  }).join("\n");
}

function highlight(code) {
  return code.split("`").map((piece, n) => n % 2 === 1 && piece.includes("\n") ? highlightAssembly(piece) : highlightScript(piece)).join("`");
}

function highlightScript(code) {
  const token = /(\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(\b0x[0-9A-Fa-f]+\b|\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)/g;
  let out = "", last = 0, m;
  while ((m = token.exec(code))) {
    out += escape(code.slice(last, m.index));
    last = token.lastIndex;
    const [all, comment, string, number, word] = m;
    if (comment) out += "<span class=\"c\">" + escape(all) + "</span>";
    else if (string) out += "<span class=\"s\">" + escape(all) + "</span>";
    else if (number) out += "<span class=\"n\">" + all + "</span>";
    else if (keywords.has(word)) out += "<span class=\"k\">" + word + "</span>";
    else out += escape(all);
  }
  return out + escape(code.slice(last));
}

let title = "", subtitle = "";
const body = [];
let chapterOpen = false;
for (let n = 0; n < blocks.length; n++) {
  const block = blocks[n];
  if (block.type === "heading" && block.level === 1) { title = block.text; continue; }
  if (!subtitle && block.type === "paragraph" && !chapterOpen && /^\*.*\*$/.test(block.text)) { subtitle = block.text.slice(1, -1); continue; }

  if (block.type === "heading" && block.level === 2) {
    if (chapterOpen) body.push("</section>");
    chapterOpen = true;
    const eyebrow = block.chapter ? "<span class=\"eyebrow\">Chapter " + block.chapter + "</span>" : "";
    body.push("<section class=\"chapter\" id=\"" + block.id + "\">" + eyebrow + "<h2>" + inline(block.text) + "</h2>");
  }
  else if (block.type === "heading") body.push("<h3>" + inline(block.text) + "</h3>");
  else if (block.type === "paragraph") body.push("<p>" + inline(block.text) + "</p>");
  else if (block.type === "html") body.push(block.html);
  else if (block.type === "list") {
    const tag = block.ordered ? "ol" : "ul";
    body.push("<" + tag + ">" + block.items.map(item => "<li>" + inline(item) + "</li>").join("") + "</" + tag + ">");
  }
  else if (block.type === "table") {
    const cells = row => row.replace(/^\||\|$/g, "").split("|").map(cell => cell.trim());
    const [head, , ...rest] = block.rows;
    body.push("<div class=\"table\"><table><thead><tr>" + cells(head).map(c => "<th>" + inline(c) + "</th>").join("") + "</tr></thead><tbody>"
      + rest.map(row => "<tr>" + cells(row).map(c => "<td>" + inline(c) + "</td>").join("") + "</tr>").join("") + "</tbody></table></div>");
  }
  else if (block.type === "code" && block.language === "js") {
    const other = block.replacedBy || block.replacing;
    const fate = other ? "<a class=\"chunk-fate\" href=\"#s" + other.number + "\">" + (block.replacedBy ? "replaced by" : "replaces") + " §" + other.number + "</a>" : "";
    const side = block.host ? "host" : block.test ? "test" : "";
    body.push("<div class=\"chunk" + (side ? " " + side : "") + (block.replacedBy ? " replaced" : "") + "\" id=\"s" + block.number + "\"><div class=\"chunk-margin\">" + fate + "<a class=\"chunk-no\" href=\"#s" + block.number + "\">§" + block.number + (side ? "<span>" + side + "</span>" : "") + "</a></div><pre><code>" + highlight(block.code) + "</code></pre></div>");
  }
  else if (block.type === "code") body.push("<pre class=\"plain\"><code>" + escape(block.code) + "</code></pre>");
}
if (chapterOpen) body.push("</section>");

const contents = chapters.map(c => "<li><a href=\"#" + c.id + "\"><span>" + (c.chapter || "") + "</span>" + inline(c.text) + "</a></li>").join("");
const lineCount = join(live.filter(b => !b.host && !b.test && !b.cartridge)).split("\n").filter(row => row.trim() !== "").length;

const template = fs.readFileSync(path.join(__dirname, "template.html"), "utf8");
const html = template
  .split("{{title}}").join(escape(title))
  .split("{{subtitle}}").join(inline(subtitle))
  .replace("{{contents}}", () => contents)
  .replace("{{stats}}", () => sectionNumber + " blocks of code · " + lineCount + " lines of machine")
  .replace("{{body}}", () => body.join("\n"))
  .replace("{{script}}", () => "(function () {\n\"use strict\";\n" + page + "\n})();");
fs.writeFileSync(path.join(outDir, "index.html"), html);

console.log("wove index.html, tangled nes.js and nes.test.js: " + sectionNumber + " blocks, " + lineCount + " lines of machine, " + chapters.length + " chapters");
