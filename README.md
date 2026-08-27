# mdlinks-cli

A small TypeScript CLI that walks Markdown files and reports relative links whose targets do not exist. External URLs are skipped by default; pass `--ignore` to skip local prefixes too.

```sh
node --experimental-strip-types src/cli.ts docs/
node --experimental-strip-types src/cli.ts docs/ --ignore http --ignore assets
```

The command exits with status 1 when missing targets are found. Run the test suite with `npm test`.

License: MIT.
