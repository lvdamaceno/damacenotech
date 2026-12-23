// Gera a vitrine do index.html, as páginas de projeto e o sitemap. Uso: node build.mjs
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { projetos } from "./projetos.mjs";
import { posts } from "./posts.mjs";

const SITE = "https://damacenotech.com.br/";
const PARA = ["Empresas", "Profissionais", "Pessoas"];
const esc = t => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const dia = d => new Date(`${d}T12:00:00Z`).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const projetoDe = post => {
  const p = projetos.find(p => p.slug === post.projeto);
  if (!p) throw new Error(`${post.slug}: projeto "${post.projeto}" não existe em projetos.mjs`);
  return p;
};
const imagemPost = post => {
  const html = readFileSync(`blog/${post.slug}/corpo.html`, "utf8");
  const [, imagem] = html.match(/<img\s+src="\.\.\/\.\.\/(img\/[^"]+)"/) || [];
  if (imagem && !existsSync(imagem)) throw new Error(`${post.slug}: imagem ${imagem} não existe`);
  return imagem;
};

for (const p of projetos) if (!PARA.includes(p.para)) throw new Error(`${p.slug}: "para" deve ser ${PARA.join(", ")}`);

let index = readFileSync("index.html", "utf8");
const preencher = (marca, linhas) => {
  const trecho = new RegExp(`( *)<!-- ${marca} -->[\\s\\S]*?<!-- /${marca} -->`);
  if (!trecho.test(index)) throw new Error(`index.html sem a marca <!-- ${marca} -->`);
  index = index.replace(trecho, (_, recuo) =>
    [`<!-- ${marca} -->`, ...linhas, `<!-- /${marca} -->`].map(l => recuo + l).join("\n"));
};

const cartaoProjeto = p => [
  `<a class="cartao" href="projetos/${p.slug}/">`,
  `  <span class="quadro"><img src="${p.imagem}" alt="" width="1440" height="900" loading="lazy"></span>`,
  `  <span class="info">`,
  `    <small>${p.para} · ${esc(p.situacao)}</small>`,
  `    <h3>${esc(p.nome)}</h3>`,
  `    <p>${esc(p.frase)}</p>`,
  `    <b>Ver projeto <i aria-hidden="true">→</i></b>`,
  `  </span>`,
  `</a>`,
];
for (const [marca, dev] of [["vitrine", false], ["ferramentas", true]]) preencher(marca, [
  `<div class="vitrine">`,
  ...projetos.filter(p => !!p.dev === dev).flatMap(cartaoProjeto).map(l => `  ${l}`),
  `</div>`,
]);
const cartaoPost = (x, base, raiz = "", comData = true) => [
  `<a class="bloco" href="${base}${x.slug}/" data-projeto="${x.projeto}">`,
  imagemPost(x)
    ? `  <i class="miniatura"><img src="${raiz}${esc(imagemPost(x))}" alt="" loading="lazy" decoding="async"></i>`
    : `  <i style="background: ${projetoDe(x).cor}"><img src="${raiz}${projetoDe(x).logo}" alt="" width="96" height="96"></i>`,
  `  <span>`,
  `    <small>${esc(projetoDe(x).nome)}${comData ? ` · ${dia(x.data)}` : ""}</small>`,
  `    <h3>${esc(x.titulo)}</h3>`,
  `    <p>${esc(x.frase)}</p>`,
  `  </span>`,
  `</a>`,
];
// na home, os 2 primeiros de cada projeto em posts.mjs
const naHome = projetos.flatMap(p => posts.filter(x => x.projeto === p.slug).slice(0, 2));
preencher("blog", [`<div class="posts">`, ...naHome.flatMap(x => cartaoPost(x, "blog/")).map(l => `  ${l}`), `</div>`]);
// ?v= muda junto com o conteúdo do arquivo, para o navegador não usar a cópia antiga
const versao = arquivo => `${arquivo}?v=${createHash("sha256").update(readFileSync(arquivo)).digest("hex").slice(0, 8)}`;
const css = versao("style.css"), js = versao("site.js");
index = index.replace(/href="style\.css[^"]*"/, `href="${css}"`).replace(/src="site\.js[^"]*"/, `src="${js}"`);
writeFileSync("index.html", index);

