import { readFileSync } from "node:fs";

// Home Assistant の allowed_hosts は追加分。従来の Nabu Casa の許可は残す。
export function readAllowedHosts(optionsPath, existingHosts = "") {
  let options = {};
  try {
    options = JSON.parse(readFileSync(optionsPath, "utf8"));
  } catch (error) {
    // 構成項目のない旧版からの更新と、Home Assistant 外での起動に対応する。
    if (error.code !== "ENOENT") throw error;
  }

  if (!options || typeof options !== "object" || Array.isArray(options)) {
    throw new Error("Home Assistant options must be a JSON object");
  }
  const additional = options.allowed_hosts === undefined ? [] : options.allowed_hosts;
  if (!Array.isArray(additional)) {
    throw new Error("allowed_hosts must be a list of hostnames");
  }

  const hosts = existingHosts.split(",").map((host) => host.trim().toLowerCase()).filter(Boolean);
  for (const value of additional) {
    if (typeof value !== "string") {
      throw new Error("Each allowed_hosts entry must be a hostname");
    }
    const host = value.trim().toLowerCase();
    const domain = host.startsWith(".") ? host.slice(1) : host;
    if (
      domain.length > 253 ||
      !domain.split(".").every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))
    ) {
      throw new Error("allowed_hosts entries must be hostnames without a scheme, port, path, or wildcard");
    }
    hosts.push(host);
  }
  return [...new Set(hosts)].join(",");
}
