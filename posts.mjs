// Um item por post, do mais novo para o mais antigo. O texto fica em blog/<slug>/corpo.html. Depois: node build.mjs
export const posts = [
  {
    slug: "nostos",
    projeto: "nostos",            // slug em projetos.mjs
    data: "2026-11-30",
    titulo: "O orçamento que ninguém lembrava",
    frase: "Uma segunda-feira numa empresa que quase esqueceu de ganhar dinheiro.",
  },
  {
    slug: "senzu-nutri",
    projeto: "senzu-nutri",
    data: "2026-11-30",
    titulo: "A calculadora pediu férias",
    frase: "A mesma consulta, antes e depois de o Senzu Nutri entrar na sala.",
  },
  {
    slug: "bardoria",
    projeto: "bardoria",
    data: "2026-11-30",
    titulo: "Eu cantei errado por anos",
    frase: "Confissões de quem berrava o refrão sem saber o que estava dizendo.",
  },
  {
    slug: "junto",
    projeto: "junto",
    data: "2026-11-30",
    titulo: "Quem pagou o mercado?",
    frase: "Um grupo de família, uma geladeira em seis vezes e um robô muito paciente.",
  },
];
