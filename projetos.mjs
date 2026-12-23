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
    dev: true,                   // vai para a vitrine de open source; os demais são produtos
    para: "Profissionais",       // Empresas, Profissionais ou Pessoas
    situacao: "Open source",
    imagem: "img/ferrolho-painel.webp",   // 16:10, usada no cartão
    alt: "Tela inicial do Ferrolho com projetos de exemplo",
  },
  {
    slug: "tokenebb",
    logo: "img/tokenebb.svg",
    cor: "#4c1d95",
    nome: "Tokenebb",
    titulo: "Tokenebb: os limites das suas IAs em um só lugar.",
    frase: "Veja os limites do Claude Code e do Codex, receba avisos e passe o trabalho adiante.",
    dev: true,
    para: "Profissionais",
    situacao: "Open source",
    imagem: "img/tokenebb-painel.webp",
    alt: "Painel do Tokenebb com contas de exemplo",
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
  },
];
