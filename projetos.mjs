// Um item por projeto, na ordem em que aparecem. Depois de editar: node build.mjs
// As telas e os textos longos de cada um ficam em projetos/<slug>/corpo.html
export const projetos = [
  {
    slug: "nostos",
    logo: "img/nostos.png",
    cor: "#255a84",            // fundo do logo, preenche o quadrado no cartão do blog
    nome: "Nostos",
    titulo: "Nostos: o cliente volta, a venda anda.",
    frase: "Retome clientes e acompanhe cada oportunidade até o pedido.",
    para: "Empresas",            // Empresas, Profissionais ou Pessoas
    situacao: "No ar",
    imagem: "img/painel.webp",   // 16:10, usada no cartão e no carrossel
    alt: "Painel do Nostos com dados de exemplo",
    destaque: true,              // aparece no carrossel da abertura (3 ou 4)
  },
  {
    slug: "senzu-nutri",
    logo: "img/senzu.svg",
    cor: "#1f7a5a",            // fundo do logo, preenche o quadrado no cartão do blog
    nome: "Senzu Nutri",
    titulo: "Senzu Nutri: menos conta, mais consulta.",
    frase: "Atendimento, cálculos e relatório em PDF para nutricionistas.",
    para: "Profissionais",
    situacao: "Demonstração",
    imagem: "img/senzu-painel.webp",
    alt: "Resultados de uma avaliação no Senzu Nutri, com dados de exemplo",
    destaque: true,
  },
  {
    slug: "bardoria",
    logo: "img/bardoria.png",
    cor: "#2b1d14",            // fundo do logo, preenche o quadrado no cartão do blog
    nome: "Bardoria",
    titulo: "Bardoria: letras para ler como livro.",
    frase: "As letras de uma banda para ler no celular, sem distrações.",
    para: "Pessoas",
    situacao: "Em desenvolvimento",
    imagem: "img/bardoria-painel.webp",
    alt: "Leitor do Bardoria com letra de exemplo",
    destaque: true,
  },
  {
    slug: "junto",
    logo: "img/junto.svg",
    cor: "#6d4aff",            // fundo do logo, preenche o quadrado no cartão do blog
    nome: "Juntô",
    titulo: "Juntô: conta de casa sem drama.",
    frase: "Entradas, saídas e quem ainda deve, para quem divide as contas.",
    para: "Pessoas",
    situacao: "Em desenvolvimento",
    imagem: "img/junto-painel.webp",
    alt: "Painel do Juntô com dados de exemplo",
    destaque: true,
  },
];
