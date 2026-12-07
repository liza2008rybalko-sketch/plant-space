const form = document.querySelector(".form-main");
const message = document.getElementById("form-message");
const emailInput = document.getElementById("email");
const emailError = document.getElementById("email-error");
const nameInput = document.getElementById("name");
const passwordInput = document.getElementById("password");
const password2Input = document.getElementById("password2");
const agreeInput = document.getElementById("agree");
const levelSelect = document.getElementById("level");
const tipButton = document.getElementById("tip-button");
const tipText = document.getElementById("tip-text");

function isValidEmail(value) {
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return pattern.test(value);
}

function checkEmail() {
  const value = emailInput.value.trim();
  if (isValidEmail(value)) {
    emailError.textContent = "";
    return true;
  }
  emailError.textContent = "Введіть email у форматі name@example.com";
  return false;
}

emailInput.addEventListener("blur", checkEmail);

// Список зареєстрованих користувачів, заздалегідь заданий у скрипті
const registeredUsers = [
  { name: "Олена", email: "olena@example.com" },
  { name: "Андрій", email: "andrii@example.com" }
];

function isEmailTaken(email) {
  for (const user of registeredUsers) {
    if (user.email === email) {
      return true;
    }
  }
  return false;
}

function showMessage(text, type) {
  message.textContent = text;
  message.className = type;
}

function handleSubmit(event) {
  event.preventDefault();

  const name = nameInput.value.trim();
  const email = emailInput.value.trim().toLowerCase();

  if (name.length < 2) {
    showMessage("Ім'я має містити щонайменше 2 символи.", "error");
    return;
  }
  if (!checkEmail()) {
    showMessage("Виправте email: він має бути у форматі name@example.com.", "error");
    return;
  }
  if (passwordInput.value.length < 8) {
    showMessage("Пароль має містити щонайменше 8 символів.", "error");
    return;
  }
  if (passwordInput.value !== password2Input.value) {
    showMessage("Паролі не збігаються.", "error");
    return;
  }
  if (!agreeInput.checked) {
    showMessage("Потрібно погодитися з правилами спільноти.", "error");
    return;
  }
  if (isEmailTaken(email)) {
    showMessage("Користувач з таким email уже зареєстрований.", "error");
    return;
  }

  registeredUsers.push({ name: name, email: email });
  showMessage("Вітаємо, " + name + "! Акаунт створено.", "success");
  form.reset();
}

form.addEventListener("submit", handleSubmit);


function showBeginnerTip() {
  tipText.textContent = "Почніть із невибагливих рослин: сансевієрії, кактуса чи алое. Поливайте, лише коли ґрунт підсох.";
}

function showMediumTip() {
  tipText.textContent = "Спробуйте монстеру або фікус: вони люблять яскраве розсіяне світло й регулярний полив.";
}

function showProTip() {
  tipText.textContent = "Час для вибагливих красунь: орхідеї потребують вологості, світла й уважності.";
}

const tipHandlers = {
  beginner: showBeginnerTip,
  medium: showMediumTip,
  pro: showProTip
};

let currentTipHandler = tipHandlers[levelSelect.value];
tipButton.addEventListener("click", currentTipHandler);

function changeTipHandler() {
  tipButton.removeEventListener("click", currentTipHandler);
  currentTipHandler = tipHandlers[levelSelect.value];
  tipButton.addEventListener("click", currentTipHandler);
  tipText.textContent = "";
}

levelSelect.addEventListener("change", changeTipHandler);