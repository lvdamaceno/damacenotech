const zoom = document.querySelector(".zoom"), grande = zoom.querySelector("img");
document.querySelectorAll(".janela img, .tela img").forEach(img => {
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
  trilho.addEventListener("scroll", () => botoes.forEach((b, i) => b.setAttribute("aria-current", i === atual())), { passive: true });
  // passa sozinho; para com o mouse ou o foco em cima, com a imagem ampliada e depois de um toque
  let tocou = false;
  carrossel.addEventListener("pointerdown", () => tocou = true);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setInterval(() => {
    if (!tocou && !zoom.open && !carrossel.matches(":hover, :focus-within")) ir((atual() + 1) % botoes.length);
  }, 5000);
}

// filtros da vitrine (sem JavaScript, ficam escondidos e todos os cartões aparecem)
const filtros = document.querySelector(".filtros");
if (filtros) {
  filtros.hidden = false;
  filtros.addEventListener("click", e => {
    const escolhido = e.target.closest("button");
    if (!escolhido) return;
    filtros.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b === escolhido));
    document.querySelectorAll(".cartao").forEach(c => c.hidden = !!escolhido.dataset.para && c.dataset.para !== escolhido.dataset.para);
  });
}
