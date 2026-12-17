// Fastest nested JSON flattener to dotted CSV — make.fun entry.
// Reads the only file in /input (<id>.in), writes /output/<id>.out.
// Node.js 22 standard library only, no network.
//
// Strategy (least CPU): one JSON.parse, one recursive walk that records
// every leaf cell (already CSV-escaped) into flat name/value arrays and
// registers each column name in a null-prototype object (so keys like
// __proto__ / constructor are ordinary names). Column names are then
// sorted once with JavaScript's default sort() (UTF-16 code units),
// mapped to indexes in another null-prototype object, and each row is
// materialised as a pre-filled array joined with commas. The whole
// output is assembled from pieces and written in a single write.

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const inPrefix = inDir.endsWith('/') ? inDir : inDir + '/';
const outPrefix = outDir.endsWith('/') ? outDir : outDir + '/';

const files = readdirSync(inDir);
let file = files[0];
for (let i = 0; i < files.length; i++) {
  if (files[i].endsWith('.in')) { file = files[i]; break; }
}
const stem = file.endsWith('.in') ? file.slice(0, -3) : file;

const rows = JSON.parse(readFileSync(inPrefix + file, 'utf8'));

// CSV-escape one field: quote exactly when it holds a comma, a double
// quote, LF or CR; double any inner quotes. Nothing else is quoted.
// Quote-first indexOf checks benchmarked faster than a regex test here:
// a quote forces quoting (and the doubling replace) on its own, and
// quote-free fields skip the replace scan entirely.
function esc(s) {
  if (s.indexOf('"') >= 0) return '"' + s.replace(/"/g, '""') + '"';
  return s.indexOf(',') >= 0 || s.indexOf('\n') >= 0 || s.indexOf('\r') >= 0
    ? '"' + s + '"'
    : s;
}

const colSet = Object.create(null);
const names = []; // flat leaf column names, row after row
const vals = [];  // flat escaped cell text, parallel to names
const starts = new Array(rows.length + 1);

// Recursive flatten: plain objects recurse with a dotted prefix, every
// other value (string / number / boolean / null / array) is one cell.
// An empty object contributes nothing; null names its column with an
// empty cell; arrays stay compact JSON.stringify text.
function walk(obj, prefix) {
  // for-in over a JSON.parse object enumerates exactly its own keys
  // (nothing enumerable is inherited) and avoids a keys array per object.
  for (const k in obj) {
    const v = obj[k];
    const name = prefix === '' ? k : prefix + '.' + k;
    if (v !== null && typeof v === 'object') {
      if (Array.isArray(v)) {
        colSet[name] = 1;
        names.push(name);
        vals.push(esc(JSON.stringify(v)));
      } else {
        walk(v, name);
      }
    } else {
      colSet[name] = 1;
      names.push(name);
      if (v === null) vals.push('');
      else if (typeof v === 'string') vals.push(esc(v));
      else vals.push('' + v); // number / boolean: same text as JSON.stringify
    }
  }
}

for (let r = 0; r < rows.length; r++) {
  starts[r] = names.length;
  walk(rows[r], '');
}
starts[rows.length] = names.length;

const cols = Object.keys(colSet).sort(); // default sort: UTF-16 units
const colIndex = Object.create(null);
for (let i = 0; i < cols.length; i++) colIndex[cols[i]] = i;

const parts = new Array(rows.length + 1);
const header = new Array(cols.length);
for (let i = 0; i < cols.length; i++) header[i] = esc(cols[i]);
parts[0] = header.join(',') + '\n';

const width = cols.length;
for (let r = 0; r < rows.length; r++) {
  const cells = new Array(width).fill('');
  const end = starts[r + 1];
  for (let i = starts[r]; i < end; i++) {
    cells[colIndex[names[i]]] = vals[i];
  }
  parts[r + 1] = cells.join(',') + '\n';
}

writeFileSync(outPrefix + stem + '.out', parts.join(''));
