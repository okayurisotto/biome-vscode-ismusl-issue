# [biome-vscode-ismusl-issue](https://github.com/okayurisotto/biome-vscode-ismusl-issue)

The [Biome extension for VS Code (`biomejs.biome`)](https://github.com/biomejs/biome-vscode) selects the appropriate Biome binary based on the operating environment. However, I discovered that in a Dev Container using the Docker image `oven/bun:alpine` on WSL, the glibc version (`@biome/cli-linux-x64`) is incorrectly selected instead of the required musl version (`@biome/cli-linux-x64-musl`). As a result, the extension fails to start. (Since `oven/bun:alpine` is based on Alpine Linux, it uses musl libc.)

```
[info]  🔒 Started listening for lockfile changes.
[info]  ⚙️ Started listening for extension settings changes.
[warning] 🔍 Could not determine the version of Biome binary at "/workspaces/biome-vscode-ismusl-issue/node_modules/@biomejs/cli-linux-x64/biome"
[error] Failed to start the session
```

Upon investigation, the cause appears to be an issue in the implementation of the `isMusl` function, which determines whether the musl version should be used. Specifically, the logic checks if the string "musl" is included in the output of `ldd --version`, but it assumes the command results will be written to **stdout**.

```ts
// https://github.com/biomejs/biome-vscode/blob/ce0cbfcf6c4e06de7299c6fe33294050cf300a0b/src/constants.ts#L39-L40

const output = spawnSync("ldd", ["--version"], { encoding: "utf8" });
return output.stdout.includes("musl");
```

In the glibc version of `ldd`, the results of `ldd --version` are written to **stdout** with an exit code of `0`. In contrast, the musl version of `ldd` writes the results to **stderr** and returns an exit code of `1`.

This issue seems to have been introduced in [biomejs/biome-vscode#503](https://github.com/biomejs/biome-vscode/pull/503).

---

This repository provides an environment to easily reproduce and understand this issue. It is configured to launch a Dev Container using the `oven/bun:alpine` Docker image. The `index.ts` file dumps platform information used by the `isMusl` function. Run `bun run index.ts`. The actual output is shown below. (Note that the `ldd` output appears in `stderr` rather than `stdout`.)

```json
{
  "platform": "linux",
  "isWSL": false,
  "ldd": {
    "signal": null,
    "status": 1,
    "output": [
      null,
      "",
      "musl libc (x86_64)\nVersion 1.2.5\nDynamic Program Loader\nUsage: /lib/ld-musl-x86_64.so.1 [options] [--] pathname\n"
    ],
    "pid": 7766,
    "stdout": "",
    "stderr": "musl libc (x86_64)\nVersion 1.2.5\nDynamic Program Loader\nUsage: /lib/ld-musl-x86_64.so.1 [options] [--] pathname\n"
  }
}
```

Environment:

- VS Code (1.109.3)
- Biome extension for VS Code (3.4.1)
- Biome (2.4.6)
