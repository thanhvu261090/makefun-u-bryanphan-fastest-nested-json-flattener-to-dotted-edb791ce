[![make.fun · u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/thanhvu261090/makefun-u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/thanhvu261090/makefun-u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

# Fastest Nested JSON Flattener to Dotted CSV

Entry for the make.fun bounty "Fastest Nested JSON Flattener to Dotted
CSV" ($2 in USDC, least CPU time wins). `main.ts` runs under Node.js 22
as `node main.ts`, standard library only, no network. It reads the only
file in `/input` (`<id>.in`, a JSON array of objects) and writes the
flattened CSV table to `/output/<id>.out`.

## What it does

- Nested plain objects are flattened into dotted column names
  (`user.address.city`); a key that itself contains a dot names the same
  column as the matching nested path.
- Arrays stay as compact `JSON.stringify` text; strings are written as
  their decoded text; numbers and booleans as `JSON.stringify` writes
  them; `null` and missing fields are empty cells (a `null` still names
  its column); an empty object names no column.
- Columns are every name any row has, sorted with JavaScript's default
  `sort()` (UTF-16 code units), header always written.
- CSV is byte-exact: LF after every line including the last, a field
  (header names included) is quoted exactly when it contains a comma,
  a double quote, LF or CR, inner quotes are doubled, no BOM.

## Approach

One `JSON.parse`, one recursive walk recording each leaf cell (already
CSV-escaped) into flat name/value arrays while registering column names
in a null-prototype object — so keys like `__proto__` and `constructor`
are ordinary column names. Column names are sorted once, mapped to
indexes, and each row is materialised as a pre-filled array joined with
commas; the output is assembled from pieces and written once. No
per-row maps, no repeated column lookups beyond one index map, no
string building cell by cell.

Variants were benchmarked in-process on synthetic log-like, sparse-wide
(300 columns) and array-heavy inputs (0.2–1.5 MB): a `for-in` walk beat
`Object.keys` per object, quote-first `indexOf` field checks beat a
regex test, and flat arrays plus pre-filled row joins beat per-row
dictionaries by a wide margin on sparse tables. The shipped combination
was the fastest overall across the three shapes.

## Example

Input:

```json
[{"id":1,"user":{"name":"Ada","age":30}},{"id":2,"user":{"name":"Bob, Jr."},"active":true}]
```

Output:

```text
active,id,user.age,user.name
,1,30,Ada
true,2,,"Bob, Jr."
```

## License

MIT — see `LICENSE`.
