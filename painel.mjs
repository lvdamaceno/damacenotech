// Painel local do Instagram. Uso: node painel.mjs  (abre no navegador; só este Mac acessa)
import { execFile, execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { posts } from "./posts.mjs";
import { chave, contaDe, contas, pastaDe, postsDa } from "./contas.mjs";
import { projetos } from "./projetos.mjs";
import { agendador, alterar, comentarios, diasDoToken, gerar, imagens, legendaDe, lerEnv, lerFila, metricas, modoTeste, publicar, publicarStory, responderComentario, situacaoAgendador, subirImagens, temStory } from "./fila.mjs";

const RAIZ = dirname(fileURLToPath(import.meta.url));
const PORTA = +process.env.PORTA || 4545;
const ENDERECO = `127.0.0.1:${PORTA}`;

const BLOCOS = [
  { nome: "Link na bio", texto: "📖 Texto completo no blog: link na bio." },
  { nome: "Chamada para contato", texto: "Quer algo assim no seu negócio? Chame a gente no direct." },
  { nome: "Pergunta", texto: "E você, como resolve isso hoje? Conta nos comentários." },
  { nome: "Hashtags", texto: "#dmcntech #tecnologia" },
];

const lista = () => {
  const fila = lerFila().posts;
  // do mais antigo para o mais novo (posts.mjs vai do mais novo para o mais antigo)
  return contas.flatMap(c => postsDa(c).reverse().sort((a, b) => a.data.localeCompare(b.data)).map(p => {
    const item = fila[chave(c, p.slug)] ?? {};
    return {
      conta: c.id, data: p.data, pasta: pastaDe(c, p.slug),
      slug: p.slug, titulo: p.titulo, projeto: projetos.find(x => x.slug === p.projeto).nome,
      imagens: imagens(c, p.slug), story: temStory(c, p.slug), legenda: legendaDe(c, p.slug), publicadoEm: item.publicadoEm || 0,
      status: item.status || "", quando: item.quando || "", link: item.link || "", erro: item.erro || "",
    };
  }));
};

const dataValida = t => /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(t) && !isNaN(new Date(t));
const local = d => new Date(d - d.getTimezoneOffset() * 60e3).toISOString().slice(0, 16);

// segunda, quarta e sexta, alternando os projetos na ordem de projetos.mjs (negócios primeiro)
function calendario(c, inicio, hora) {
  const fila = lerFila().posts;
  // de cada projeto: a apresentação primeiro, o técnico por último
  const peso = p => p.slug === p.projeto ? 0 : p.slug.endsWith("-tecnico") ? 2 : 1;
  const livres = projetos.map(pr => postsDa(c).filter(p => p.projeto === pr.slug && [undefined, "", "erro"].includes(fila[chave(c, p.slug)]?.status)).reverse().sort((a, b) => peso(a) - peso(b)));
  const ordem = [];
  while (livres.some(l => l.length)) for (const l of livres) if (l.length) ordem.push(l.shift().slug);
  const dia = new Date(`${inicio}T${hora}`);
  const ocupados = new Set(postsDa(c).map(p => fila[chave(c, p.slug)]).filter(p => p?.status === "fila").map(p => p.quando.slice(0, 10)));
  alterar(f => {
    for (const slug of ordem) {
      while (![1, 3, 5].includes(dia.getDay()) || ocupados.has(local(dia).slice(0, 10)) || dia < new Date()) dia.setDate(dia.getDate() + 1);
      f.posts[chave(c, slug)] = { ...f.posts[chave(c, slug)], status: "fila", quando: local(dia), erro: "" };
      dia.setDate(dia.getDate() + 1);
    }
  });
  return `${ordem.length} posts colocados na fila.`;
}

// ações que não pertencem a um post
const GERAIS = ["calendario", "agendador", "blocos", "responder"];
const mudar = (c, slug, dados) => alterar(f => f.posts[chave(c, slug)] = { ...f.posts[chave(c, slug)], ...dados });

const acoes = {
  agendador: ({ ligar }) => agendador(!!ligar),
  blocos({ blocos }) {
    if (!Array.isArray(blocos) || blocos.some(b => !b?.nome || !b?.texto)) throw new Error("Todo bloco precisa de nome e texto.");
    alterar(f => f.blocos = blocos.map(b => ({ nome: String(b.nome), texto: String(b.texto) })));
    return "Blocos salvos.";
  },
  responder({ c, id, texto }) {
    if (!/^\d+$/.test(id) || !texto?.trim()) throw new Error("Escreva a resposta.");
    return responderComentario(c, id, texto.trim());
  },
  story: ({ c, slug }) => publicarStory(c, slug),
  gerar: ({ slug }) => { gerar(slug); return "Imagens geradas."; },
  async agendar({ c, slug, quando, legenda }) {
    if (!dataValida(quando)) throw new Error("Escolha o dia e a hora.");
    if (!imagens(c, slug).length) gerar(slug);
    if (!modoTeste(c)) await subirImagens(c, slug);
    mudar(c, slug, { status: "fila", quando, legenda, erro: "" });
    return "Na fila.";
  },
  salvar: ({ c, slug, legenda }) => { mudar(c, slug, { legenda }); return "Legenda salva."; },
  tirar: ({ c, slug }) => { alterar(f => f.posts[chave(c, slug)] = { legenda: f.posts[chave(c, slug)]?.legenda }); return "Fora da fila."; },
  jaPublicado: ({ c, slug }) => { mudar(c, slug, { status: "publicado", publicadoEm: Date.now(), erro: "" }); return "Marcado como publicado."; },
  async publicar({ c, slug, legenda }) {
    mudar(c, slug, { legenda });
    return publicar(c, slug);
  },
  calendario({ c, inicio, hora }) {
    if (!dataValida(`${inicio}T${hora}`)) throw new Error("Escolha o dia de início e a hora.");
    return calendario(c, inicio, hora);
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
    if (req.method === "GET" && url.pathname === "/api/posts") return responder(res, 200, {
      // do .env vai só o nome da variável e se está preenchida, nunca o token
      pasta: RAIZ, contas: contas.map(c => ({ id: c.id, nome: c.nome, usuario: c.usuario, variavel: c.token, temToken: !!lerEnv()[c.token], teste: modoTeste(c), dias: diasDoToken(c) })),
      blocos: lerFila().blocos ?? BLOCOS, posts: lista(),
    });
    if (req.method === "GET" && url.pathname === "/api/agendador") return responder(res, 200, situacaoAgendador());
    const consulta = { "/api/metricas": metricas, "/api/comentarios": comentarios }[url.pathname];
    if (req.method === "GET" && consulta) {
      const c = contaDe(url.searchParams.get("conta"));
      if (!c) throw new Error("Conta desconhecida.");
      return responder(res, 200, { itens: modoTeste(c) ? [] : await consulta(c) });
    }
    const zip = url.pathname.match(/^\/zip\/([a-z0-9-]+)\/([a-z0-9-]+)$/);
    if (req.method === "GET" && zip) {
      const c = contaDe(zip[1]), slug = zip[2];
      if (c && postsDa(c).some(p => p.slug === slug) && imagens(c, slug).length) {
        const nomes = [...imagens(c, slug), "story.jpg", "legenda.txt"].map(n => join(RAIZ, "instagram", pastaDe(c, slug), n)).filter(existsSync);
        const dados = execFileSync("zip", ["-q", "-j", "-", ...nomes], { maxBuffer: 100e6 });
        res.writeHead(200, { "content-type": "application/zip", "content-disposition": `attachment; filename="${c.id}-${slug}.zip"` });
        return res.end(dados);
      }
    }
    const img = url.pathname.match(/^\/img\/([a-z0-9-]+(?:\/sistema)?)\/(\d\d\.jpg|story\.jpg)$/);
    if (req.method === "GET" && img) {
      res.writeHead(200, { "content-type": "image/jpeg", "cache-control": "no-store" });
      return res.end(readFileSync(join(RAIZ, "instagram", img[1], img[2])));
    }
    const acao = url.pathname.match(/^\/api\/(\w+)$/)?.[1];
    if (req.method !== "POST" || req.headers["x-painel"] !== "1" || !Object.hasOwn(acoes, acao)) return responder(res, 404, { erro: "Não encontrado." });
    let texto = "";
    for await (const parte of req) if ((texto += parte).length > 20_000) throw new Error("Pedido grande demais.");
    const dados = JSON.parse(texto || "{}");
    dados.c = contaDe(dados.conta);
    if (!dados.c) throw new Error("Conta desconhecida.");
    if (!GERAIS.includes(acao) && !postsDa(dados.c).some(p => p.slug === dados.slug)) throw new Error("Post desconhecido.");
    responder(res, 200, { ok: await acoes[acao](dados) });
  } catch (e) {
    responder(res, 400, { erro: e.message });
  }
}).listen(PORTA, "127.0.0.1", () => {
  console.log(`Painel em http://${ENDERECO}  (Ctrl+C encerra)${contas.every(modoTeste) ? "\nModo de teste: sem token, nada é publicado." : ""}`);
  if (!process.env.SEM_ABRIR) execFile("open", [`http://${ENDERECO}`]);
});
