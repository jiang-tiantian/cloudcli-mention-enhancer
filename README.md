# CloudCLI Mention Enhancer

**English** · [简体中文](README.zh-CN.md)

Type `@` in CloudCLI chat to **browse folders, find a file from a few letters, or insert a directory path** without switching to the file tree.

Suppose you remember that the user profile component lives somewhere under `src/`. Type **`@src/upf`** to find `src/components/UserProfile.tsx`, then select it and press Enter to insert the project-relative path.

## Built-in @ mentions vs. the enhancer

| Task | CloudCLI 1.37.15 | With the enhancer |
| --- | --- | --- |
| Type `@` | See the first 10 files from across the project | Browse the project root, directories first |
| Type `@src/` | See files whose paths contain `src/` at any depth | See only immediate children. Press Tab or click a directory to go deeper |
| Search from a few letters | The file name or path must contain the exact sequence | Match letters in order with gaps, so `@agts` finds `AGENTS.md` |
| Reference a directory | Only files are selectable | Press Enter or Shift-click a directory to insert a path such as `src/` |
| Choose between identical names | Results follow file tree order | Exact matches come first, with shallower paths first for identical names |
| Browse many matches | Up to 10 results | Up to 100 results per page, with next and previous controls |

**Press Tab to browse a directory or Enter to insert its path.** Inserting a directory path does not upload its contents.

