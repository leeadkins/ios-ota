# iOS OTA

Install a signed iPhone or iPad build from Safari over your tailnet. Build on your Mac, keep the development signature, and install from anywhere your phone can reach the Mac. No archive, Ad Hoc export, or local network discovery required.

One native [Blood](https://github.com/anomalyco/blood) executable serves the library, runs the menu bar app and powers the CLI. Codex and Claude Code skills ship inside the app.

## Quick start

You need an Apple silicon Mac running macOS 15 or later, Apple command line tools and [Blood 0.0.28](https://github.com/anomalyco/blood/releases/tag/v0.0.28) to build from source. Install Tailscale at `/Applications/Tailscale.app`, connect both devices and enable [Tailscale Serve](https://tailscale.com/docs/features/tailscale-serve) with HTTPS. Use an iPhone or iPad covered by the development profiles, with Developer Mode enabled.

```sh
git clone https://github.com/leeadkins/ios-ota.git
cd ios-ota
blood toolchain install 0.0.28
./install.sh --all
open "$HOME/Applications/iOS OTA.app"
```

Run without sudo. Use `./install.sh` for just the app. Add `~/.local/bin` to your PATH if needed. The local build is ad hoc signed for macOS and isn't notarized. The signing of the iOS build is unchanged.

### Send one build

```sh
ios-ota /path/to/Example.app --minutes 30
```

Open the private link in Safari on your phone, tap **Install**, and confirm. Keep the foreground command running through installation. The default lifetime is two hours. Ctrl-C closes the session and removes its staging directory. A temporary build is never added to the saved library.

### Keep a library

```sh
ios-ota --workspace Example.xcworkspace --check
ios-ota --workspace Example.xcworkspace --save "Reader · Offline support"
ios-ota --list
```

Open **Show QR Code** in the menu bar and bookmark the page on your phone. Refresh to see new builds. The menu bar app serves until paused or quit. Keep Mac Awake prevents idle system sleep while enabled. There is no login item or persistent system job. For a time-limited library server with the app closed, run `ios-ota --library --minutes 60`.

An explicit .app path works in place of `--workspace Example.xcworkspace` for all build operations. Workspace lookup requires exactly one Debug-iphoneos product in the matching default DerivedData folder. Check that it contains your intended changes. The CLI packages an existing device build and verifies its signature, profile expiration and common device coverage after extraction. It doesn't compile your project or attach a debugger.

### Manage saved builds

Open **Manage Builds** on the Mac to see total IPA size, delete a single build, remove expired builds, clear the library or change **Keep Latest**. The menu asks before deleting. The phone page has no management controls.

| Command | Effect |
| --- | --- |
| `ios-ota list` or `ios-ota --list` | Show IDs, dates, sizes, expired profiles and the current limit. |
| `ios-ota delete ID` | Delete one build using its full ID or a unique prefix of at least eight lowercase hex digits. |
| `ios-ota prune --expired` | Delete builds whose provisioning profiles have expired. |
| `ios-ota prune --keep 3` | Keep the newest three across all apps once. |
| `ios-ota retention 5` | Keep the newest five now and after each save. |
| `ios-ota clear --yes` | Delete all saved builds. |

Counts range from 1 to 100. CLI deletions are immediate and permanent. Removing a build breaks its install link but preserves the library bookmark, retention setting and apps already installed on devices.

## Agent integration

Choose **Agent Integration** in the menu bar, or run the bundled executable directly.

```sh
"$HOME/Applications/iOS OTA.app/Contents/MacOS/ios-ota" --install all
```

| Option | User-owned link |
| --- | --- |
| `cli` | `~/.local/bin/ios-ota` |
| `codex` | `~/.agents/skills/ios-ota` |
| `claude` | `~/.claude/skills/ios-ota` |

Both agents use [one skill](skills/ios-ota/SKILL.md). Restart the agent after installation. Try “Save the existing signed build to my iOS OTA library as Offline reader.” The links follow app updates at the same location. Existing unrelated files and links are left alone. If upgrading from the prototype, quit it and move its app and old links aside before installing. To uninstall, quit the app and remove only its links and app. Saved builds remain on disk.

## Access and storage

- The server listens on IPv4 loopback. A foreground Tailscale Serve process exposes private HTTPS on port 10443 for the library. Temporary sessions choose a separate port. Access depends on tailnet rules. Never enable public Funnel for these routes.
- Treat links and QR codes as credentials. Anyone with network access and the link can download the IPA, including embedded profile information. The library link covers future builds. Keep it out of logs, screenshots, source and issues.
- By default the library keeps the ten most recently saved distinct IPAs under `~/Library/Application Support/ios-ota`. Saving the same bytes refreshes the label and date. To invalidate a bookmark, stop all library servers, move the store's `key` file aside and restart. Use `IOS_OTA_STORE` to select an isolated directory.
- Reinstalling a bundle ID can replace your current app. Older builds may be incompatible with newer local data. A successful HTTPS check confirms delivery from the Mac. Confirm installation separately on the device.

## Development

```sh
(cd menu && blood test && blood check && blood lint)
./build.sh
./tests/install.sh
./release.sh
```

The release script produces an arm64 ZIP and SHA-256 checksum under `build/`. Nothing is uploaded. The bundle includes the MIT license and [Blood notices](notices/blood/THIRD-PARTY-NOTICES.md). Packaging uses macOS utilities including ditto, codesign, security, plutil, zip, unzip and shasum.

Optional integration tests require Node 22+. Preview uses playwright-core and WebKit (`WEBKIT` can override the executable). Delivery needs a saved, unexpired build. Temporary testing publishes a real one-minute tailnet link to the supplied device app and checks the IPA digest. Omit `expiry` to exercise SIGINT instead.

```sh
bin="build/iOS OTA.app/Contents/MacOS/ios-ota"
node tests/cleanup.cjs
node tests/preview.cjs "$bin"
node tests/delivery.cjs "$bin"
node tests/temporary.cjs "$bin" /path/to/Example.app expiry
```

[MIT](LICENSE)
