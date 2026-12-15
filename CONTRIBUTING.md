# Contributing

Thank you for looking. The most useful things right now are, in order:

1. **What you built and where the kit got in the way.** Post it in [Discussions](https://github.com/abenjamin765/shapeslab/discussions).
2. **Problems:** anything that looks wrong, moves wrongly, or fails with a keyboard, a screen reader, reduced motion or forced colours. Use [Report a problem](https://github.com/abenjamin765/shapeslab/issues/new/choose).
3. **Pull requests** for fixes. For a new component or a change to how one looks, open a discussion first: each language has a strict look, and we'd rather agree before you spend the time.

## Working on it

```sh
npm install
npm run dev      # http://127.0.0.1:4310/
npm run build    # regenerate docs and catalogs from the READMEs
npm test         # every component in Chromium, WebKit and Firefox, both languages, then the apps, install, links and pages
```

A component lives in `components/<name>/`: its script, its structure CSS, one skin per language, a demo page, a README that becomes its docs, and a test. Run `npm test` before you open a pull request; a full run takes a while.

By contributing you agree your work is released under the MIT licence.
