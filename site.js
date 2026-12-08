const zoom = document.querySelector(".zoom"), grande = zoom.querySelector("img");
document.querySelectorAll(".janela img, .tela img, .texto figure img").forEach(img => {
  img.tabIndex = 0;
  img.setAttribute("role", "button");
  const abrir = () => {
    grande.src = img.src;
    grande.alt = img.alt;
    grande.classList.toggle("larga", img.width > img.height || img.naturalWidth > img.naturalHeight);
    zoom.showModal();
  };
  img.addEventListener("click", abrir);
  img.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrir(); } });
});
zoom.addEventListener("click", e => { if (e.target !== grande) zoom.close(); });

if (document.querySelector(".carrossel")) {
  const carrossel = document.querySelector(".carrossel"), trilho = carrossel.querySelector(".trilho");
  const botoes = [...carrossel.querySelectorAll("button")];
  const atual = () => Math.round(trilho.scrollLeft / trilho.clientWidth);
  const ir = i => trilho.scrollTo({ left: i * trilho.clientWidth, behavior: "smooth" });
  botoes.forEach((b, i) => b.addEventListener("click", () => ir(i)));
  // setas nas laterais; do último volta ao primeiro e vice-versa
  const palco = document.createElement("div");
  palco.className = "palco";
  trilho.replaceWith(palco);
  palco.append(trilho);
  [["voltar", "‹", "Projeto anterior", -1], ["passar", "›", "Próximo projeto", 1]].forEach(([classe, sinal, nome, passo]) => {
    const seta = document.createElement("button");
    seta.type = "button";
    seta.className = `seta ${classe}`;
    seta.textContent = sinal;
    seta.setAttribute("aria-label", nome);
    seta.addEventListener("click", () => ir((atual() + passo + botoes.length) % botoes.length));
    palco.append(seta);
  });
  trilho.addEventListener("scroll", () => botoes.forEach((b, i) => b.setAttribute("aria-current", i === atual())), { passive: true });
  // passa sozinho; para com o mouse ou o foco em cima, com a imagem ampliada e depois de um toque
  let tocou = false;
  carrossel.addEventListener("pointerdown", () => tocou = true);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setInterval(() => {
    if (!tocou && !zoom.open && !carrossel.matches(":hover, :focus-within")) ir((atual() + 1) % botoes.length);
  }, 5000);
}

// filtros da vitrine e do blog (sem JavaScript, ficam escondidos e tudo aparece)
const filtros = document.querySelector(".filtros");
if (filtros) {
  filtros.hidden = false;
  filtros.addEventListener("click", e => {
    const escolhido = e.target.closest("button");
    if (!escolhido) return;
    filtros.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b === escolhido));
    const { para, projeto } = escolhido.dataset;
    document.querySelectorAll(".cartao").forEach(c => c.hidden = !!para && c.dataset.para !== para);
    document.querySelectorAll(".posts .bloco").forEach(c => c.hidden = !!projeto && c.dataset.projeto !== projeto);
    // o título "Também criamos" some se o filtro não deixar nada embaixo dele
    const tambem = document.querySelector(".tambem");
    if (tambem) tambem.hidden = !tambem.querySelector(".cartao:not([hidden])");
    // no blog, some também a data que ficou sem nenhum post
    document.querySelectorAll(".posts h2").forEach(h => {
      let item = h.nextElementSibling;
      while (item && item.matches(".bloco") && item.hidden) item = item.nextElementSibling;
      h.hidden = !item || !item.matches(".bloco");
    });
  });
}

// os posts aparecem de leve quando entram na tela
if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const olho = new IntersectionObserver(vistos => vistos.forEach(v => {
    if (!v.isIntersecting) return;
    v.target.classList.replace("espera", "chegou");
    olho.unobserve(v.target);
  }));
  document.querySelectorAll(".posts .bloco").forEach(p => { p.classList.add("espera"); olho.observe(p); });
}

// pinta no menu a opção em uso: a seção visível na home, ou a área da página interna
const menu = [...document.querySelectorAll(".topo nav a")];
const marcar = nome => menu.forEach(a => a.textContent === nome ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
if (document.querySelector("#projetos")) {
  const secoes = { projetos: "Projetos", historias: "Blog", sobre: "Como trabalhamos", duvidas: "Dúvidas", contato: "Contato" };
  let clicado = null; // vale até a pessoa rolar por conta própria (o fim da página não alcança o topo de toda seção)
  const visivel = () => {
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) return "Contato";
    const passadas = Object.keys(secoes).filter(id => document.getElementById(id).getBoundingClientRect().top < innerHeight * .4);
    return secoes[passadas.pop()];
  };
  const atualizar = () => marcar(clicado || visivel());
  menu.forEach(a => a.addEventListener("click", () => { if (a.hash) { clicado = a.textContent; atualizar(); } }));
  ["wheel", "touchstart", "keydown"].forEach(e => addEventListener(e, () => clicado = null, { passive: true }));
  addEventListener("scroll", atualizar, { passive: true });
  atualizar();
} else {
  marcar(location.pathname.includes("/blog/") ? "Blog" : "Projetos");
}

