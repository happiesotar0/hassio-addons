import { readAllowedHosts } from "./options.mjs";

process.env.ALLOWED_HOSTS = readAllowedHosts("/data/options.json", process.env.ALLOWED_HOSTS);

// 別プロセスにせず、上流の起動処理・停止シグナル・録画終了待ちをそのまま使う。
await import("/usr/local/lib/denpa-aio.ts");