This is an independently maintained patch for CloudCLI UI (https://github.com/siteboon/claudecodeui). It modifies the installed web UI and is not an official Siteboon release.

## Compatibility

| Enhancer | Verified through (UTC) | CloudCLI | Builds tested |
| --- | --- | --- | --- |
| [v1.0.1](releases/v1.0.1.md) | 2026-12-29 | 1.37.15 | Official npm build and Codex autoConnect variant |
| [v1.0.0](releases/v1.0.0.md) | 2026-12-28 | 1.37.15 | Official npm build and Codex autoConnect variant |

The enhancer has no third-party runtime dependencies. You need Node.js and write access to the CloudCLI package. The installer uses npm for automatic discovery. Other builds receive a warning and an installation attempt by default. Set `MENTION_STRICT=1` to allow installation only on verified builds. Uninstallation still works in strict mode.

## Using mentions

| Input or action | Result |
| --- | --- |
| `@` | Browse the current project root |
| `@AGENTS` or `@agts` | Search by name, preferring exact matches and shallower paths |
| `@src/` or `@src/demo` | List direct children or search recursively under `src/` |
| ↑ / ↓ · Esc | The first result is highlighted by default. Use the arrows to change selection or Esc to close |
| Tab or click a directory | Enter the directory, including names containing `@` |
| Enter or Shift-click a directory | Insert its relative path with a trailing slash |
| Click a file | Insert its relative path |

Directory paths match exact case first, then fall back to case-insensitive matching. Each page shows up to 100 results. Click 下一页 (next) or 上一页 (previous), or select the control and press Enter or Tab. Insertion removes `@`. CloudCLI’s file tree filters and depth limits apply.

## Docker Compose

Use this setup if your image has `sh` and Node.js and its entrypoint runs the supplied command. The example assumes `cloudcli start` starts your service. Check your image’s current startup command before changing it. **No specific image, host directory or mounted workspace is required.**

### 1. Choose the paths

On the Docker host, clone the repository next to your existing Compose file for the example below. If you already have a copy, use its actual directory.

```sh
git clone https://github.com/jiang-tiantian/cloudcli-mention-enhancer.git
docker compose config --services
```

Merge the following [example](docker-compose.example.yml) into the existing service. Keep its image, entrypoint, environment, ports and other mounts. Only mount trusted code. The script runs as the service user.

```yaml
services:
  cloudcli:
    volumes:
      - ./cloudcli-mention-enhancer:/opt/mention-enhancer:ro
    command: ["sh", "/opt/mention-enhancer/start.sh"]
```

| Example | What to change |
| --- | --- |
| `cloudcli` | Use the service name printed by `docker compose config --services` throughout. |
| `./cloudcli-mention-enhancer` | Host directory containing `start.sh` and the rest of this repository. For this single Compose file, the relative path starts in its directory. An absolute host path also works. |
| `/opt/mention-enhancer` | Choose an unused directory inside the container. Use the same destination in `command` and all `exec` commands. |
| `:ro` | Mount the enhancer read-only. The separate CloudCLI package must be writable. |

For example, mounting `/srv/tools/mentions:/plugins/mentions:ro` means the command must use `/plugins/mentions/start.sh`. If the repository is already visible inside the container, skip the extra mount and use its existing **container** path.

If your service uses another startup command, append the entire original command and arguments after `start.sh`, one array element per argument. For example, if the old command was `["node", "/app/server.js"]`, use `["sh", "/opt/mention-enhancer/start.sh", "node", "/app/server.js"]`. If the entrypoint ignores or reinterprets commands, keep the original startup configuration and use manual installation below.

### 2. Locate CloudCLI

By default the installer looks in `$(npm root -g)/@cloudcli-ai/cloudcli` **inside the container**. For local installations or a different npm prefix, merge the following into the service, replacing the example with the directory containing CloudCLI’s own `package.json` and `dist/`.

```yaml
environment:
  CLOUDCLI_ROOT: /app/node_modules/@cloudcli-ai/cloudcli
```

This setting locates the package only. If `cloudcli` is absent from the service user’s PATH, supply the actual startup command as described above. The installer expects `dist/index.html`, `dist/sw.js` and a matching `/assets/index-*.js` entry in the HTML. A different package layout may require changes to the patch.

### 3. Start and check

Run on the host from the Compose project directory, substituting your service name and container paths.

```sh
docker compose up -d cloudcli
docker compose logs cloudcli
docker compose exec cloudcli node /opt/mention-enhancer/manage.mjs check
```

Once invoked, `start.sh` attempts installation and runs the service command even if installation fails. If Docker cannot find the script itself, the service cannot start through it. Check the mount and command first. Repeated starts are safe for the same build. Refresh the page and try `@`, Tab, Enter and Esc. A service worker update may require a second refresh.

## Manual installation and recovery

For a running container with the repository mounted, run these commands on the host as needed.

```sh
docker compose exec cloudcli sh /opt/mention-enhancer/install.sh
docker compose exec cloudcli node /opt/mention-enhancer/manage.mjs check
```

To uninstall inside the container, run `docker compose exec cloudcli sh /opt/mention-enhancer/uninstall.sh`.

Outside Docker, run `sh install.sh` from the repository on the machine running CloudCLI. Use `node manage.mjs check` to inspect the installation and `sh uninstall.sh` to restore the originals. For a custom package location, export `CLOUDCLI_ROOT` before all three commands.

The installer checks patch locations and script syntax, backs up originals in the package root and updates the entry script, HTML and service worker. A versioned URL and import map keep lazy imports on the same entry. The worker fetches the entry from the network first. Recognized older patches can be upgraded or removed with their backups intact. Unexpected edits after installation block overwrites.

If replacement or read-back verification fails, the installer attempts rollback. Power loss, forced termination, disk failures and browser-only errors may require manual recovery. Uninstall before upgrading CloudCLI. If the UI breaks, uninstall and refresh. To disable automatic installation permanently, restore the original command, remove the extra mount and recreate the container. Changes in the container’s writable layer disappear on recreation.

## Tests

Run `node --test` for search, insertion and startup fallback. Set `TEST_CLOUDCLI_ROOT` to a trusted, unpatched CloudCLI 1.37.15 package to test installation, removal and rollback on temporary copies. Migration tests use Git commit `456c236`. For DOM interactions, point `NODE_PATH` at a directory containing jsdom 26, react 19 and react-dom 19, then run `TEST_MENTION_DOM=1 node --test` with the package path still set.

## Releases

Add `releases/vX.Y.Z.md` following the [existing format](releases/v1.0.0.md). Record the verification date, tested versions and builds, test coverage and recovery steps. Update both compatibility tables and the verified build list. Pushing the corresponding version tag triggers a GitHub Actions workflow to prepare a release draft for review.

## Project and license

The enhancer is licensed under [AGPL-3.0-or-later](LICENSE). CloudCLI UI retains its [upstream license and additional terms](https://github.com/siteboon/claudecodeui/blob/main/LICENSE).
