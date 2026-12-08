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

## Painel de gestão do Instagram
Gerencia os posts do @dmcntech a partir dos textos do blog. Roda neste Mac: abra o app **Painel DMCN** (ou `node painel.mjs`, em http://127.0.0.1:4545). O app é nativo, com janela própria (WebKit, sem navegador): é criado com `node app.mjs` (precisa das Command Line Tools), e fechar a janela encerra o painel. Cmd+R recarrega. As imagens são geradas por um Chrome invisível, com perfil temporário, separado do seu.

O seletor no topo troca de conta: a @dmcntech recebe todos os posts e cada sistema recebe também os seus, com fila e datas separadas. O @ de cada conta fica em `contas.mjs` e o token no `.env`.

| Aba | O que faz |
| --- | --- |
| Posts | Prévia como no celular, legenda com contador, agendar um post pelo calendário ou todos os pendentes de uma vez, publicar agora, story 9:16, copiar legenda e baixar .zip |
| Calendário | O mês com os posts e os buracos de segunda, quarta e sexta |
| Grade | Como o perfil vai ficar |
| Métricas | Alcance, curtidas, comentários, salvos e envios, por post e por projeto |
| Comentários | Ler e responder |
| Blocos | Trechos prontos para a legenda |
| Agendador | Ligar, desligar e ver o registro |
| Ajuda | Passo a passo para ligar as contas e o que falta em cada uma |

Todo post novo do blog ganha o carrossel, o story e a legenda quando você roda `node build.mjs`; feche e abra o app para vê-lo. A lista vai do post mais antigo para o mais novo.

Sem token, fica em modo de teste: dá para montar tudo, nada é enviado. O sino no topo conta os posts que passaram da hora e não saíram, e a linha deles fica vermelha. Falhas na publicação automática e token perto de vencer geram notificação no Mac. A publicação automática só acontece com o Mac ligado.

### Ligar o Instagram (uma vez; os menus da Meta podem mudar)
1. Deixe o @dmcntech como conta profissional.
2. Em developers.facebook.com, crie um app com o produto Instagram, "API com login do Instagram".
3. Adicione a conta @dmcntech ao app e gere o token com as permissões `instagram_business_basic`, `instagram_business_content_publish`, `instagram_business_manage_insights` e `instagram_business_manage_comments`.
Repita para cada sistema: conta profissional, adicionada ao mesmo app, com o @ em `contas.mjs` (depois rode `node insta.mjs todos`, que refaz o rodapé das imagens; legendas editadas no painel são mantidas).

4. Crie o arquivo `.env` na raiz com `IG_TOKEN=...` (fica fora do git; não envie o token a ninguém).
5. Publique um post pelo painel para testar. Depois ligue o agendador pela aba (ou `node fila.mjs agendar`). Registro em `instagram/agendador.log`.

Ao colocar na fila ou publicar, as imagens vão para `ig/<slug>/` e o painel faz commit e push só dessa pasta.