// cabeçalho e rodapé das páginas internas vêm do index.html, com os caminhos ajustados por "raiz"
const parte = (de, ate, raiz) => {
  const a = index.indexOf(de), b = index.indexOf(ate, a);
  if (a < 0 || b < 0) throw new Error(`index.html sem o trecho ${de}`);
  return index.slice(a, b + ate.length)
    .replace(/(href|src)="#"/g, `$1="${raiz}"`)
    .replace(/href="#/g, `href="${raiz}#`)
    .replace(/(href|src)="(img\/|blog\/|site\.js)/g, `$1="${raiz}$2`);
};

const pagina = (caminho, { nome, frase, tipo = "website", menu, miolo }) => {
  const raiz = "../".repeat(caminho.split("/").filter(Boolean).length);
  const url = SITE + caminho;
  const titulo = `${esc(nome)} · DMCN Tech`;
  writeFileSync(`${caminho}index.html`, `<!doctype html>
<!-- gerado por build.mjs: edite projetos.mjs, posts.mjs ou corpo.html -->
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>${titulo}</title>
  <meta name="description" content="${esc(frase)}">
  <link rel="icon" href="${raiz}favicon.ico?v=3" sizes="48x48">
  <link rel="icon" href="${raiz}img/logo.svg?v=3" type="image/svg+xml">
  <link rel="apple-touch-icon" href="${raiz}img/apple-touch-icon.png?v=3">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="${tipo}">
  <meta property="og:locale" content="pt_BR">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${titulo}">
  <meta property="og:description" content="${esc(frase)}">
  <meta property="og:image" content="${SITE}img/compartilhar.png?v=2">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="stylesheet" href="${raiz}${css}">
</head>
<body${menu ? ` data-menu="${menu}"` : ""}>
${parte('  <header class="topo">', "</header>", raiz)}

  <main>
    <section class="wrap">
${miolo}
    </section>
  </main>

${parte("  <footer", "</script>", raiz)}
</body>
</html>
`);
};

const cabecalho = (sobre, titulo) => `      <header class="titulo">
        <small>${sobre}</small>
        <h1>${esc(titulo)}</h1>
      </header>`;
const corpo = pasta => readFileSync(`${pasta}corpo.html`, "utf8").trimEnd();

// na página do projeto: os 3 posts mais novos à vista e o restante atrás de um botão
const ultimos = lista => {
  if (!lista.length) return "";
  const novos = [...lista].sort((a, b) => b.data.localeCompare(a.data));
  const grade = xs => `<div class="posts">\n${xs.flatMap(x => cartaoPost(x, "../../blog/", "../../")).map(l => `        ${l}`).join("\n")}\n      </div>`;
  const resto = novos.slice(3);
  return `      <header class="titulo historias"><small>Blog</small><h2>Últimas histórias</h2></header>
      ${grade(novos.slice(0, 3))}${resto.length ? `
      <details class="mais">
        <summary class="botao vazado">Ver as outras ${resto.length} histórias</summary>
        ${grade(resto)}
      </details>` : ""}`;
};

for (const p of projetos) {
  const doProjeto = posts.filter(x => x.projeto === p.slug);
  pagina(`projetos/${p.slug}/`, { nome: p.nome, frase: p.frase, menu: p.dev && "Open source", miolo: `${cabecalho(`${p.para} · ${esc(p.situacao)}`, p.titulo)}
${corpo(`projetos/${p.slug}/`)}
${ultimos(doProjeto)}
      <p class="outro"><a href="../../#${p.dev ? "ferramentas" : "projetos"}">Ver outros projetos</a></p>` });
}

// no índice do blog, um grupo por dia de lançamento, do mais novo para o mais antigo
const dias = [...new Set(posts.map(x => x.data))].sort().reverse();
const grupoDoDia = d => [
  `<h2><time datetime="${d}">${dia(d)}</time></h2>`,
  ...posts.filter(x => x.data === d).flatMap(x => cartaoPost(x, "", "../", false)),
];

pagina("blog/", { nome: "Blog", frase: "Histórias sobre os sistemas que criamos: o que fazem e para quem são.", miolo: `${cabecalho("Blog", "Histórias de quem resolve problema.")}
      <div class="filtros" role="group" aria-label="Filtrar posts por sistema" hidden>
        <button type="button" aria-pressed="true">Todos</button>
${projetos.filter(p => posts.some(x => x.projeto === p.slug)).map(p => `        <button type="button" aria-pressed="false" data-projeto="${p.slug}">${esc(p.nome)}</button>`).join("\n")}
      </div>
      <div class="posts">
${dias.flatMap(grupoDoDia).map(l => `        ${l}`).join("\n")}
      </div>` });

for (const x of posts) {
  const p = projetoDe(x);
  pagina(`blog/${x.slug}/`, { nome: x.titulo, frase: x.frase, tipo: "article", miolo: `${cabecalho(`${esc(p.nome)} · ${dia(x.data)}`, x.titulo)}
      <article class="texto">
${corpo(`blog/${x.slug}/`)}
      </article>
      <p class="outro"><a href="../../projetos/${p.slug}/">Conhecer ${p.artigo || "o"} ${esc(p.nome)}</a><br><a href="../">Ler outras histórias</a></p>` });
}

const caminhos = ["", ...projetos.map(p => `projetos/${p.slug}/`), "blog/", ...posts.map(x => `blog/${x.slug}/`)];
writeFileSync("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${caminhos.map(c => `  <url><loc>${SITE}${c}</loc></url>`).join("\n")}
</urlset>
`);
console.log(`${projetos.length} projetos, ${posts.length} posts`);

// post sem carrossel ganha o do Instagram (aparece no Cuco; nada é publicado)
// o gerador fica no repositório privado do Cuco, na pasta ao lado
const painel = "../cuco";
for (const x of !process.argv.includes("--sem-instagram") && existsSync(`${painel}/insta.mjs`) ? posts.filter(x => !existsSync(`${painel}/instagram/${x.slug}/01.jpg`)) : []) {
  try {
    execFileSync(process.execPath, [`${painel}/insta.mjs`, x.slug], { stdio: "inherit", timeout: 180e3 });
  } catch {
    console.warn(`${x.slug}: não gerei o Instagram. Gere pelo Cuco (precisa do Google Chrome).`);
  }
}
