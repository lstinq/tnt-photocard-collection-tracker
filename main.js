const members = [
  { id: "ma-jiaqi", name: "Ma Jiaqi", image: "images/mjq.JPG" },
  { id: "ding-chengxin", name: "Ding Chengxin", image: "images/dcx.JPG" },
  { id: "song-yaxuan", name: "Song Yaxuan", image: "images/syx.JPG" },
  { id: "liu-yaowen", name: "Liu Yaowen", image: "images/lyw.JPG" },
  { id: "zhang-zhenyuan", name: "Zhang Zhenyuan", image: "images/zzy.JPG" },
  { id: "yan-haoxiang", name: "Yan Haoxiang", image: "images/yhx.JPG" },
  { id: "he-junlin", name: "He Junlin", image: "images/hjl.JPG" }
];

const storageKey = "photocard-club-biases";
const gallery = document.querySelector("#bias-gallery");
const dialog = document.querySelector("#bias-dialog");
const form = document.querySelector("#bias-form");
const options = document.querySelector("#member-options");
const storageMessage = document.querySelector("#storage-message");

function showStorageError() {
  storageMessage.textContent = "Some saved data could not be read or saved. Changes may only be available for this visit.";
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
    const portrait = document.createElement("img");
    portrait.className = "member-portrait";
    portrait.src = member.image;
    portrait.alt = "";
    const name = document.createElement("span");
    name.className = "member-name";
    name.textContent = member.name;
    const group = document.createElement("span");
    group.className = "member-group";
    group.textContent = "TNT";
    card.append(corner, portrait, name, group);
    gallery.append(card);
  }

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

for (const member of members) {
  const label = document.createElement("label");
  label.className = "member-option";
  const input = document.createElement("input");
  input.type = "checkbox";
  input.name = "bias";
  input.value = member.id;
  const optionContent = document.createElement("span");
  optionContent.className = "member-option-content";
  const portrait = document.createElement("img");
  portrait.src = member.image;
  portrait.alt = "";
  const name = document.createElement("span");
  name.className = "option-name";
  name.textContent = member.name;
  optionContent.append(portrait, name);
  label.append(input, optionContent);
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
  } catch (error) {
    showStorageError();
  }
  dialog.close();
  renderGallery();
  gallery.querySelector("button")?.focus();
});

renderGallery();

const profileKey = "teens-in-topia-profile";
const visibilityKey = "teens-in-topia-visibility";
const defaultProfile = {
  displayName: "Name",
  username: "yourusername",
  bio: "Welcome to your collector’s corner ♡",
  picture: ""
};
const profileDialog = document.querySelector("#profile-dialog");
const profileForm = document.querySelector("#profile-form");
const profileError = document.querySelector("#profile-error");
const pictureInput = document.querySelector("#picture");
const removePicture = document.querySelector("#remove-picture");
let profileEditVersion = 0;

function loadProfile() {
  try {
    const saved = JSON.parse(localStorage.getItem(profileKey) || "null");
    if (saved === null) return { ...defaultProfile };
    if (typeof saved !== "object" || Array.isArray(saved) ||
        typeof saved.displayName !== "string" || typeof saved.username !== "string" ||
        typeof saved.bio !== "string" || typeof saved.picture !== "string") {
      throw new Error("Invalid saved profile");
    }
    return saved;
  } catch (error) {
    showStorageError();
    return { ...defaultProfile };
  }
}

let profile = loadProfile();

function renderProfile() {
  document.querySelector("#profile-title").textContent = profile.displayName;
  document.querySelector(".username").textContent = `@${profile.username}`;
  document.querySelector("#profile-bio").textContent = profile.bio;
  const image = document.querySelector("#profile-image");
  const placeholder = document.querySelector("#avatar-placeholder");
  image.hidden = !profile.picture;
  placeholder.hidden = Boolean(profile.picture);
  if (profile.picture) image.src = profile.picture;
  else image.removeAttribute("src");
  document.querySelector(".avatar").setAttribute("aria-label", profile.picture ? "Profile picture" : "Empty profile picture");
}

function saveLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    showStorageError();
  }
}

function readPicture(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(reader.result));
    reader.addEventListener("error", () => reject(new Error("The picture could not be read. Please try another image.")));
    reader.readAsDataURL(file);
  });
}

document.querySelector("#edit-profile").addEventListener("click", () => {
  profileEditVersion += 1;
  profileForm.elements.displayName.value = profile.displayName;
  profileForm.elements.username.value = profile.username;
  profileForm.elements.bio.value = profile.bio;
  pictureInput.value = "";
  removePicture.checked = false;
  profileError.hidden = true;
  profileDialog.showModal();
});
document.querySelector("#close-profile-dialog").addEventListener("click", () => profileDialog.close());
document.querySelector("#cancel-profile-dialog").addEventListener("click", () => profileDialog.close());
profileDialog.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.preventDefault();
    profileDialog.close();
  }
});
profileForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const displayName = profileForm.elements.displayName.value.trim();
  const username = profileForm.elements.username.value.trim();
  const bio = profileForm.elements.bio.value.trim();
  const file = pictureInput.files[0];
  profileError.hidden = true;
  if (!displayName || !username) {
    profileError.textContent = "Please enter a display name and username.";
    profileError.hidden = false;
    return;
  }
  if (file && (!file.type.startsWith("image/") || file.size > 2 * 1024 * 1024)) {
    profileError.textContent = "Please choose an image no larger than 2 MB.";
    profileError.hidden = false;
    return;
  }
  if (file && removePicture.checked) {
    profileError.textContent = "Choose a new picture or remove the current one, not both.";
    profileError.hidden = false;
    return;
  }
  const saveButton = document.querySelector("#save-profile");
  const editVersion = profileEditVersion;
  saveButton.disabled = true;
  let picture = removePicture.checked ? "" : profile.picture;
  try {
    if (file) picture = await readPicture(file);
  } catch (error) {
    if (profileDialog.open && profileEditVersion === editVersion) {
      profileError.textContent = "The picture could not be read. Please try another image.";
      profileError.hidden = false;
    }
    return;
  } finally {
    saveButton.disabled = false;
  }
  if (!profileDialog.open || profileEditVersion !== editVersion) return;
  profile = { displayName, username, bio, picture };
  saveLocal(profileKey, profile);
  renderProfile();
  profileDialog.close();
});

function loadVisibility() {
  try {
    const saved = JSON.parse(localStorage.getItem(visibilityKey) || '"private"');
    if (saved !== "private" && saved !== "public") throw new Error("Invalid visibility preference");
    return saved;
  } catch (error) {
    showStorageError();
    return "private";
  }
}

const visibilityOptions = document.querySelectorAll('input[name="visibility"]');
const visibility = loadVisibility();
for (const input of visibilityOptions) {
  input.checked = input.value === visibility;
  input.addEventListener("change", () => saveLocal(visibilityKey, input.value));
}

function renderPage() {
  const currentPage = location.hash === "#home" ? "home" : "profile";
  document.querySelector("#home").hidden = currentPage !== "home";
  document.querySelector("#profile").hidden = currentPage !== "profile";
  for (const link of document.querySelectorAll(".nav-link")) {
    if (link.hash === `#${currentPage}`) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  document.title = `${currentPage === "home" ? "Home" : "My Profile"} | Teens in Topia`;
}

window.addEventListener("hashchange", renderPage);
renderProfile();
renderPage();