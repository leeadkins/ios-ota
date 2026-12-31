# iOS OTA

Install a signed iPhone or iPad build from Safari over your tailnet. Build on your Mac, keep the development signature, and install from anywhere your phone can reach the Mac. No archive, Ad Hoc export, or local network discovery required.

One native [Blood](https://github.com/anomalyco/blood) executable serves the library, runs the menu bar app and powers the CLI. Codex and Claude Code skills ship inside the app.

## Install from source

Use an Apple silicon Mac with macOS 15 or later and Apple Command Line Tools (or Xcode). Run without sudo. The Mac app is ad hoc signed locally and isn't notarized. iOS OTA leaves the iOS signature intact.

If you don't have Blood, review the [official installer](https://blood-lang.org/install.sh) and install [Blood 0.0.28](https://github.com/anomalyco/blood/releases/tag/v0.0.28) with `curl -fsSL https://blood-lang.org/install.sh | sh -s -- --version 0.0.28`. If you already use Blood, the project pins that toolchain.

```sh
export PATH="$HOME/.blood/bin:$HOME/.local/bin:$PATH"
git clone https://github.com/leeadkins/ios-ota.git
cd ios-ota
./install.sh
"$HOME/Applications/iOS OTA.app/Contents/MacOS/ios-ota" --install cli
ios-ota --help
```

Add the export to your shell profile for future terminals. This installs the app and links only the CLI. Leave the app closed for temporary delivery. Opening it starts serving the saved library.

## Prepare both devices

1. Install the [Tailscale Mac app](https://tailscale.com/docs/concepts/macos-variants) in `/Applications`. iOS OTA runs `/Applications/Tailscale.app/Contents/MacOS/Tailscale` directly. Both standalone and App Store apps support [port sharing](https://tailscale.com/docs/reference/tailscale-cli/serve). A CLI alone on PATH won't work.
2. Connect both devices to the same tailnet. Have an admin enable [MagicDNS and HTTPS certificates](https://tailscale.com/docs/how-to/set-up-https-certificates). Certificate issuance makes the Mac's full DNS name public. Allow the device to reach the chosen HTTPS port under your tailnet rules. Keep **Funnel off** for these routes.
3. [Register the device](https://developer.apple.com/help/account/devices/register-a-single-device) with your development team and enable [Developer Mode](https://developer.apple.com/documentation/xcode/enabling-developer-mode-on-a-device/) on it. If the setting is missing, start pairing with Xcode.
4. In Xcode, select your team under Signing & Capabilities for the app and each extension. Build for a physical iOS destination, then locate the signed `.app` in Products → Show in Finder. Every embedded app and extension profile must include your device. Simulator builds won't work.

## Send one build

Replace the example path with your existing device build. `--check` packages locally, verifies the extracted signature and checks for unexpired profiles with at least one device in common. It can't tell whether that device is yours.

```sh
app="/path/to/Example.app"
ios-ota "$app" --check
ios-ota "$app" --minutes 30
```

Open the printed link privately in Safari on the device, tap **Install**, confirm and launch the app to check the expected version. Installing the same bundle ID can replace your app. Older builds may be incompatible with newer local data.

Keep the Mac awake and connected. Leave the command running until installation finishes. The link expires after 30 minutes here (default two hours). Ctrl-C ends the session early. Normal shutdown removes staging files. Temporary builds stay out of the library.

**If HTTPS stalls**, stop the attempt and check [Tailscale Serve approval](https://tailscale.com/docs/features/tailscale-serve). The app may hide the consent prompt. Ask an admin to enable HTTPS directly, or run `/Applications/Tailscale.app/Contents/MacOS/Tailscale serve 3000` in Terminal only if you intend to share a local test service on port 3000. Substitute the actual test port if different. Follow the consent URL, leave Funnel unchecked, then press Ctrl-C before retrying. If the Mac succeeds but Safari fails, check the device's VPN, DNS and port access. The Mac checks HTTPS readiness only.

## Keep a library

Opening the menu app automatically serves **all saved builds** over HTTPS on port 10443. Anyone who can reach that port and has the bookmark can download current and future builds while served. The bookmark doesn't expire when you pause or quit.

```sh
ios-ota --workspace Example.xcworkspace --save "Reader · Offline support"
ios-ota --list
open "$HOME/Applications/iOS OTA.app"
```

Use **Show QR Code** to bookmark the library on your device. Refresh after saving. **Pause Server** or **Quit iOS OTA** stops access until serving resumes. **Keep Mac Awake** prevents idle sleep. With the app closed, `ios-ota --library --minutes 60` serves the same library for one hour. Expired profiles disable downloads.

An explicit `.app` path works in place of `--workspace Example.xcworkspace` for all build operations. Workspace lookup requires exactly one Debug-iphoneos product in the matching default DerivedData folder. Check that it contains your intended changes. The CLI doesn't compile your project or attach a debugger.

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

## Optional integrations

Choose **Agent Integration** or run the bundled executable with one option below. Use `all` for the CLI and both skills. `./install.sh --all` builds the app and requests all three links in one step.

```sh
"$HOME/Applications/iOS OTA.app/Contents/MacOS/ios-ota" --install all
```

| Option | User-owned link |
| --- | --- |
| `cli` | `~/.local/bin/ios-ota` |
| `codex` | `~/.agents/skills/ios-ota` |
| `claude` | `~/.claude/skills/ios-ota` |

Both agents use [one skill](skills/ios-ota/SKILL.md). Restart the agent after installation. Try “Save the existing signed build to my iOS OTA library as Offline reader.” The links follow app updates at the same location. Existing unrelated files and links are left alone. If a path conflicts, choose individual links or resolve the conflict before retrying. Quit the app before upgrading. To uninstall, quit the app and remove only its links and app. Saved builds remain on disk.

## Access and storage

- The server listens on IPv4 loopback. A foreground Tailscale Serve process exposes private HTTPS on port 10443 for the library. Temporary sessions choose a separate port. Access depends on tailnet rules. Never enable public Funnel for these routes.
- Treat links and QR codes as credentials. Anyone with network access and the link can download the IPA, including embedded profile information. The library link covers future builds. Keep it out of logs, screenshots, source and issues.
- By default the library keeps the ten most recently saved distinct IPAs under `~/Library/Application Support/ios-ota`. Saving the same bytes refreshes the label and date. To invalidate a bookmark, stop all library servers, move the store's `key` file aside and restart. Use `IOS_OTA_STORE` to select an isolated directory.

## Support

For reproducible bugs, [open an issue](https://github.com/leeadkins/ios-ota/issues) with the commit, OS and tool versions, failing step and redacted error. Omit private links, QR codes, hostnames, identifiers, profiles, builds and raw logs.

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
