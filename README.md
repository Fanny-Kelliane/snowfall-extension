# Snowy ❄️

> A little winter, everywhere.

Snowy is a free, customizable browser extension that
brings real-time snowfall animations to websites.

Originally developed as a Python and Pygame simulation,
Snowy evolved into a browser-native extension using
JavaScript and the HTML5 Canvas API.


## Screenshots

A preview of Snowy in action.

### Preview 1

![Snowy preview 1](store-assets/screenshots/snowy-1.png)

### Preview 2

![Snowy preview 2](store-assets/screenshots/snowy-2.png)

### Preview 3

![Snowy preview 3](store-assets/screenshots/snowy-3.png)

### Preview 4

![Snowy preview 4](store-assets/screenshots/snowy-4.png)

### Preview 5

![Snowy preview 5](store-assets/screenshots/snowy-5.png)

## Try Snowy in under two minutes

No coding, terminal commands or additional software
required beyond Google Chrome.

1. [Download the latest release](https://github.com/Fanny-Kelliane/snowfall-extension/releases/latest).
2. Download `snowy-v0.1.0.zip` from the release assets.
3. Extract the ZIP file.
4. Open Google Chrome and enter `chrome://extensions`
   in the address bar.
5. Enable **Developer mode** in the top-right corner.
6. Click **Load unpacked**.
7. Select the extracted folder containing `manifest.json`.
8. Visit or refresh any regular website.

Enjoy the snow!

To customize the animation, click the Snowy icon in
your browser's extensions menu.

## Features

- Real-time snowfall across supported websites.
- Four presets: Gentle, Classic, Blizzard and Magical.
- Adjustable snowfall intensity, speed and wind.
- Customizable particle size and color.
- Adaptive particle density based on viewport size.
- Website-specific exclusions.
- Automatically saved preferences.
- Reduced-motion accessibility support.
- Adjustable animation performance.
- Minimalist black-and-white control panel.
- No account required.

## How to use Snowy

Open the extension dashboard to:

- Enable or disable snowfall.
- Select a snowfall preset.
- Customize the animation using sliders.
- Exclude websites where snowfall is unwanted.
- Adjust advanced performance settings.
- Restore the default configuration.

## Browser compatibility

Snowy is built for Google Chrome using Manifest V3.

Snowfall runs on supported HTTP and HTTPS websites.
Browser-restricted pages, including internal Chrome
pages and the Chrome Web Store, are not supported.

## Technical architecture

Snowy consists of two implementations:

### Python prototype

The original simulation was developed using Python
and Pygame to explore particle physics, rendering,
configuration management and user interaction.

### Browser extension

The production implementation uses:

- JavaScript
- HTML5 Canvas API
- HTML and CSS
- Chrome Extension Manifest V3
- Chrome Storage API

The architecture separates configuration, particle
physics, rendering, browser lifecycle management
and user interface logic.

## Project structure

    snowfall-extension/
    ├── engine/          # Python simulation engine
    ├── extension/       # Browser extension
    │   ├── icons/
    │   ├── manifest.json
    │   ├── defaults.js
    │   ├── physics.js
    │   ├── renderer.js
    │   ├── content.js
    │   ├── popup.html
    │   ├── popup.css
    │   └── popup.js
    ├── scripts/         # Build and validation tools
    ├── tests/           # Automated tests
    ├── docs/            # Project documentation
    ├── main.py          # Python prototype entry point
    ├── PRIVACY.md
    └── README.md

## Developer setup

Clone the repository:

    git clone https://github.com/Fanny-Kelliane/snowfall-extension.git
    cd snowfall-extension

### Run the Python prototype

    python3 -m venv .venv
    source .venv/bin/activate
    pip install -r requirements.txt
    python main.py

### Run the browser extension

Open `chrome://extensions`, enable Developer mode
and load the `extension/` directory using
**Load unpacked**.

### Testing and validation

With the development dependencies installed:

    npm run check
    npm test
    python -m pytest -q
    npm run validate

### Build the distributable extension

    npm run build

The packaged extension is generated in `dist/`
alongside its SHA-256 checksum.

## Privacy

Snowy stores preferences and website exclusions
locally in the browser.

It does not use advertising, analytics or tracking,
and does not transmit browsing data to external servers.

Read the full [Privacy Policy](PRIVACY.md).

## Release and distribution

Current version: **v0.1.0**

[Download Snowy from GitHub Releases](https://github.com/Fanny-Kelliane/snowfall-extension/releases/latest).

The Chrome Web Store version is subject to Google's
review and approval process. Until it is publicly
available, Snowy can be installed using the GitHub
release and the instructions above.

## Feedback and issues

Found a bug or have a suggestion?

[Open a GitHub issue](https://github.com/Fanny-Kelliane/snowfall-extension/issues).

## About this project

Snowy was developed as an independent software
engineering learning project at CODE University
of Applied Sciences.

The project explores particle systems, modular
software architecture, browser APIs, automated
testing and software distribution.

Built from scratch by Larissa Dione Mpacko.

---

A little winter, everywhere. ❄️
