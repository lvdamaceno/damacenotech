// Um item por projeto, na ordem em que aparecem. Depois de editar: node build.mjs
// As telas e os textos longos de cada um ficam em projetos/<slug>/corpo.html
export const projetos = [
  {
    slug: "nostos",
    principal: true,           // cartão grande na vitrine; sem isto, vai para "Também criamos"
    logo: "img/nostos.png",
    cor: "#255a84",            // fundo do logo, preenche o quadrado no cartão do blog
    nome: "Nostos",
    titulo: "Nostos: o cliente volta, a venda anda.",
    frase: "Retome clientes e acompanhe cada oportunidade até o pedido.",
    para: "Empresas",            // Empresas, Profissionais ou Pessoas
    situacao: "No ar",
    imagem: "img/painel.webp",   // 16:10, usada no cartão e no carrossel
    alt: "Painel do Nostos com dados de exemplo",
    destaque: true,              // aparece no carrossel da abertura
  },
  {
    slug: "senzu-nutri",
    principal: true,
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
    logo: "img/bardoria.svg",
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
    principal: true,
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
  {
    slug: "dado-da-fome",
    logo: "img/dado.svg",
    cor: "#1d1916",
    nome: "Dado da Fome",
    titulo: "Dado da Fome: gire e coma.",
    frase: "Um dado 3D que decide o que comer quando ninguém decide.",
    para: "Pessoas",
    situacao: "No ar",
    imagem: "img/dado-painel.webp",
    alt: "Dado de 20 faces com tipos de comida",
    destaque: true,
  },
  {
    slug: "biblioteca",
    logo: "img/biblioteca.svg",
    cor: "#173b33",
    nome: "Biblioteca",
    artigo: "a",               // "Conhecer a ..." (sem isto, "o")
    titulo: "Biblioteca: 65 livros, uma ordem para ler.",
    frase: "65 livros em ordem, com metas, diário e mapa das ideias.",
    para: "Pessoas",
    situacao: "No ar",
    imagem: "img/biblioteca-painel.webp",
    alt: "Página inicial da Biblioteca Jornada Intelectual",
    destaque: true,
  },
  {
    slug: "cuco",
    logo: "img/cuco.svg",
    cor: "#14342b",
    nome: "Cuco",
    titulo: "Cuco: o mês de posts num lugar só.",
    frase: "Monte, agende e veja como o post fica antes de ir para o Instagram.",
    para: "Empresas",
    situacao: "Em desenvolvimento",
    imagem: "img/cuco-painel.webp",
    alt: "Lista de posts do Cuco com dados de exemplo",
    destaque: true,
  },
];
