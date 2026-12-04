const header = document.querySelector("[data-header]");
const menuButton = document.querySelector("[data-menu-button]");
const form = document.querySelector(".contact-form");
const formNote = document.querySelector("[data-form-note]");

menuButton.addEventListener("click", () => {
  const isOpen = header.classList.toggle("menu-active");
  document.body.classList.toggle("menu-open", isOpen);
  menuButton.setAttribute("aria-expanded", String(isOpen));
  menuButton.setAttribute("aria-label", isOpen ? "Fechar menu" : "Abrir menu");
});

header.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
  header.classList.remove("menu-active");
  document.body.classList.remove("menu-open");
  menuButton.setAttribute("aria-expanded", "false");
}));

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const message = ["Olá, RLL Solutions. Gostaria de falar sobre um projeto.","",`Nome: ${data.get("nome") || ""}`,`Empresa: ${data.get("empresa") || ""}`,`Email: ${data.get("email") || ""}`,"",`Necessidade: ${data.get("mensagem") || ""}`].join("\n");
  formNote.textContent = "A abrir o WhatsApp com o seu pedido preparado.";
  window.location.href = `https://wa.me/351965695323?text=${encodeURIComponent(message)}`;
});

document.querySelector("[data-year]").textContent = new Date().getFullYear();