// brinquedos dos posts do blog (sem JavaScript, os formulários ficam escondidos)
const brinquedo = (seletor, calcular) => {
  const f = document.querySelector(seletor);
  if (!f) return;
  f.hidden = false;
  f.addEventListener("input", () => calcular(f));
  f.addEventListener("submit", e => e.preventDefault());
  calcular(f);
};
const numero = n => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const reais = centavos => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
brinquedo("[data-imc]", f => {
  const peso = +f.peso.value, altura = +f.altura.value.replace(",", ".");
  f.querySelector("output").textContent = peso > 0 && altura >= 1 && altura <= 2.5 ? numero(peso / altura ** 2) : "confira os números";
});
brinquedo("[data-parcelas]", f => {
  const total = Math.round(f.valor.value * 100), n = +f.vezes.value, pct = +f.parte.value;
  const [mensagem, resposta] = f.querySelectorAll(".balao");
  if (!(total >= 100)) { mensagem.textContent = "Ana: …"; resposta.textContent = "Juntô: me diga um valor."; return; }
  const dele = Math.round(total * pct / 100);
  // quando a divisão não é exata, os centavos que sobram vão nas primeiras parcelas
  const parcela = v => n === 1 ? reais(v) : `${n}x de ${v % n ? "cerca de " : ""}${reais(Math.floor(v / n))}`;
  mensagem.textContent = `Ana: cartao ${f.valor.value.replace(".", ",")}${n > 1 ? ` ${n}x` : ""} bruno ${pct}%`;
  resposta.textContent = `Juntô: ✅ Cartão: ${parcela(total)}. 🤝 A receber de Bruno: ${parcela(dele)}.`;
});

const letra = document.querySelector("[data-letra]");
if (letra) {
  const versos = [...letra.querySelectorAll("span")], total = letra.querySelector("small");
  const contar = () => {
    const n = versos.filter(v => v.dataset.cor).length;
    total.textContent = n ? `${n} de ${versos.length} versos no seu livro de marcações.` : "Nenhum verso marcado ainda.";
  };
  versos.forEach(v => {
    v.tabIndex = 0;
    v.setAttribute("role", "button");
    const pintar = () => {
      const cor = (+v.dataset.cor || 0) + 1;
      if (cor > 3) delete v.dataset.cor; else v.dataset.cor = cor;
      v.setAttribute("aria-pressed", !!v.dataset.cor);
      contar();
    };
    v.addEventListener("click", pintar);
    v.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pintar(); } });
  });
  total.hidden = false;
  contar();
}

brinquedo("[data-roteiro]", f => {
  f.querySelector(".balao").textContent = `Olá, ${f.contato.value.trim() || "[nome]"}. Aqui é ${f.quem.value.trim() || "[responsável]"}. Estamos atualizando nosso atendimento e gostaríamos de ouvir como foi sua experiência conosco.`;
});
brinquedo("[data-fontes]", f => {
  f.querySelector("output").textContent = reais([...f.querySelectorAll(":checked")].reduce((soma, c) => soma + +c.value, 0));
});
const disco = document.querySelector("[data-faixas]");
if (disco) {
  const caixas = [...disco.querySelectorAll("input")], barra = disco.querySelector("progress"), texto = disco.querySelector("small");
  const contar = () => {
    const lidas = caixas.filter(c => c.checked).length, faltam = caixas.length - lidas;
    barra.value = lidas;
    texto.textContent = faltam ? `${lidas} de ${caixas.length} lidas · faltam ${faltam}` : "Capítulo lido ✓";
  };
  disco.addEventListener("change", contar);
  barra.hidden = texto.hidden = false;
  contar();
}

brinquedo("[data-divisao]", f => {
  const [ana, bruno, contas] = ["ana", "bruno", "contas"].map(n => Math.max(0, Math.round(f.elements[n].value * 100)));
  const linha = parteAna => [["Ana", ana, parteAna], ["Bruno", bruno, contas - parteAna]]
    .map(([nome, renda, paga]) => `${nome} paga ${reais(paga)} e ${renda >= paga ? `sobra ${reais(renda - paga)}` : `faltam ${reais(paga - renda)}`}`).join(" · ");
  f.elements.meio.textContent = linha(Math.round(contas / 2));
  f.elements.prop.textContent = ana + bruno ? linha(Math.round(contas * ana / (ana + bruno))) : "informe as rendas";
});

const sorteio = document.querySelector("[data-sorteio]");
if (sorteio) {
  let ultima;
  sorteio.hidden = false;
  sorteio.addEventListener("submit", e => {
    e.preventDefault();
    const opcoes = [...new Set(sorteio.elements.opcoes.value.split(",").map(o => o.trim()).filter(Boolean))];
    const saida = sorteio.querySelector("output");
    if (opcoes.length < 2) return void (saida.textContent = "Escreva ao menos duas opções.");
    const pote = opcoes.length > 2 ? opcoes.filter(o => o !== ultima) : opcoes;
    ultima = pote[Math.floor(Math.random() * pote.length)];
    saida.textContent = ultima;
  });
}

brinquedo("[data-pilha]", f => {
  const [livros, paginas, porDia] = ["livros", "paginas", "dia"].map(n => Math.max(1, Math.round(f.elements[n].value) || 1));
  const dias = Math.ceil(livros * paginas / porDia);
  f.querySelector("output").textContent = dias < 60 ? `${dias} ${dias === 1 ? "dia" : "dias"}` : dias < 730 ? `${numero(dias / 30.4)} meses` : `${numero(dias / 365)} anos`;
});
