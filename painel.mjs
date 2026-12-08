// Painel local do Instagram. Uso: node painel.mjs  (abre no navegador; só este Mac acessa)
import { execFile } from "node:child_process";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { posts } from "./posts.mjs";
import { projetos } from "./projetos.mjs";
import { alterar, gerar, imagens, legendaDe, lerFila, modoTeste, publicar, subirImagens } from "./fila.mjs";

const RAIZ = dirname(fileURLToPath(import.meta.url));
const PORTA = +process.env.PORTA || 4545;
const ENDERECO = `127.0.0.1:${PORTA}`;

const lista = () => {
  const fila = lerFila().posts;
  return posts.map(p => ({
    slug: p.slug, titulo: p.titulo, projeto: projetos.find(x => x.slug === p.projeto).nome,
    imagens: imagens(p.slug), legenda: legendaDe(p.slug),
    status: fila[p.slug]?.status || "", quando: fila[p.slug]?.quando || "", link: fila[p.slug]?.link || "", erro: fila[p.slug]?.erro || "",
  }));
};

const dataValida = t => /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(t) && !isNaN(new Date(t));
const local = d => new Date(d - d.getTimezoneOffset() * 60e3).toISOString().slice(0, 16);

// segunda, quarta e sexta, alternando os projetos na ordem de projetos.mjs (negócios primeiro)
function calendario(inicio, hora) {
  const fila = lerFila().posts;
  // de cada projeto: a apresentação primeiro, o técnico por último
  const peso = p => p.slug === p.projeto ? 0 : p.slug.endsWith("-tecnico") ? 2 : 1;
  const livres = projetos.map(pr => posts.filter(p => p.projeto === pr.slug && !fila[p.slug]?.status).reverse().sort((a, b) => peso(a) - peso(b)));
  const ordem = [];
  while (livres.some(l => l.length)) for (const l of livres) if (l.length) ordem.push(l.shift().slug);
  const dia = new Date(`${inicio}T${hora}`);
  const ocupados = new Set(Object.values(fila).filter(p => p.status === "fila").map(p => p.quando.slice(0, 10)));
  alterar(f => {
    for (const slug of ordem) {
      while (![1, 3, 5].includes(dia.getDay()) || ocupados.has(local(dia).slice(0, 10)) || dia < new Date()) dia.setDate(dia.getDate() + 1);
      f.posts[slug] = { ...f.posts[slug], status: "fila", quando: local(dia) };
      dia.setDate(dia.getDate() + 1);
    }
  });
  return `${ordem.length} posts colocados na fila.`;
}

const acoes = {
  gerar: ({ slug }) => { gerar(slug); return "Imagens geradas."; },
  async agendar({ slug, quando, legenda }) {
    if (!dataValida(quando)) throw new Error("Escolha o dia e a hora.");
    if (!imagens(slug).length) gerar(slug);
    if (!modoTeste()) await subirImagens(slug);
    alterar(f => f.posts[slug] = { ...f.posts[slug], status: "fila", quando, legenda, erro: "" });
    return "Na fila.";
  },
  salvar: ({ slug, legenda }) => { alterar(f => f.posts[slug] = { ...f.posts[slug], legenda }); return "Legenda salva."; },
  tirar: ({ slug }) => { alterar(f => f.posts[slug] = { legenda: f.posts[slug]?.legenda }); return "Fora da fila."; },
  jaPublicado: ({ slug }) => { alterar(f => f.posts[slug] = { ...f.posts[slug], status: "publicado", publicadoEm: Date.now(), erro: "" }); return "Marcado como publicado."; },
  async publicar({ slug, legenda }) {
    alterar(f => f.posts[slug] = { ...f.posts[slug], legenda });
    return publicar(slug);
  },
  calendario({ inicio, hora }) {
    if (!dataValida(`${inicio}T${hora}`)) throw new Error("Escolha o dia de início e a hora.");
    return calendario(inicio, hora);
  },
};

const responder = (res, status, corpo, tipo = "application/json") => {
  res.writeHead(status, { "content-type": `${tipo}; charset=utf-8`, "cache-control": "no-store" });
  res.end(tipo === "application/json" ? JSON.stringify(corpo) : corpo);
};

createServer(async (req, res) => {
  // só aceita o próprio endereço local; o cabeçalho x-painel impede que outro site dispare ações
  if (req.headers.host !== ENDERECO) return responder(res, 403, { erro: "Endereço não permitido." });
  const url = new URL(req.url, `http://${ENDERECO}`);
  try {
    if (req.method === "GET" && url.pathname === "/") return responder(res, 200, readFileSync(join(RAIZ, "painel.tmpl")), "text/html");
    if (req.method === "GET" && url.pathname === "/api/posts") return responder(res, 200, { teste: modoTeste(), posts: lista() });
    const img = url.pathname.match(/^\/img\/([a-z0-9-]+)\/(\d\d\.jpg)$/);
    if (req.method === "GET" && img) {
      res.writeHead(200, { "content-type": "image/jpeg", "cache-control": "no-store" });
      return res.end(readFileSync(join(RAIZ, "instagram", img[1], img[2])));
    }
    const acao = url.pathname.match(/^\/api\/(\w+)$/)?.[1];
    if (req.method !== "POST" || req.headers["x-painel"] !== "1" || !Object.hasOwn(acoes, acao)) return responder(res, 404, { erro: "Não encontrado." });
    let texto = "";
    for await (const parte of req) if ((texto += parte).length > 20_000) throw new Error("Pedido grande demais.");
    const dados = JSON.parse(texto || "{}");
    if (acao !== "calendario" && !posts.some(p => p.slug === dados.slug)) throw new Error("Post desconhecido.");
    responder(res, 200, { ok: await acoes[acao](dados) });
  } catch (e) {
    responder(res, 400, { erro: e.message });
  }
}).listen(PORTA, "127.0.0.1", () => {
  console.log(`Painel em http://${ENDERECO}  (Ctrl+C encerra)${modoTeste() ? "\nModo de teste: sem token, nada é publicado." : ""}`);
  if (!process.env.SEM_ABRIR) execFile("open", [`http://${ENDERECO}`]);
});
