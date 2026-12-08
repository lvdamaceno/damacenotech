# Portfólio DMCN Tech

Site estático (HTML e CSS, sem dependências). Um script em Node gera as partes repetidas.

Mudou `style.css` ou `site.js`? Rode `node build.mjs`: ele atualiza o `?v=` e evita cache antigo.

## Novo post
1. Adicione um item no começo de `posts.mjs` (slug, projeto, data, título, frase).
2. Escreva o texto em `blog/<slug>/corpo.html`.
3. Rode `node build.mjs` e publique também os arquivos gerados.

## Novo projeto
1. Adicione um item em `projetos.mjs` (nome, logo, cor do logo, frase, `para`, situação, imagem 16:10, `destaque` para o carrossel, `principal` para cartão grande).
2. Crie `projetos/<slug>/corpo.html` com a grade `.bento` (copie a de outro projeto); imagens em `img/`.
3. Rode `node build.mjs` e publique também os arquivos gerados.

Não edite à mão `projetos/<slug>/index.html`, `blog/index.html`, `blog/<slug>/index.html`, `sitemap.xml` nem o que está entre `<!-- vitrine -->` e `<!-- destaques -->` no `index.html`. O cabeçalho e o rodapé saem do `index.html`: se mudar, rode o script.

- Logotipo: `img/logo.svg` (ícone) e `img/logo-completo.svg` (com nome). Kit para redes e materiais em `marca/` (ver `marca/LEIA.md`). Favicon: `favicon.ico`.
- Contato (WhatsApp, Instagram e e-mail): seção `#contato` em `index.html`.

## Post no Instagram
`node insta.mjs <slug>` (ou `todos`) cria em `instagram/<slug>/` o carrossel 1080x1350 e a `legenda.txt`, a partir do `corpo.html`. Confira as imagens antes de subir. Precisa do Google Chrome. A pasta `instagram/` fica fora do git.

## Painel do Instagram (só neste Mac)
`node painel.mjs` abre o painel: ver o carrossel, editar a legenda, montar a fila e publicar. Sem token, fica em modo de teste.

Ligar o Instagram (uma vez; os nomes dos menus da Meta podem mudar):
1. Deixe o @dmcntech como conta profissional.
2. Em developers.facebook.com, crie um app com o produto Instagram, "API com login do Instagram".
3. Adicione a conta @dmcntech ao app e gere o token de acesso.
4. Crie o arquivo `.env` na raiz com `IG_TOKEN=...` (fica fora do git; não envie o token a ninguém).
5. Publique um post pelo painel para testar. Depois, `node fila.mjs agendar` liga o agendador (`desagendar` desliga). Log em `instagram/agendador.log`.

Ao colocar na fila ou publicar, as imagens vão para `ig/<slug>/` e o painel faz commit e push só dessa pasta.
