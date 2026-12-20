# On-device symbol reader

The demonstration uses a small convolutional network trained from scratch on synthetic glyphs. No real student images went into training. To reproduce the weights on a CPU after npm ci, use Python 3.9–3.12 and a virtual environment outside the repository.

```sh
python3 -m venv /tmp/misconception-ink
source /tmp/misconception-ink/bin/activate
python -m pip install -r training/requirements.txt
python training/train_ink.py
python training/render_samples.py /tmp/misconception-ink/pages
```

The generator varies stroke width, position, angle and shape for hand-authored pen paths, Caveat and DM Sans. The fonts come from the app’s Fontsource dependencies. The network sees 1,200 glyphs for each of 18 classes. A separate set of 100 per class from the same generator is a development check. No synthetic accuracy figure establishes performance on a camera image. Small variations between machines and library builds are possible.

The model is two 3 by 3 convolutions with 10 and 18 output channels, each followed by ReLU and 2 by 2 max pooling. The final layer maps 450 features to 18 classes. The browser reads 9,856 little-endian float32 parameters. After local thresholding and connected-component grouping, each glyph is resampled onto a 20 by 20 tile. Low scores and unusual shapes trigger warnings. The scores are uncalibrated.

Supported characters are digits, plus, minus, the variable x, equals, round parentheses, slash and asterisk. Use spaced symbols in horizontal rows. The reader does not support stacked fractions, exponents, touching symbols, decimals, other letters, messy backgrounds or cursive. Review and edit every transcript before checking it. The image is processed on device in demo mode. The math checker receives the edited text. When a remote model is configured, personal images are instead sent to the configured provider. Built-in samples still run locally.

The generated images in public/ink-0.png through ink-2.png share the training style. If the model is unavailable, a labeled prepared transcript keeps the tour usable. The public experiment at /impact#reader renders new images with browser fonts and changes spacing. It runs independently of the step classifier. The integration tests in tests/ink.mjs and tests/reader.mjs cover both features.
