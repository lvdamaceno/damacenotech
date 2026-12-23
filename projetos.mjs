// Um item por projeto, na ordem em que aparecem. Depois de editar: node build.mjs
// As telas e os textos longos de cada um ficam em projetos/<slug>/corpo.html
export const projetos = [
  {
    slug: "ferrolho",
    logo: "img/ferrolho.svg",
    cor: "#6d5ae8",
    nome: "Ferrolho",
    titulo: "Ferrolho: seus segredos ficam com você.",
    frase: "Cofre local e open source para senhas e variáveis de ambiente.",
    para: "Profissionais",       // Empresas, Profissionais ou Pessoas
    situacao: "Open source",
    imagem: "img/ferrolho-painel.webp",   // 16:10, usada no cartão e no carrossel
    alt: "Tela inicial do Ferrolho com projetos de exemplo",
    destaque: true,              // aparece no carrossel da abertura
  },
  {
    slug: "junto",
    logo: "img/sumplio.svg",
    cor: "#153a32",            // fundo do logo, preenche o quadrado no cartão do blog
    nome: "Sumplio",
    titulo: "Sumplio: finanças pessoais e compartilhadas.",
    frase: "Organize as contas da casa, acompanhe o orçamento e planeje seus objetivos.",
    para: "Pessoas",
    situacao: "No ar · Teste grátis",
    imagem: "img/sumplio-painel.jpg",
    alt: "Painel do Sumplio com dados fictícios",
    destaque: true,
  },
];
