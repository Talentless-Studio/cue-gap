# Cue Gap in one offline HTML file

Open two subtitle tracks without uploading them. The example includes a Spanish translation that merges two lines and skips the last instruction. The missing cue covers 4.000 to 5.200 seconds. Choose **Try the fix** and the 1,200 ms gap disappears.

## Build and test

Start in this directory. Use [Blood 0.0.26](https://github.com/anomalyco/blood/releases/tag/v0.0.26), Clang with wasm32, and wasm-ld on PATH (or set BLOOD_WASM_LD). The build uses Node 24. Tests also need Python 3.10+ as python3 or PYTHON.

```sh
node build.mjs
node test.mjs
```

Open the generated **cue-gap.html** in a browser with WebAssembly. The single file includes the code and sample tracks. No local server or package installation is needed to run it. The Python CLI still works on its own.

## What crosses the boundary

JavaScript reads numbered UTF-8 SRT, sorts each track and sends pairs of integer milliseconds to Wasm. Blood merges adjacent and overlapping intervals in place and subtracts translated coverage. It returns the length of the used output in elements. The host allocates disjoint Float64Array views, copies out the reported pairs and frees memory. Offsets are bytes. Lengths count elements. A regression case in test.mjs checks the surrounding sentinel values.

The page requires no network access, saves no files and displays timing only. Use local files up to 5 MiB each. Timestamps must fit JavaScript safe integers in milliseconds. The bars are approximate. Read the exact ranges in the list. For more than 200 results, the count includes all ranges and the list shows the first 200. Use the CLI for a complete report. Check wording and intentional pauses manually.

## Scope

Experimental browser companion, tested against 3,000 deterministic pairs of interval sets and the bundled subtitle fixtures. This checks the interval algorithm against Python. It does not cover every possible subtitle encoding. Use the existing command line program for automated delivery checks. The generated page includes both project and Blood license notices.
