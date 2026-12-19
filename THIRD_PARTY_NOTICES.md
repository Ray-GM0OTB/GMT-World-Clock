# Third-party notices

GMT World Clock bundles or uses the following components and data. Each keeps its own licence.

| Component | Used for | Licence |
|---|---|---|
| [d3-geo](https://github.com/d3/d3-geo), [d3-array](https://github.com/d3/d3-array) (`web/lib`) | Map projection and drawing | ISC, © Mike Bostock |
| [topojson-client](https://github.com/topojson/topojson-client) (`web/lib`) | Decoding map outlines | ISC, © Mike Bostock |
| [world-atlas](https://github.com/topojson/world-atlas) (`web/lib/world.js`) | Country outlines, from [Natural Earth](https://www.naturalearthdata.com/) | ISC; Natural Earth data is public domain |
| [all-the-cities](https://github.com/zeke/all-the-cities) (`web/lib/lights.js`, `places.js`) | City lights and town search | Package MIT; data from [GeoNames](https://www.geonames.org/), CC BY 4.0 |
| NASA Blue Marble & Black Marble imagery (`web/img`), as packaged in [three-globe](https://github.com/vasturiano/three-globe)'s examples | Day and night map imagery | NASA imagery is public domain; three-globe is MIT |
| [Electron](https://www.electronjs.org/) (Windows build only) | Windows app shell | MIT; Chromium licences are included in the installed app |
| [NSIS](https://nsis.sourceforge.io/) (Windows build only) | Installer | zlib/libpng |

## Live data (fetched at run time, not redistributed)

- **NOAA Space Weather Prediction Center**: Kp forecast, space-weather scales, X-ray flux, solar wind and the 3-day forecast. US Government work.
- **hamqsl.com**: solar data and calculated band conditions, © Paul L Herrman, N0NBH.
- **DX Summit** (dxsummit.fi) and **HamQTH** (hamqth.com): DX cluster spots.

## Band plan

The UK HF band plan panel (`web/bandplan.js`) is a summary of the **RSGB 2026 Band Plans** for quick reference. For the authoritative plan and licence conditions, see <https://rsgb.org/main/operating/band-plans/>.
