// Cria o app "Painel DMCN" em /Applications, para abrir o painel sem terminal. Uso: node app.mjs
// Precisa das Command Line Tools (swiftc). Rode de novo se mudar a pasta do projeto ou o Node de lugar.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = dirname(fileURLToPath(import.meta.url));
const APP = process.env.APP || "/Applications/Painel DMCN.app";
const node = ["/opt/homebrew/bin/node", "/usr/local/bin/node"].find(existsSync) || process.execPath;
const xml = t => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");

const temp = mkdtempSync(join(tmpdir(), "app-"));
const binario = join(temp, "PainelDMCN");
execFileSync("swiftc", ["-O", "-swift-version", "5", "-o", binario, join(RAIZ, "app.swift")], { stdio: "inherit" });

// ícone a partir do logo do site
const png = join(temp, "logo.png"), conjunto = join(temp, "icone.iconset");
execFileSync(binario, ["--icone", join(RAIZ, "img/logo.svg"), png]);
mkdirSync(conjunto);
for (const t of [16, 32, 128, 256, 512]) for (const [escala, sufixo] of [[1, ""], [2, "@2x"]])
  execFileSync("sips", ["-z", `${t * escala}`, `${t * escala}`, png, "--out", join(conjunto, `icon_${t}x${t}${sufixo}.png`)], { stdio: "ignore" });

rmSync(APP, { recursive: true, force: true });
mkdirSync(join(APP, "Contents/MacOS"), { recursive: true });
mkdirSync(join(APP, "Contents/Resources"));
execFileSync("cp", [binario, join(APP, "Contents/MacOS/PainelDMCN")]);
execFileSync("iconutil", ["-c", "icns", conjunto, "-o", join(APP, "Contents/Resources/icone.icns")]);
writeFileSync(join(APP, "Contents/Info.plist"), `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>Painel DMCN</string>
  <key>CFBundleIdentifier</key><string>br.com.dmcntech.painel</string>
  <key>CFBundleExecutable</key><string>PainelDMCN</string>
  <key>CFBundleIconFile</key><string>icone</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>NSAppTransportSecurity</key><dict><key>NSAllowsLocalNetworking</key><true/></dict>
  <key>NSDesktopFolderUsageDescription</key><string>O painel lê os posts na pasta do projeto.</string>
  <key>DMCNRaiz</key><string>${xml(RAIZ)}</string>
  <key>DMCNNode</key><string>${xml(node)}</string>
</dict></plist>
`);
execFileSync("codesign", ["--force", "--sign", "-", APP], { stdio: "ignore" });
rmSync(temp, { recursive: true, force: true });
console.log(`App criado: ${APP}`);
