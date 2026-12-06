# IPTV NEXT 2026

Standalone M3U playlist manager and web player.

## Automatic public sources
The app currently attempts to load these public playlist endpoints:
- IPTV-org all channels: https://iptv-org.github.io/iptv/index.m3u
- IPTV-org country grouped list: https://iptv-org.github.io/iptv/index.country.m3u
- IPTV-org category grouped list: https://iptv-org.github.io/iptv/index.category.m3u
- IPTV-org Arabic-language list: https://iptv-org.github.io/iptv/languages/ara.m3u
- Free-TV community playlist: https://raw.githubusercontent.com/Free-TV/IPTV/master/playlist.m3u8

The sources are merged by exact stream URL, so overlaps are de-duplicated. Source refresh runs on first use and then approximately every 24 hours; the user can also refresh manually. Individual source failures do not block the others.

## Features
- Import local M3U/M3U8/TXT files and direct playlist URLs.
- Automatic merge and de-duplication.
- Filters for group/category, country and language when metadata is present.
- Search, favorites, local IndexedDB caching and Arabic/English UI.
- HTML5 playback and HLS.js support for compatible HLS streams.
- PWA app-shell caching.
- Stores all parsed channel entries locally and displays up to 10,000 filtered results at once; actual source totals vary and duplicates are removed.

## Important
- Public availability of a playlist does not establish that every stream is licensed for every territory. Only use streams you are authorized to watch.
- Availability and playback are not guaranteed. Some providers block browser access with CORS or geo/network restrictions.
- This app does not bypass access controls, subscriptions, DRM, or regional restrictions.
- The service worker caches the application shell, not live video streams.
- This is a web app; it is not an Android APK build.

## Publish
Enable GitHub Pages for the `main` branch, root folder.


## Web deployment
The site is deployed automatically to GitHub Pages by `.github/workflows/pages.yml` when Pages is configured for GitHub Actions.
