# Portfólio DMCN Tech

Site estático (HTML e CSS, sem dependências). Um script em Node gera as partes repetidas.

Mudou `style.css` ou `site.js`? Rode `node build.mjs`: ele atualiza o `?v=` e evita cache antigo.

## Novo post
1. Adicione um item no começo de `posts.mjs` (slug, projeto, data, título, frase).
2. Escreva o texto em `blog/<slug>/corpo.html`.
3. Rode `node build.mjs` e publique também os arquivos gerados.

Use uma figura com imagem local em `corpo.html` para ilustrar o artigo e aparecer na lista do blog. Para gerar somente o site, sem acionar o gerador de carrosséis do Instagram, rode `node build.mjs --sem-instagram`.

## Novo projeto
1. Adicione um item em `projetos.mjs` (nome, logo, cor do logo, frase, `para`, situação, imagem 16:10, `destaque` para o carrossel).
2. Crie `projetos/<slug>/corpo.html` com a grade `.bento` (copie a de outro projeto); imagens em `img/`.
3. Rode `node build.mjs` e publique também os arquivos gerados.

Não edite à mão `projetos/<slug>/index.html`, `blog/index.html`, `blog/<slug>/index.html`, `sitemap.xml` nem o que está entre `<!-- vitrine -->` e `<!-- destaques -->` no `index.html`. O cabeçalho e o rodapé saem do `index.html`: se mudar, rode o script.

- Logotipo: `img/logo.svg` (ícone) e `img/logo-completo.svg` (com nome). Kit para redes e materiais em `marca/` (ver `marca/LEIA.md`). Favicon: `favicon.ico`.
- Contato (WhatsApp e e-mail): seção `#contato` em `index.html`.

## Instagram
O Cuco (agendador de posts) e o gerador de carrossel ficam num repositório privado, na pasta `../cuco`.
