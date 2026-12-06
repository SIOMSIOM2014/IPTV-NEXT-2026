# IPTV NEXT 2026

A standalone, installable web app for managing M3U playlists.

## Current starter features
- Import one or more local M3U/M3U8/TXT files.
- Add a direct M3U URL where the remote host permits browser access (CORS).
- Merge imported playlists and de-duplicate identical stream URLs.
- Search, filter by group, and save favorites locally.
- Built-in HTML5 player with HLS.js support for compatible HLS streams.
- Arabic/English interface and a basic service worker for app-shell caching.

## Run locally
Serve this folder with any static HTTP server, or publish it using GitHub Pages.

## Important limitations
- No channel list is bundled or fetched automatically.
- Only add streams you are authorized to access and redistribute.
- Stream availability, browser playback, and cross-origin fetching depend on the source provider.
- The service worker caches the app shell; it does not download or cache video streams.
- This is the first functional foundation, not a finished Android APK.

## License
This repository includes the GNU GPL v3 license.