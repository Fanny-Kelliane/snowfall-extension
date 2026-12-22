Snowy:

I wanted to build a browser extension that makes snow fall on websites. I started with a particle simulationin Python using Pygame, then moved to JavaScript to make it work directly in the browser.

You can control how much snow falls, how fast it falls, the wind direction, the size and colour of the snowflakes. There are also four presets if you don't feel like
adjusting everything yourself.

I used:

- Python and Pygame for the original simulation
- JavaScript and Canvas for the browser version
- HTML and CSS for the dashboard
- Chrome APIs for saving settings
- Pytest and Node.js for testing

To try it out:

1. Go to thttps://github.com/Fanny-Kelliane/snowfall-extension/releases
2. Download `snowy-v0.1.0.zip` and unzip it.
3. Open Chrome and go to `chrome://extensions`.
4. Turn on Developer mode.
5. Click "Load unpacked" and select the unzipped folder.
6. Open or refresh a website to see snow falling. Regarding privacy, settings are saved locally in the browser. Snowy doesn't send browsing data to external servers.
<img width="1280" height="800" alt="snowy-4" src="https://github.com/user-attachments/assets/420bd5cc-5e5b-45c6-8a4a-750a89814991" />


