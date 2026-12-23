const members = [
  { id: "ma-jiaqi", name: "Ma Jiaqi", initials: "MJ" },
  { id: "ding-chengxin", name: "Ding Chengxin", initials: "DC" },
  { id: "song-yaxuan", name: "Song Yaxuan", initials: "SY" },
  { id: "liu-yaowen", name: "Liu Yaowen", initials: "LY" },
  { id: "zhang-zhenyuan", name: "Zhang Zhenyuan", initials: "ZZ" },
  { id: "yan-haoxiang", name: "Yan Haoxiang", initials: "YH" },
  { id: "he-junlin", name: "He Junlin", initials: "HJ" }
];

const storageKey = "photocard-club-biases";
const gallery = document.querySelector("#bias-gallery");
const dialog = document.querySelector("#bias-dialog");
const form = document.querySelector("#bias-form");
const options = document.querySelector("#member-options");
const storageMessage = document.querySelector("#storage-message");

function showStorageError() {
  storageMessage.textContent = "Your biases are available for this visit, but couldn’t be saved in this browser.";
  storageMessage.hidden = false;
}

function loadBiases() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
    if (!Array.isArray(saved)) throw new Error("Invalid saved biases");
    return members.filter((member) => saved.includes(member.id)).map((member) => member.id);
  } catch (error) {
    showStorageError();
    return [];
  }
}

let selectedBiases = loadBiases();

function openSelector() {
  for (const input of options.querySelectorAll("input")) {
    input.checked = selectedBiases.includes(input.value);
  }
  dialog.showModal();
}

function renderGallery() {
  gallery.replaceChildren();

  for (const member of members.filter((item) => selectedBiases.includes(item.id))) {
    const card = document.createElement("div");
    card.className = "bias-card selected-card";
    const corner = document.createElement("span");
    corner.className = "card-corner";
    corner.setAttribute("aria-hidden", "true");
    corner.textContent = "✦";
    const monogram = document.createElement("span");
    monogram.className = "member-monogram";
    monogram.setAttribute("aria-hidden", "true");
    monogram.textContent = member.initials;
    const name = document.createElement("span");
    name.className = "member-name";
    name.textContent = member.name;
    const group = document.createElement("span");
    group.className = "member-group";
    group.textContent = "TNT";
    card.append(corner, monogram, name, group);
    gallery.append(card);
  }

  const emptySlots = Math.max(3 - selectedBiases.length, selectedBiases.length < members.length ? 1 : 0);
  for (let i = 0; i < emptySlots; i += 1) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "bias-card empty-card";
    button.setAttribute("aria-label", "Choose your biases");
    const corner = document.createElement("span");
    corner.className = "card-corner";
    corner.setAttribute("aria-hidden", "true");
    corner.textContent = "✦";
    const plus = document.createElement("span");
    plus.className = "plus";
    plus.setAttribute("aria-hidden", "true");
    plus.textContent = "+";
    const label = document.createElement("span");
    label.className = "add-label";
    label.textContent = "Add a bias";
    button.append(corner, plus, label);
    button.addEventListener("click", openSelector);
    gallery.append(button);
  }

  if (selectedBiases.length === members.length) {
    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "bias-card empty-card";
    edit.textContent = "Edit my biases";
    edit.addEventListener("click", openSelector);
    gallery.append(edit);
  }
}

for (const member of members) {
  const label = document.createElement("label");
  label.className = "member-option";
  const input = document.createElement("input");
  input.type = "checkbox";
  input.name = "bias";
  input.value = member.id;
  const name = document.createElement("span");
  name.textContent = member.name;
  label.append(input, name);
  options.append(label);
}

document.querySelector("#close-dialog").addEventListener("click", () => dialog.close());
document.querySelector("#cancel-dialog").addEventListener("click", () => dialog.close());
dialog.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.preventDefault();
    dialog.close();
  }
});
form.addEventListener("submit", (event) => {
  event.preventDefault();
  selectedBiases = Array.from(options.querySelectorAll("input:checked"), (input) => input.value);
  try {
    localStorage.setItem(storageKey, JSON.stringify(selectedBiases));
    storageMessage.hidden = true;
  } catch (error) {
    showStorageError();
  }
  dialog.close();
  renderGallery();
  gallery.querySelector("button")?.focus();
});

renderGallery();