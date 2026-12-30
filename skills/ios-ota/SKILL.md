---
name: ios-ota
description: Manage saved builds, prune the local library, or package, check, save and privately deliver a signed iOS device build to a physical iPhone or iPad over Tailscale. Use for remote phone installs, temporary Safari links, and the iOS OTA build library. Excludes simulator previews, debugging sessions, TestFlight, and explicit AXe distribution.
---

Run on the Mac that owns the intended checkout. Use `ios-ota` or `~/.local/bin/ios-ota`. If missing, use Agent Integration in the iOS OTA menu bar app. The app, CLI and skill are distributed together.

## Select the artifact

- Follow the checkout's build instructions. Build only when authorized. For a requested fresh build, use its incremental Debug device workflow with a generic iOS destination. Preserve signing, caches, profiles and bundle identifiers.
- Prefer the exact signed device .app from the successful build. Alternatively use `--workspace Example.xcworkspace` in the correct worktree for a unique Debug-iphoneos product in default DerivedData. Confirm provenance and freshness before delivery. A workspace match alone cannot prove the current diff is included.
- Never substitute a simulator build. Do not archive, re-sign or change device registration for this workflow.

## Choose one action

- Check only: `ios-ota /path/to/Example.app --check`. This verifies the packaged signature and profiles locally.
- Temporary install: `ios-ota --workspace Example.xcworkspace --minutes 120` or `ios-ota /path/to/Example.app`. Keep the foreground process running in a long-lived session. Wait for the verified HTTPS link. Stop just that session with Ctrl-C. Do not save the build unless requested.
- Save for later: `ios-ota /path/to/Example.app --save "Branch · short description"`. Confirm with `ios-ota --list`. Saving applies the configured retention limit across apps (default ten distinct IPAs) and makes the build available immediately if the library is running.
- For requested library access, use the menu bar app and existing bookmark. Launch the installed app if needed. Respect manual pause. Alternatively use `ios-ota --library --minutes 120` if the app is not serving. Never run competing library servers or reset other Serve routes.

## Manage saved builds locally

Run `ios-ota list` before and after cleanup. Only delete builds or change retention when requested. Use `ios-ota delete ID` with the full ID from the list for one build. Use `ios-ota prune --expired` for expired profiles or `ios-ota prune --keep N` for one-time pruning across apps. Use `ios-ota retention N` only for a persistent change. It prunes immediately and on future saves (1–100). Reserve `ios-ota clear --yes` for explicitly clearing all saved builds. Deletion is permanent and preserves the library bookmark.

## Hand off privately

Return a verified link only in the owner's private chat. Do not persist it in logs, source, screenshots or tickets. Anyone able to reach the port over the tailnet and holding the link can download the IPA. A library bookmark also covers future builds. Never use Funnel or public hosting.

Open in Safari on the provisioned device with Tailscale connected. Confirm Install and keep the Mac awake and connected. Developer Mode may be required. A matching bundle ID can replace an existing app. Older builds may be incompatible with newer local data. Do not uninstall to troubleshoot. Distinguish delivery verification from confirmed installation on the device.
