// Cria o app "Painel DMCN" em /Applications, para abrir o painel sem terminal. Uso: node app.mjs
// Rode de novo se mudar a pasta do projeto ou o Node de lugar.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const RAIZ = dirname(fileURLToPath(import.meta.url));
const APP = process.env.APP || "/Applications/Painel DMCN.app";
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORTA = 4545;
const node = ["/opt/homebrew/bin/node", "/usr/local/bin/node"].find(existsSync) || process.execPath;
const sh = t => `'${t.replace(/'/g, `'\\''`)}'`;
const as = t => `"${t.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;

// encerra só um painel.mjs que esteja na porta, nunca outro programa
const parar = `for p in $(lsof -ti tcp:${PORTA} -sTCP:LISTEN); do ps -p $p -o command= | grep -q painel.mjs && kill $p; done; true`;
const iniciar = [
  `export PATH=${sh(dirname(node))}:/usr/bin:/bin:/usr/sbin:/sbin`,
  `cd ${sh(RAIZ)} && mkdir -p instagram`,
  // o if mantém a saída do processo de fundo toda no log; senão o app fica preso esperando
  `if ! curl -s -m 2 -o /dev/null http://127.0.0.1:${PORTA}/; then SEM_ABRIR=1 nohup ${sh(node)} painel.mjs > instagram/painel.log 2>&1 < /dev/null & fi`,
].join("\n");
const esperar = `for i in $(seq 300); do curl -s -m 2 -o /dev/null http://127.0.0.1:${PORTA}/ && exit 0; sleep 0.2; done; tail -5 ${sh(join(RAIZ, "instagram/painel.log"))}; exit 1`;

// janela própria (modo de aplicativo do Chrome); sem Chrome, o navegador padrão
const janela = `if [ -d "/Applications/Google Chrome.app" ]; then open -na "Google Chrome" --args --app=http://127.0.0.1:${PORTA}; else open http://127.0.0.1:${PORTA}; fi`;

const script = `on abrir()
	try
		do shell script ${as(iniciar)}
		do shell script ${as(esperar)}
		do shell script ${as(janela)}
	on error motivo
		display alert "O painel não abriu" message motivo
	end try
end abrir

on run
	-- reinicia para enxergar posts novos
	do shell script ${as(parar)}
	abrir()
end run

on reopen
	abrir()
end reopen

on quit
	do shell script ${as(parar)}
	continue quit
end quit
`;

const temp = mkdtempSync(join(tmpdir(), "app-"));
writeFileSync(join(temp, "app.applescript"), script);
rmSync(APP, { recursive: true, force: true });
// -s: o app fica no Dock até ser encerrado (Cmd+Q)
execFileSync("osacompile", ["-s", "-o", APP, join(temp, "app.applescript")]);

// ícone a partir do logo do site
const conjunto = join(temp, "icone.iconset");
mkdirSync(conjunto);
const png = join(temp, "logo.png");
writeFileSync(join(temp, "logo.html"), `<body style="margin:0"><img src="${pathToFileURL(join(RAIZ, "img/logo.svg"))}" style="width:824px;height:824px;margin:100px;border-radius:185px;background:#0d0917">`);
await new Promise(pronto => {
  const chrome = spawn(CHROME, ["--headless=new", `--user-data-dir=${join(temp, "perfil")}`, "--window-size=1024,1024", "--default-background-color=00000000", `--screenshot=${png}`, pathToFileURL(join(temp, "logo.html")).href], { stdio: "ignore" });
  chrome.on("error", pronto).on("exit", pronto);
  // o Chrome nem sempre encerra sozinho depois da captura
  setTimeout(() => chrome.kill(), 15e3).unref();
});
if (existsSync(png) && readFileSync(png).length) {
  for (const t of [16, 32, 128, 256, 512]) for (const [escala, sufixo] of [[1, ""], [2, "@2x"]])
    execFileSync("sips", ["-z", `${t * escala}`, `${t * escala}`, png, "--out", join(conjunto, `icon_${t}x${t}${sufixo}.png`)], { stdio: "ignore" });
  execFileSync("iconutil", ["-c", "icns", conjunto, "-o", join(APP, "Contents/Resources/applet.icns")]);
  // o osacompile novo traz um Assets.car que tem prioridade sobre o ícone
  rmSync(join(APP, "Contents/Resources/Assets.car"), { force: true });
  try { execFileSync("plutil", ["-remove", "CFBundleIconName", join(APP, "Contents/Info.plist")], { stdio: "ignore" }); } catch {}
  execFileSync("codesign", ["--force", "--sign", "-", APP], { stdio: "ignore" });
} else console.warn("Sem o Google Chrome, o app ficou com o ícone padrão.");
try { rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
console.log(`App criado: ${APP}`);
