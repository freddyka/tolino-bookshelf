# Tolino bookshelf

[Open the Tolino project](https://ibuiltstuff.com/projekte/tolino)

![Tolino bookshelf showing imported reading progress and a Gutenberg search](preview.png)

The screenshot uses sample reading positions and catalogue results.

I use a Tolino with KOReader. This independent browser companion reads selected progress files and lets me keep a small shelf without sharing the contents of my device.

1. Copy your book’s `.sdr` folder to your computer. In the app, select its `metadata.epub.lua` or `metadata.pdf.lua` file. You can import several at once.
2. Check the title, author, completed percentage and pages. Unknown positions stay blank. Page counts can change with display settings. Files need a title under `doc_props`. Only the supported subset of data tables is parsed. The app never evaluates Lua.
3. Save a JSON shelf before closing the page. The export only contains title, authors and available reading positions. A later import can update a record with the same title and author. Review the export before sharing it.

To find another title, submit a search term to [Gutendex](https://gutendex.com/). The link below the form also opens the query directly on [Project Gutenberg](https://www.gutenberg.org/). Saving a result records its title and author. The book stays on Project Gutenberg. Check its terms for your country.

The app keeps the shelf in memory, and reads only the files you select. It has no account, cloud sync, device credentials or bundled KOReader code. See the [KOReader User Guide](https://koreader.rocks/user_guide/) for reader settings.

## Tests

Run `node --experimental-strip-types --test reader.test.mjs` with Node.js 22.16. All test books are fictional.

## Run locally

Use Node.js 22.16 or later and pnpm 11. From this directory run

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by Vite. Add `?lang=de` for German or `?lang=en` for English. The default follows your browser. `pnpm build` type-checks the source and writes a static site to `dist/`.

## License

[MIT](LICENSE) covers this project's original source and illustrations. Third-party dependencies and linked websites keep their own terms.
