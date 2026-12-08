// Contas do Instagram. A DMCN recebe todos os posts; cada sistema recebe também os seus.
// "usuario" é o @ da conta (sem o @): enquanto estiver vazio, ela fica em modo de teste.
// O token de cada uma vai no .env, com o nome indicado em "token".
import { posts } from "./posts.mjs";

export const contas = [
  { id: "dmcntech", nome: "DMCN Tech", usuario: "dmcntech", token: "IG_TOKEN" },
  { id: "nostos", nome: "Nostos", usuario: "", token: "IG_TOKEN_NOSTOS" },
  { id: "senzu-nutri", nome: "Senzu Nutri", usuario: "", token: "IG_TOKEN_SENZU_NUTRI" },
  { id: "bardoria", nome: "Bardoria", usuario: "", token: "IG_TOKEN_BARDORIA" },
  { id: "junto", nome: "Juntô", usuario: "", token: "IG_TOKEN_JUNTO" },
  { id: "dado-da-fome", nome: "Dado da Fome", usuario: "", token: "IG_TOKEN_DADO_DA_FOME" },
  { id: "biblioteca", nome: "Biblioteca", usuario: "", token: "IG_TOKEN_BIBLIOTECA" },
];

const marca = c => c.id === "dmcntech";
export const contaDe = id => contas.find(c => c.id === id);
export const postsDa = c => posts.filter(p => marca(c) || p.projeto === c.id);
// onde ficam o item na fila e as imagens (o rodapé muda de uma conta para outra)
export const chave = (c, slug) => marca(c) ? slug : `${c.id}/${slug}`;
export const pastaDe = (c, slug) => marca(c) ? slug : `${slug}/sistema`;
