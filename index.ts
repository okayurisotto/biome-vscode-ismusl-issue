import { spawnSync } from "node:child_process";
import isWSL from "is-wsl";

const ldd = spawnSync("ldd", ["--version"], { encoding: "utf8" });

console.log(
  JSON.stringify(
    {
      platform: process.platform,
      isWSL,
      ldd,
    },
    undefined,
    2,
  ),
);
