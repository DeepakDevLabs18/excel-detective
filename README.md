# Excel Detective

Trace formulas and spot hidden sheets or error values.

[Open tool](https://deepakdevlabs18.github.io/reverse-engineering-toolkit/excel-detective/) · [All tools](https://github.com/DeepakDevLabs18/reverse-engineering-toolkit)

Choose a standard .xlsx workbook or paste one formula per line like C2 = A2*B2. References are approximate. Ranges show endpoints. No formula execution. 12 MB of worksheet XML maximum.

Select **Try a sample**, inspect the report, then clear the example and try your own input. Save a JSON report locally.

## Run locally

[Download ZIP](https://github.com/DeepakDevLabs18/excel-detective/archive/refs/heads/main.zip), extract the folder and open **index.html**. No build or account required. The linked demo is hosted in the shared toolkit.

Inputs stay in your browser. Check reports for private data before sharing.

## Development

Run `node test.mjs` with Node 22 or later. The analysis lives in tool.js and the browser controls live in app.js.

[MIT license](LICENSE)
