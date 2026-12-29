// Reverse the lines of a file, byte for byte.
//
// The grader starts this program with no argument: it reads the only
// file in /input (<id>.in) and writes the answer to /output/<id>.out.
// Only the byte 0x0A (LF) ends a line. Every other byte of a line --
// CR, NUL, control characters, a leading U+FEFF, spaces and tabs at
// either end -- is kept exactly where it was. Working on the raw
// Buffer (never decoding to text) is what makes that true: no BOM is
// dropped, no multi-byte character can be split, and nothing is
// trimmed or repaired.
//
// A newline at the end of the file ends the last line; no extra empty
// line follows it. A last line without a newline is still a line and
// gets a newline in the answer. An empty file gives an empty file.

const fs = require("node:fs");
const path = require("node:path");

const LF = 10;

function main() {
  const names = fs.readdirSync("/input");
  let inputName = null;
  for (const name of names) {
    if (name.endsWith(".in")) {
      inputName = name;
      break;
    }
  }
  if (inputName === null) {
    throw new Error("no .in file in /input");
  }
  const id = inputName.slice(0, -3);
  const data = fs.readFileSync(path.join("/input", inputName));

  if (data.length === 0) {
    fs.writeFileSync(path.join("/output", id + ".out"), data);
    return;
  }

  // Collect the start offset of every line. Buffer.indexOf scans in
  // native code, so finding up to 1,000,000 newlines stays fast.
  let starts = new Int32Array(1024);
  let count = 0;
  let pos = 0;
  for (;;) {
    if (count === starts.length) {
      const bigger = new Int32Array(starts.length * 2);
      bigger.set(starts);
      starts = bigger;
    }
    starts[count] = pos;
    count += 1;
    const nl = data.indexOf(LF, pos);
    if (nl === -1) {
      break;
    }
    pos = nl + 1;
    if (pos === data.length) {
      // The final newline ended the last line; nothing follows it.
      break;
    }
  }

  const endsWithLf = data[data.length - 1] === LF;
  const out = Buffer.alloc(data.length + (endsWithLf ? 0 : 1));

  // Copy the lines back to front, each followed by a single LF.
  // data.copy is a native memcpy, so long lines cost almost nothing.
  let dest = 0;
  for (let i = count - 1; i >= 0; i -= 1) {
    const start = starts[i];
    let end;
    if (i + 1 < count) {
      end = starts[i + 1] - 1; // exclude this line's newline
    } else if (endsWithLf) {
      end = data.length - 1;
    } else {
      end = data.length;
    }
    if (end > start) {
      data.copy(out, dest, start, end);
      dest += end - start;
    }
    out[dest] = LF;
    dest += 1;
  }

  fs.writeFileSync(path.join("/output", id + ".out"), out);
}

main();
