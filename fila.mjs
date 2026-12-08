// Fila e publicação no Instagram. Usado pelo painel.mjs e pelo agendador do macOS.
//   node fila.mjs            publica o que venceu (no máximo um por vez)
//   node fila.mjs agendar    liga o agendador (a cada 30 min); "desagendar" desliga
// Sem IG_TOKEN no .env, roda em modo de teste: não envia nada para o Instagram nem para o site.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { posts } from "./posts.mjs";

const RAIZ = dirname(fileURLToPath(import.meta.url));
const SITE = "https://damacenotech.com.br/";
const API = "https://graph.instagram.com/v27.0";
const CONTA = "dmcntech"; // trava: nunca publica em outra conta
const INTERVALO = 4 * 3600e3; // entre publicações automáticas, para atrasados não saírem em rajada
const caminho = (...p) => join(RAIZ, ...p);
const FILA = caminho("instagram", "fila.json");
const esperar = ms => new Promise(r => setTimeout(r, ms));

export const lerEnv = () => Object.fromEntries(
  (existsSync(caminho(".env")) ? readFileSync(caminho(".env"), "utf8") : "")
    .split("\n").map(l => l.match(/^\s*([A-Z_]+)\s*=\s*"?([^"\s]*)"?\s*$/)).filter(Boolean).map(m => [m[1], m[2]]));
export const modoTeste = () => !lerEnv().IG_TOKEN;

export const lerFila = () => existsSync(FILA) ? JSON.parse(readFileSync(FILA, "utf8")) : { posts: {} };
// relê antes de gravar, para o painel e o agendador não apagarem o trabalho um do outro
export function alterar(mudanca) {
  const fila = lerFila();
  mudanca(fila);
  mkdirSync(caminho("instagram"), { recursive: true });
  writeFileSync(`${FILA}.tmp`, JSON.stringify(fila, null, 2));
  renameSync(`${FILA}.tmp`, FILA);
  return fila;
}
export const imagens = slug => {
  const pasta = caminho("instagram", slug);
  return existsSync(pasta) ? readdirSync(pasta).filter(n => /^\d\d\.jpg$/.test(n)).sort() : [];
};
export const temStory = slug => existsSync(caminho("instagram", slug, "story.jpg"));
export const legendaDe = slug => {
  const salva = lerFila().posts[slug]?.legenda;
  const arquivo = caminho("instagram", slug, "legenda.txt");
  return salva ?? (existsSync(arquivo) ? readFileSync(arquivo, "utf8").trim() : "");
};
export const gerar = slug => execFileSync(process.execPath, [caminho("insta.mjs"), slug], { cwd: RAIZ, stdio: "pipe", timeout: 180e3 });

const git = (...args) => execFileSync("git", args, { cwd: RAIZ, encoding: "utf8", timeout: 300e3 }).trim();

// a Meta busca as imagens por endereço público: copia para ig/<slug>/ e publica no site
export async function subirImagens(slug) {
  const nomes = [...imagens(slug), ...(temStory(slug) ? ["story.jpg"] : [])];
  if (git("branch", "--show-current") !== "main") throw new Error("O repositório do site não está na branch main.");
  git("fetch", "-q", "origin", "main");
  const alheios = git("log", "--name-only", "--format=", "origin/main..HEAD").split("\n").filter(n => n && !n.startsWith("ig/"));
  if (alheios.length) throw new Error("Há mudanças no site com commit e sem publicar. Publique-as antes.");
  if (git("rev-list", "--count", "HEAD..origin/main") !== "0") throw new Error("O site no GitHub está à frente deste Mac. Rode git pull.");

  const pasta = `ig/${slug}`;
  rmSync(caminho(pasta), { recursive: true, force: true });
  mkdirSync(caminho(pasta), { recursive: true });
  for (const n of nomes) copyFileSync(caminho("instagram", slug, n), caminho(pasta, n));
  git("add", "-A", "--", pasta);
  if (git("status", "--porcelain", "--", pasta)) git("commit", "-q", "-m", `Imagens do Instagram: ${slug}`, "--", pasta);
  git("push", "-q", "origin", "main");

  // espera o GitHub Pages servir exatamente estes arquivos
  const urls = nomes.map(n => `${SITE}${pasta}/${n}`);
  for (let tentativa = 0; tentativa < 60; tentativa++) {
    const prontas = await Promise.all(nomes.map(async (n, i) => {
      const r = await fetch(`${urls[i]}?t=${Date.now()}`, { method: "HEAD", headers: { "accept-encoding": "identity" } }).catch(() => null);
      return r?.ok && +r.headers.get("content-length") === statSync(caminho(pasta, n)).size;
    }));
    if (prontas.every(Boolean)) return urls;
    await esperar(10e3);
  }
  throw new Error("As imagens não apareceram no site em 10 minutos.");
}

async function api(rota, { corpo, token = lerEnv().IG_TOKEN } = {}) {
  const r = await fetch(`${API}${rota}`, {
    method: corpo ? "POST" : "GET",
    headers: { authorization: `Bearer ${token}`, ...(corpo && { "content-type": "application/json" }) },
    body: corpo && JSON.stringify(corpo),
    signal: AbortSignal.timeout(60e3),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(`Instagram: ${j.error?.error_user_msg || j.error?.message || `resposta ${r.status}`}`);
  return j;
}

export async function conta() {
  const j = await api("/me?fields=user_id,username");
  const eu = j.data?.[0] ?? j;
  if (eu.username !== CONTA) throw new Error(`O token é da conta @${eu.username}, não de @${CONTA}.`);
  return eu;
}

async function pronto(id) {
  for (let i = 0; i < 30; i++) {
    const { status_code } = await api(`/${id}?fields=status_code`);
    if (status_code === "FINISHED") return;
    if (status_code === "ERROR" || status_code === "EXPIRED") throw new Error(`Instagram recusou a imagem (${status_code}).`);
    await esperar(10e3);
  }
  throw new Error("O Instagram não terminou de processar em 5 minutos.");
}

export function notificar(texto) {
  try {
    execFileSync("osascript", ["-e", "on run argv", "-e", 'display notification (item 1 of argv) with title "Instagram DMCN"', "-e", "end run", texto], { stdio: "ignore", timeout: 10e3 });
  } catch {}
}

const marca = token => createHash("sha256").update(token).digest("hex").slice(0, 12);
export const diasDoToken = () => {
  const { tokenExpira } = lerFila();
  return !modoTeste() && tokenExpira ? Math.floor((tokenExpira - Date.now()) / 864e5) : null;
};

// o token vale 60 dias; renova a cada semana e regrava o .env
async function renovarToken() {
  const token = lerEnv().IG_TOKEN;
  const { tokenEm, tokenId, tokenExpira } = lerFila();
  // token novo no .env: a validade é estimada até a primeira renovação (que exige mais de 24 h)
  if (!tokenEm || !tokenExpira || tokenId !== marca(token)) return alterar(f => Object.assign(f, { tokenEm: Date.now(), tokenId: marca(token), tokenExpira: Date.now() + 60 * 864e5 }));
  if (Date.now() - tokenEm < 7 * 864e5) return;
  const r = await fetch(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(token)}`).catch(() => null);
  const { access_token, expires_in } = await r?.json().catch(() => ({})) ?? {};
  if (!access_token) return console.warn("Não consegui renovar o token do Instagram.");
  const env = readFileSync(caminho(".env"), "utf8").replace(/^\s*IG_TOKEN\s*=.*$/m, () => `IG_TOKEN=${access_token}`);
  writeFileSync(caminho(".env"), env, { mode: 0o600 });
  alterar(f => Object.assign(f, { tokenEm: Date.now(), tokenId: marca(access_token), tokenExpira: Date.now() + (expires_in || 60 * 86400) * 1000 }));
}

// no máximo um aviso por dia
function avisarToken() {
  const dias = diasDoToken(), hoje = new Date().toDateString();
  if (dias === null || dias >= 10 || lerFila().avisoToken === hoje) return;
  notificar(dias < 0 ? "O token venceu. Gere outro e troque no .env." : `O token vence em ${dias} dia(s) e não está renovando.`);
  alterar(f => f.avisoToken = hoje);
}

// impede o painel e o agendador de publicarem ao mesmo tempo
async function comTrava(fazer) {
  const trava = caminho("instagram", ".publicando");
  mkdirSync(caminho("instagram"), { recursive: true });
  if (existsSync(trava) && Date.now() - statSync(trava).mtimeMs > 30 * 60e3) rmSync(trava, { recursive: true });
  try { mkdirSync(trava); } catch { throw new Error("Já há uma publicação em andamento."); }
  try { return await fazer(); } finally { rmSync(trava, { recursive: true, force: true }); }
}

export const publicar = slug => comTrava(async () => {
  if (!imagens(slug).length) gerar(slug); // o calendário põe na fila sem gerar
  const nomes = imagens(slug), legenda = legendaDe(slug);
  if (nomes.length < 2 || nomes.length > 10) throw new Error("O carrossel precisa de 2 a 10 imagens. Gere as imagens.");
  if (legenda.length > 2200) throw new Error("A legenda passa de 2.200 caracteres.");
  if (modoTeste()) return `Teste: ${nomes.length} imagens e legenda prontas. Nada foi enviado.`;
  const anterior = lerFila().posts[slug]?.status;
  if (anterior === "publicado") throw new Error("Este post já foi publicado.");
  if (anterior === "conferir") throw new Error("Confira no Instagram se este post saiu antes de tentar de novo.");

  const marcar = dados => alterar(f => f.posts[slug] = { ...f.posts[slug], ...dados });
  let enviou = false;
  try {
    const { user_id } = await conta();
    const urls = await subirImagens(slug);
    const filhos = [];
    for (const image_url of urls) filhos.push((await api(`/${user_id}/media`, { corpo: { image_url, is_carousel_item: true } })).id);
    const { id } = await api(`/${user_id}/media`, { corpo: { media_type: "CAROUSEL", children: filhos.join(","), caption: legenda } });
    await pronto(id);
    // daqui em diante, uma falha pode ter publicado: não repetir sozinho
    marcar({ status: "conferir", erro: "" });
    enviou = true;
    const midia = await api(`/${user_id}/media_publish`, { corpo: { creation_id: id } });
    const { permalink = "" } = await api(`/${midia.id}?fields=permalink`).catch(() => ({}));
    marcar({ status: "publicado", publicadoEm: Date.now(), link: permalink, erro: "" });
    return "Publicado no Instagram.";
  } catch (e) {
    marcar({ status: enviou ? "conferir" : "erro", erro: e.message });
    throw e;
  }
});

export const publicarStory = slug => comTrava(async () => {
  if (!temStory(slug)) gerar(slug);
  if (modoTeste()) return "Teste: story pronto. Nada foi enviado.";
  const { user_id } = await conta();
  const urls = await subirImagens(slug);
  const { id } = await api(`/${user_id}/media`, { corpo: { media_type: "STORIES", image_url: urls.find(u => u.endsWith("/story.jpg")) } });
  await pronto(id);
  await api(`/${user_id}/media_publish`, { corpo: { creation_id: id } });
  return "Story publicado.";
});

// últimos posts da conta, inclusive os publicados por fora do painel
async function midias() {
  const { user_id } = await conta();
  return (await api(`/${user_id}/media?fields=id,caption,permalink,timestamp,like_count,comments_count&limit=30`)).data ?? [];
}
const postDe = m => {
  const fila = lerFila().posts;
  return posts.find(p => (fila[p.slug]?.link && fila[p.slug].link === m.permalink) || m.caption?.split("\n")[0].trim() === p.titulo);
};
const resumo = m => {
  const p = postDe(m);
  return { titulo: p?.titulo || m.caption?.split("\n")[0] || "(sem legenda)", projeto: p?.projeto || "", link: m.permalink, data: m.timestamp };
};

export async function metricas() {
  return Promise.all((await midias()).map(async m => {
    const base = { ...resumo(m), likes: m.like_count, comments: m.comments_count };
    try {
      const { data } = await api(`/${m.id}/insights?metric=reach,saved,shares`);
      for (const x of data) base[x.name] = x.values?.[0]?.value ?? x.total_value?.value;
    } catch (e) { base.erro = e.message; }
    return base;
  }));
}

export async function comentarios() {
  const com = (await midias()).filter(m => m.comments_count);
  return Promise.all(com.map(async m => ({
    ...resumo(m),
    comentarios: (await api(`/${m.id}/comments?fields=id,text,username,timestamp,replies{text,username,timestamp}`)).data ?? [],
  })));
}

export async function responderComentario(id, message) {
  if (modoTeste()) throw new Error("Sem token, não dá para responder.");
  await conta();
  await api(`/${id}/replies`, { corpo: { message } });
  return "Resposta publicada.";
}

export async function publicarVencido() {
  if (modoTeste()) return "Modo de teste: sem token, nada é publicado.";
  await renovarToken();
  avisarToken();
  const itens = Object.entries(lerFila().posts);
  const ultima = Math.max(0, ...itens.map(([, p]) => p.publicadoEm || 0));
  if (Date.now() - ultima < INTERVALO) return "Publicou há pouco; aguardando.";
  const vencido = itens.filter(([slug, p]) => p.status === "fila" && new Date(p.quando) <= new Date() && posts.some(x => x.slug === slug))
    .sort((a, b) => a[1].quando.localeCompare(b[1].quando))[0];
  if (!vencido) return "Nada vencido.";
  try {
    return `${vencido[0]}: ${await publicar(vencido[0])}`;
  } catch (e) {
    notificar(`Falhou ao publicar ${vencido[0]}: ${e.message}`);
    throw e;
  }
}

const nome = "br.com.dmcntech.instagram";
const LOG = caminho("instagram", "agendador.log");

export function situacaoAgendador() {
  let ligado = true;
  try { execFileSync("launchctl", ["print", `gui/${process.getuid()}/${nome}`], { stdio: "ignore" }); } catch { ligado = false; }
  const log = existsSync(LOG) ? readFileSync(LOG, "utf8").trim().split("\n").slice(-15) : [];
  return { ligado, log, ultima: existsSync(LOG) ? statSync(LOG).mtimeMs : 0 };
}

export function agendador(ligar) {
  const plist = join(homedir(), "Library", "LaunchAgents", `${nome}.plist`);
  const dominio = `gui/${process.getuid()}`;
  try { execFileSync("launchctl", ["bootout", `${dominio}/${nome}`], { stdio: "ignore" }); } catch {}
  if (!ligar) { rmSync(plist, { force: true }); return "Agendador desligado."; }
  const xml = t => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const log = xml(LOG);
  mkdirSync(dirname(plist), { recursive: true });
  mkdirSync(caminho("instagram"), { recursive: true });
  writeFileSync(plist, `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>${nome}</string>
  <key>ProgramArguments</key><array><string>${xml(process.execPath)}</string><string>${xml(caminho("fila.mjs"))}</string></array>
  <key>WorkingDirectory</key><string>${xml(RAIZ)}</string>
  <key>StartInterval</key><integer>1800</integer>
  <key>RunAtLoad</key><true/>
  <key>StandardOutPath</key><string>${log}</string>
  <key>StandardErrorPath</key><string>${log}</string>
</dict></plist>
`);
  execFileSync("launchctl", ["bootstrap", dominio, plist]);
  return "Agendador ligado: confere a fila a cada 30 minutos.";
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const comando = process.argv[2];
  try {
    console.log(new Date().toLocaleString("pt-BR"), comando === "agendar" ? agendador(true) : comando === "desagendar" ? agendador(false) : await publicarVencido());
  } catch (e) {
    console.error(new Date().toLocaleString("pt-BR"), e.message);
    process.exitCode = 1;
  }
}
