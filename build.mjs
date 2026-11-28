// Gera a vitrine e o carrossel do index.html, as páginas de projeto e o sitemap. Uso: node build.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { projetos } from "./projetos.mjs";

const SITE = "https://damacenotech.com.br/";
const PARA = ["Empresas", "Profissionais", "Pessoas"];
const esc = t => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

for (const p of projetos) if (!PARA.includes(p.para)) throw new Error(`${p.slug}: "para" deve ser ${PARA.join(", ")}`);

let index = readFileSync("index.html", "utf8");
const preencher = (marca, linhas) => {
  const trecho = new RegExp(`( *)<!-- ${marca} -->[\\s\\S]*?<!-- /${marca} -->`);
  if (!trecho.test(index)) throw new Error(`index.html sem a marca <!-- ${marca} -->`);
  index = index.replace(trecho, (_, recuo) =>
    [`<!-- ${marca} -->`, ...linhas, `<!-- /${marca} -->`].map(l => recuo + l).join("\n"));
};

const destaques = projetos.filter(p => p.destaque);
preencher("destaques", [
  `<div class="trilho">`,
  ...destaques.map(p => `  <img src="${p.imagem}" alt="${esc(p.alt)}" width="1440" height="900">`),
  `</div>`,
  `<figcaption>`,
  ...destaques.map((p, i) => `  <button type="button"${i ? "" : ' aria-current="true"'}>${esc(p.nome)}</button>`),
  `</figcaption>`,
]);

const usados = PARA.filter(c => projetos.some(p => p.para === c));
preencher("vitrine", [
  `<div class="filtros" role="group" aria-label="Filtrar projetos" hidden>`,
  `  <button type="button" aria-pressed="true">Todos</button>`,
  ...usados.map(c => `  <button type="button" aria-pressed="false" data-para="${c}">${c}</button>`),
  `</div>`,
  `<div class="vitrine">`,
  ...projetos.flatMap(p => [
    `  <a class="bloco cartao" href="projetos/${p.slug}/" data-para="${p.para}">`,
    `    <img src="${p.imagem}" alt="" width="1440" height="900" loading="lazy">`,
    `    <small>${p.para} · ${esc(p.situacao)}</small>`,
    `    <h3>${esc(p.nome)}</h3>`,
    `    <p>${esc(p.frase)}</p>`,
    `  </a>`,
  ]),
  `</div>`,
]);
writeFileSync("index.html", index);

// cabeçalho e rodapé das páginas de projeto vêm do index.html, com os caminhos ajustados
const parte = (de, ate) => {
  const a = index.indexOf(de), b = index.indexOf(ate, a);
  if (a < 0 || b < 0) throw new Error(`index.html sem o trecho ${de}`);
  return index.slice(a, b + ate.length)
    .replace(/(href|src)="#"/g, '$1="../../"')
    .replace(/href="#/g, 'href="../../#')
    .replace(/(href|src)="(img\/|site\.js)/g, '$1="../../$2');
};
const topo = parte("  <header class=\"topo\">", "</header>");
const fim = parte("  <footer", "<script src=\"site.js\"></script>");

for (const p of projetos) {
  const url = `${SITE}projetos/${p.slug}/`;
  const nome = `${esc(p.nome)} · Damaceno Tech`;
  writeFileSync(`projetos/${p.slug}/index.html`, `<!doctype html>
<!-- gerado por build.mjs: edite projetos.mjs ou corpo.html -->
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark">
  <title>${nome}</title>
  <meta name="description" content="${esc(p.frase)}">
  <link rel="icon" href="../../favicon.ico?v=2" sizes="48x48">
  <link rel="icon" href="../../img/logo.svg?v=2" type="image/svg+xml">
  <link rel="apple-touch-icon" href="../../img/apple-touch-icon.png">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="pt_BR">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${nome}">
  <meta property="og:description" content="${esc(p.frase)}">
  <meta property="og:image" content="${SITE}img/compartilhar.png">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="stylesheet" href="../../style.css">
</head>
<body>
${topo}

  <main>
    <section class="wrap">
      <header class="titulo">
        <small>${p.para} · ${esc(p.situacao)}</small>
        <h1>${esc(p.titulo)}</h1>
      </header>
${readFileSync(`projetos/${p.slug}/corpo.html`, "utf8").trimEnd()}
      <p class="outro"><a href="../../#projetos">Ver outros projetos</a></p>
    </section>
  </main>

${fim}
</body>
</html>
`);
}

writeFileSync("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${["", ...projetos.map(p => `projetos/${p.slug}/`)].map(c => `  <url><loc>${SITE}${c}</loc></url>`).join("\n")}
</urlset>
`);
console.log(`${projetos.length} projetos, ${destaques.length} no carrossel`);
