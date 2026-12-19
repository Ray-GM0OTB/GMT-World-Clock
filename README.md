# GMT World Clock

**By GM0OTB**: a desktop clock and shack display for radio amateurs, for **macOS** and **Windows**.

It shows UK time in GMT over a live satellite world map, with day/night, the greyline and city lights. Alongside are current solar indices, a 24-hour HF propagation forecast, a live DX cluster and the UK HF band plan.

![GMT World Clock](docs/screenshot.jpg)

*The screenshot uses sample solar data and DX spots.*

## Download

Get the latest installers from the **[Releases page](../../releases/latest)**:

| Platform | File | Notes |
|---|---|---|
| macOS 11+ (Apple Silicon & Intel) | `GMT-World-Clock.dmg` | Open it and drag the app to **Applications** |
| Windows 10/11 (64-bit) | `GMT-World-Clock-Setup-1.0.0.exe` | One-click install for your user account, no admin rights needed |

**First launch:** the apps aren't signed with paid Apple/Microsoft certificates, so you need to allow them once.

- **macOS:** Control-click the app › **Open** › **Open**. On macOS 15 or later you may instead need System Settings › Privacy & Security › **Open Anyway**.
- **Windows:** on the SmartScreen prompt, click **More info** › **Run anyway**.

## Features

- **GMT clock** shows whether UK clocks are on GMT or BST.
- **World time-zone map** uses NASA Blue Marble imagery by day and Black Marble by night.
  - Twilight fades between the two, with a sunrise/sunset line and a subsolar marker.
  - About 7,600 city lights fade on as the sun sets in each place.
  - Click any of about 75 cities, or anywhere on the map, to show that zone's local time, UTC offset and daylight saving.
- **My location** accepts a town name (built-in search of about 49,000 towns), a Maidenhead locator (e.g. `IO85jw`) or lat/lon.
  - Your location is marked on the map.
  - Distances, beam headings and the propagation forecast are worked out from it.
- **Solar indices:** solar flux, sunspots, A-index, Kp, X-ray class, solar wind, Bz and band noise. NOAA R/S/G scales are shown for now and the next two days.
- **24-hour HF forecast** covers each band from 160 m to 6 m.
  - It's estimated from the solar flux, NOAA's predicted Kp and the sun angle at your location.
  - Current band conditions from N0NBH and NOAA's 3-day forecast text are shown alongside.
- **Live DX cluster** updates every minute.
  - Each spot shows band, mode, country, distance (miles or km) and beam heading.
  - Use the band filter to show one band.
  - Spots appear on the map. Click a station to see where it is, with the great-circle path from you.
- **UK HF band plan** (RSGB 2026) covers 160 m to 6 m, with the 60 m channels.
  - It shows CW, narrowband, all-mode, beacon, FM and satellite segments, plus FT8 frequencies and live spots on each band.
  - Hover to see the exact frequency and segment details. Click a band to filter the DX cluster.

Data refreshes automatically: the DX cluster every minute and the solar data every 15 minutes. An internet connection is needed for the live data.

## Data sources

- Space weather: [NOAA Space Weather Prediction Center](https://www.swpc.noaa.gov/)
- Solar data and band conditions: [hamqsl.com](https://www.hamqsl.com/solar.html) (Paul Herrman, N0NBH)
- DX spots: [DX Summit](https://www.dxsummit.fi/), with [HamQTH](https://www.hamqth.com/) as a fallback
- Band plan: summarised from the [RSGB Band Plans](https://rsgb.org/main/operating/band-plans/). This is a quick-reference summary, so check the RSGB's own plan and your licence conditions.
- Imagery: NASA Blue Marble and Black Marble
- Map outlines: Natural Earth via world-atlas. Town data: GeoNames via all-the-cities.

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for the licences.

## How it's built

The whole interface is plain HTML/JS/SVG in [`web/`](web), using d3-geo and topojson, and is shared by both platforms.

- **macOS** ([`macos/`](macos)): a tiny app bundle that opens a native window with a WebKit view, using JavaScript for Automation (no Xcode needed). Feeds that block browser requests are fetched natively through a small bridge.
- **Windows** ([`windows/`](windows)): an Electron shell with the same bridge, packaged with a per-user NSIS installer.

### Build it yourself

```sh
# macOS app + .dmg  (macOS or Linux; needs python3 and: pip install pycdlib)
./scripts/build-mac.sh            # -> dist/GMT World Clock.app and dist/GMT World Clock.dmg

# Windows app + installer  (needs Node.js and NSIS's makensis)
./scripts/build-windows.sh        # -> windows/dist/GMT-World-Clock-Setup-1.0.0.exe

# Optional: regenerate the bundled city/map data in web/lib
cd scripts && npm i all-the-cities@3 world-atlas@2 && node build-data.js
```

To try the interface without building anything, open `web/index.html` in a browser. Some feeds won't load there, because browsers block cross-site requests.

## Licence

[MIT](LICENSE) © 2026 Ray, GM0OTB. Third-party components and data keep their own licences (see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)).

73 de GM0OTB
