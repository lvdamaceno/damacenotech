// Transforma um post do blog em carrossel do Instagram (1080x1350) e legenda, em instagram/<slug>/
// Uso: node insta.mjs <slug>   ou   node insta.mjs todos
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { projetos } from "./projetos.mjs";
import { posts } from "./posts.mjs";
import { contaDe, pastaDe } from "./contas.mjs";

const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const SITE = "damacenotech.com.br";
const MAX = 10; // limite de imagens por carrossel na API do Instagram
const TAGS = {
  "nostos": "#vendas #pequenasempresas #crm",
  "senzu-nutri": "#nutricao #nutricionista #consultorio",
  "bardoria": "#musica #letrasdemusica #leitura",
  "junto": "#financasdacasa #organizacaofinanceira #casal",
  "dado-da-fome": "#oquecomer #delivery #fome",
  "biblioteca": "#livros #leitura #habitodeleitura",
};

const alvo = process.argv[2];
const escolhidos = alvo === "todos" ? posts : posts.filter(p => p.slug === alvo);
if (!escolhidos.length) {
  console.log(`Uso: node insta.mjs <slug> | todos\n\n${posts.map(p => `  ${p.slug}`).join("\n")}`);
  process.exit(alvo ? 1 : 0);
}

const esc = t => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
// fica em HTML (entidades preservadas), só sem as marcações
const limpar = h => h.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
// frases inteiras até o limite; descarta a que só anuncia o que vem depois (termina em ":")
const resumir = (texto, limite = 230) => {
  let saida = "";
  for (const frase of texto.split(/(?<=[.!?…]["”]?)\s+/)) {
    if (/:$/.test(frase) || (saida && saida.length + frase.length > limite)) break;
    saida += (saida ? " " : "") + frase;
  }
  return saida;
};

function secoes(html) {
  return html.replace(/:\s*<a [^>]*>[^<]*<\/a>\.?/g, ".").split(/<h2[^>]*>/).slice(1).map(pedaco => {
    const [titulo, resto = ""] = pedaco.split("</h2>");
    const interativo = /class="brinquedo[ "]/.test(resto);
    const fichas = [...resto.matchAll(/<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)]
      .map(m => ({ nome: limpar(m[1]), texto: resumir(limpar(m[2]), 170) }));
    const miolo = resto.replace(/<(form|figure|pre|dl|details)\b[\s\S]*?<\/\1>/g, "").replace(/<p class="balao[\s\S]*?<\/p>/g, "");
    const paragrafos = [...miolo.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map(m => resumir(limpar(m[1]))).filter(Boolean);
    const itens = [...miolo.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map(m => limpar(m[1])).slice(0, 4);
    const lista = !paragrafos.length || (paragrafos[0].length < 60 && itens.length);
    return { titulo: limpar(titulo), texto: paragrafos[0] || "", itens: lista ? itens : [], interativo, fichas };
  }).filter(s => s.texto || s.itens.length || s.interativo || s.fichas.length);
}

function slides(post, projeto, rodape) {
  const corpo = readFileSync(`blog/${post.slug}/corpo.html`, "utf8");
  const arquivo = c => pathToFileURL(join(process.cwd(), c)).href;
  const figura = [...corpo.matchAll(/<img src="\.\.\/\.\.\/([^"]+)"[^>]*?width="(\d+)" height="(\d+)"[^>]*>(?:\s*<figcaption>([\s\S]*?)<\/figcaption>)?/g)]
    .find(m => m[2] / m[3] < 2.5);

  const grupos = secoes(corpo).map(s => s.fichas.length
    // duas fichas por imagem
    ? Array.from({ length: Math.ceil(s.fichas.length / 2) }, (_, i) =>
      `<h6>${s.titulo}</h6>${s.fichas.slice(i * 2, i * 2 + 2).map(f => `<section><h3>${f.nome}</h3><p>${f.texto}</p></section>`).join("")}`)
    : [`<h2>${s.titulo}</h2>${s.texto ? `<p>${s.texto}</p>` : ""}${
    s.itens.length ? `<ul>${s.itens.map(i => `<li>${i}</li>`).join("")}</ul>` : ""}${
    s.interativo ? `<em>Teste você mesmo no blog.</em>` : ""}`]);
  const meio = grupos.flat();
  if (figura) meio.splice(Math.max(0, Math.min(meio.length - (grupos.at(-1)?.length || 0), MAX - 3)), 0,
    `<img class="tela ${+figura[2] > +figura[3] ? "larga" : "alta"}" src="${arquivo(figura[1])}">${figura[4] ? `<small>${limpar(figura[4]).replace(/ ?Toque para ampliar\.?/, "")}</small>` : ""}`);

  if (meio.length > MAX - 2) console.warn(`${post.slug}: ${meio.length - (MAX - 2)} slide(s) ficaram de fora`);
  const todos = [
    `<img class="logo" src="${arquivo(projeto.logo)}" style="background:${projeto.cor}"><h6>${esc(projeto.nome)}</h6><h1>${esc(post.titulo)}</h1><p>${esc(post.frase)}</p><em>Arraste para o lado →</em>`,
    ...meio.slice(0, MAX - 2),
    `<img class="logo" src="${arquivo("img/logo.svg")}"><h1>Leia a história completa</h1><p>${SITE}/blog</p><em>Link na bio</em>`,
  ];

  return todos.map((miolo, i) => `<!doctype html><meta charset="utf-8"><style>
*{margin:0;padding:0;box-sizing:border-box}
body{width:1080px;height:1350px;overflow:hidden;background:radial-gradient(900px 700px at 50% 0,#33205e,#0d0917 75%);color:#f2effa;font-family:system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;padding:80px 90px}
main{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;gap:44px}
h1{font-size:84px;line-height:1.1;letter-spacing:-.03em;text-wrap:balance}
h2{font-size:68px;line-height:1.14;letter-spacing:-.03em;text-wrap:balance;color:#a78bfa}
h3{font-size:50px;line-height:1.2;color:#a78bfa;margin-bottom:18px;text-wrap:balance}
section p{font-size:38px}
h6{font-size:30px;letter-spacing:.16em;text-transform:uppercase;color:#fbbc05;margin-bottom:-20px}
p,li{font-size:44px;line-height:1.45;color:#d9d3ea;text-wrap:pretty}
ul{list-style:none;display:grid;gap:26px}
em{font-style:normal;font-size:34px;font-weight:600;color:#fbbc05}
small{font-size:34px;line-height:1.4;color:#b7afcc}
.logo{width:150px;height:150px;border-radius:34px}
.larga{width:100%}.alta{height:900px}
.tela{max-width:100%;min-height:0;border-radius:28px;box-shadow:0 40px 90px -30px #000}
footer{display:flex;justify-content:space-between;font-size:28px;color:#8f86a8;font-weight:600}
</style><main>${miolo}</main><footer><span>${rodape}</span><span>${i + 1}/${todos.length}</span></footer>`);
}

// versão 9:16 que chama para o post do feed; margens livres para o que o Instagram desenha por cima
function story(post, projeto, rodape) {
  const arquivo = c => pathToFileURL(join(process.cwd(), c)).href;
  return `<!doctype html><meta charset="utf-8"><style>
*{margin:0;padding:0;box-sizing:border-box}
body{width:1080px;height:1920px;overflow:hidden;background:radial-gradient(1100px 900px at 50% 20%,#33205e,#0d0917 75%);color:#f2effa;font-family:system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;padding:250px 90px}
main{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;gap:56px}
h1{font-size:96px;line-height:1.1;letter-spacing:-.03em;text-wrap:balance}
h6{font-size:34px;letter-spacing:.16em;text-transform:uppercase;color:#fbbc05;margin-bottom:-24px}
p{font-size:48px;line-height:1.45;color:#d9d3ea;text-wrap:pretty}
em{font-style:normal;font-size:40px;font-weight:600;color:#fbbc05}
img{width:200px;height:200px;border-radius:46px}
footer{text-align:center;font-size:32px;color:#8f86a8;font-weight:600}
</style><main><img src="${arquivo(projeto.logo)}" style="background:${projeto.cor}"><h6>${esc(projeto.nome)}</h6><h1>${esc(post.titulo)}</h1><p>${esc(post.frase)}</p><em>Post novo no perfil</em></main><footer>${rodape}</footer>`;
}

const legenda = (post, projeto, marca) => `${post.titulo}

${post.frase}

📖 Texto completo no blog: link na bio.

#dmcntech ${marca ? "#tecnologia " : ""}${TAGS[projeto.slug] || ""}`.trim() + "\n";

// Chrome sem janela, controlado pelo protocolo de depuração
const perfil = mkdtempSync(join(tmpdir(), "insta-"));
const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${perfil}`, "--no-first-run", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
const esperar = ms => new Promise(r => setTimeout(r, ms));
try {
  const aviso = join(perfil, "DevToolsActivePort");
  for (let i = 0; !existsSync(aviso) || !readFileSync(aviso, "utf8").includes("\n"); i++) {
    if (i > 300) throw new Error("o Chrome não abriu");
    await esperar(100);
  }
  const porta = readFileSync(aviso, "utf8").split("\n")[0];
  const aba = (await (await fetch(`http://127.0.0.1:${porta}/json`)).json()).find(t => t.type === "page");
  const ws = new WebSocket(aba.webSocketDebuggerUrl);
  await new Promise((ok, erro) => { ws.onopen = ok; ws.onerror = erro; });
  let id = 0;
  const pendentes = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); pendentes.get(m.id)?.(m.result); };
  const cdp = (method, params = {}) => new Promise(r => { pendentes.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });

  const rascunho = join(perfil, "slide.html");
  for (const post of escolhidos) {
    const projeto = projetos.find(p => p.slug === post.projeto);
    rmSync(`instagram/${post.slug}`, { recursive: true, force: true });
    // a versão da DMCN e a da conta do sistema, que só mudam no rodapé e na legenda
    for (const c of [contaDe("dmcntech"), contaDe(projeto.slug)].filter(Boolean)) {
      const pasta = `instagram/${pastaDe(c, post.slug)}`;
      const rodape = esc(c.usuario ? `${c.nome} · @${c.usuario}` : c.nome);
      mkdirSync(pasta, { recursive: true });
      const paginas = slides(post, projeto, rodape);
      const telas = [...paginas.map((html, i) => [`${String(i + 1).padStart(2, "0")}.jpg`, html, 1350]), ["story.jpg", story(post, projeto, rodape), 1920]];
      for (const [nome, html, height] of telas) {
        await cdp("Emulation.setDeviceMetricsOverride", { width: 1080, height, deviceScaleFactor: 1, mobile: false });
        writeFileSync(rascunho, html);
        await cdp("Page.navigate", { url: pathToFileURL(rascunho).href });
        // espera carregar e encolhe o conteúdo se não couber
        for (let t = 0; t < 100; t++) {
          await esperar(100);
          const r = await cdp("Runtime.evaluate", { returnByValue: true, expression: `document.readyState === "complete" && !!document.querySelector("footer")` });
          if (r?.result?.value) break;
        }
        await cdp("Runtime.evaluate", { expression: `(() => { const m = document.querySelector("main"); for (let z = 1; z > .6 && m.scrollHeight > m.clientHeight; z -= .05) m.style.zoom = z; })()` });
        await esperar(150);
        const { data } = await cdp("Page.captureScreenshot", { format: "jpeg", quality: 92 });
        writeFileSync(`${pasta}/${nome}`, Buffer.from(data, "base64"));
      }
      writeFileSync(`${pasta}/legenda.txt`, legenda(post, projeto, c.id === "dmcntech"));
      console.log(`${pasta}: ${paginas.length} imagens, story e legenda`);
    }
  }
  ws.close();
} finally {
  const fim = new Promise(r => chrome.once("exit", r));
  chrome.kill();
  await fim;
  // o Chrome ainda pode estar gravando; a sobra fica na pasta temporária do sistema
  try { rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
}
