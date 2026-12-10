async function loadMoreComments(list, button, status) {
  const offset = list.children.length;
  button.disabled = true;
  status.textContent = "Завантажуємо коментарі…";
  try {
    const response = await fetch("/api/comments/html?offset=" + offset + "&limit=3");
    if (!response.ok) {
      throw new Error("сервер повернув помилку " + response.status);
    }
    const html = await response.text();
    list.insertAdjacentHTML("beforeend", html);
    status.textContent = "";
    if (response.headers.get("X-Has-More") !== "yes") {
      button.remove();
      status.textContent = "Це всі коментарі.";
    }
  } catch (error) {
    status.textContent = "Не вдалося завантажити: " + error.message;
  } finally {
    button.disabled = false;
  }
}

function initMoreComments() {
  const button = document.getElementById("more-comments");
  const status = document.getElementById("more-status");
  const list = document.querySelector("ul.comments");
  if (!button || !status || !list) {
    return;
  }
  button.addEventListener("click", () => loadMoreComments(list, button, status));
}

initMoreComments();