const backendConfigKey = "teens-in-topia-supabase";
const accountStatus = document.querySelector("#account-status");
const accountForm = document.querySelector("#account-form");
const backendForm = document.querySelector("#backend-form");
const backendSettings = document.querySelector("#backend-settings");
const wishlistMessage = document.querySelector("#wishlist-message");
const wishlistFilters = document.querySelector("#wishlist-filters");
const wishlistSearch = document.querySelector("#wishlist-search");
const wishlistMember = document.querySelector("#wishlist-member");
const wishlistAlbum = document.querySelector("#wishlist-album");
const wishlistType = document.querySelector("#wishlist-type");
const wishlistSort = document.querySelector("#wishlist-sort");
const wishlistGrid = document.querySelector("#wishlist-grid");
const detailWishlistButton = document.querySelector("#detail-wishlist-button");

let wishlistClient = null;
let authSubscription = null;
let wishlistUser = null;
let wishlistIds = new Set();
let wishlistReady = false;
let wishlistBusy = false;
let wishlistRequest = 0;
let selectedPhotocardId = null;
const wishlistChannel = "BroadcastChannel" in window ? new BroadcastChannel("teens-in-topia-wishlist") : null;

for (const member of members) addFilterOption(wishlistMember, member.id, member.name);
for (const [select, key] of [[wishlistAlbum, "album"], [wishlistType, "type"]]) {
  for (const value of [...new Set(photocards.map((card) => card[key]))].sort()) {
    addFilterOption(select, value, value);
  }
}

function showWishlistMessage(message) {
  wishlistMessage.textContent = message;
  wishlistMessage.hidden = false;
  const detailMessage = document.querySelector("#detail-wishlist-message");
  detailMessage.textContent = message;
  detailMessage.hidden = false;
}

function clearWishlistMessage() {
  wishlistMessage.hidden = true;
  wishlistMessage.textContent = "";
  const detailMessage = document.querySelector("#detail-wishlist-message");
  detailMessage.hidden = true;
  detailMessage.textContent = "";
}

function validateBackendConfig(url, key) {
  let projectUrl;
  try {
    projectUrl = new URL(url);
  } catch (error) {
    throw new Error("Enter a valid Supabase project URL.");
  }
  if (projectUrl.protocol !== "https:" || !projectUrl.hostname.endsWith(".supabase.co") ||
      projectUrl.username || projectUrl.password || projectUrl.port ||
      (projectUrl.pathname !== "/" && projectUrl.pathname !== "") || projectUrl.search || projectUrl.hash) {
    throw new Error("Use an HTTPS Supabase project URL, such as https://your-project.supabase.co.");
  }
  if (!key.startsWith("sb_publishable_")) {
    let role;
    try {
      const payload = key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      role = JSON.parse(atob(payload)).role;
    } catch (error) {
      throw new Error("Enter a public publishable or legacy anon key, not a secret key.");
    }
    if (role !== "anon") throw new Error("Only public publishable or legacy anon keys may be used here.");
  }
  return { url: projectUrl.origin, key };
}

function renderWishlist() {
  const ready = Boolean(wishlistUser && wishlistReady);
  const wanted = photocards.filter((card) => wishlistIds.has(card.id));
  const total = ready ? wishlistIds.size : "—";
  document.querySelector("#wishlist-total").textContent = total;
  document.querySelector("#profile-wishlist-count").textContent = total;
  document.querySelector("#home-wishlist-count").textContent = total;
  document.querySelector("#wishlist-members").textContent = ready ? new Set(wanted.map((card) => card.member)).size : "—";
  document.querySelector("#wishlist-albums").textContent = ready ? new Set(wanted.map((card) => card.album)).size : "—";
  document.querySelector("#home-wishlist-summary").textContent = ready
    ? `${wishlistIds.size} ${wishlistIds.size === 1 ? "photocard" : "photocards"} on your wishlist.`
    : (wishlistUser ? "Your wishlist is unavailable." : "Sign in to see your wishlist.");

  const query = wishlistSearch.value.trim().toLocaleLowerCase();
  const filtered = ready ? wanted.filter((card) => {
    const member = members.find((item) => item.id === card.member);
    const searchable = [card.title, card.id, member.name, card.album, card.era, card.type].join(" ").toLocaleLowerCase();
    return searchable.includes(query) &&
      (!wishlistMember.value || card.member === wishlistMember.value) &&
      (!wishlistAlbum.value || card.album === wishlistAlbum.value) &&
      (!wishlistType.value || card.type === wishlistType.value);
  }) : [];
  filtered.sort((a, b) => {
    if (wishlistSort.value === "number-desc") return b.id.localeCompare(a.id);
    if (wishlistSort.value === "album") return a.album.localeCompare(b.album) || a.id.localeCompare(b.id);
    return a.id.localeCompare(b.id);
  });

  const filterCount = [query, wishlistMember.value, wishlistAlbum.value, wishlistType.value].filter(Boolean).length;
  document.querySelector("#wishlist-filter-count").textContent = `${filterCount} ${filterCount === 1 ? "filter" : "filters"} applied`;
  document.querySelector("#wishlist-results-count").textContent = ready
    ? `Showing ${filtered.length} ${filtered.length === 1 ? "photocard" : "photocards"}`
    : "Wishlist unavailable";
  const empty = document.querySelector("#wishlist-empty");
  empty.hidden = filtered.length > 0;
  document.querySelector("#wishlist-empty-text").textContent = !wishlistUser
    ? "Sign in to see your wishlist."
    : (!wishlistReady ? "Your wishlist could not be loaded yet." : (wanted.length ? "No cards match your filters." : "Your wishlist is empty."));

  wishlistGrid.replaceChildren();
  for (const card of filtered) {
    const member = members.find((item) => item.id === card.member);
    const item = document.createElement("article");
    item.className = "wishlist-item";
    const view = document.createElement("button");
    view.type = "button";
    view.className = "photocard-item";
    const image = document.createElement("img");
    image.src = card.image;
    image.alt = "";
    const name = document.createElement("span");
    name.className = "photocard-member";
    name.textContent = member.name;
    const details = document.createElement("span");
    details.className = "photocard-meta";
    details.textContent = `${card.album} · ${card.title}`;
    view.append(image, name, details);
    view.addEventListener("click", () => showPhotocard(card));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "wishlist-remove";
    remove.textContent = "Remove from wishlist";
    remove.setAttribute("aria-label", `Remove ${card.title} from wishlist`);
    remove.disabled = wishlistBusy;
    remove.addEventListener("click", () => changeWishlist(card.id, false));
    item.append(view, remove);
    wishlistGrid.append(item);
  }

  detailWishlistButton.disabled = !ready || wishlistBusy || !selectedPhotocardId;
  document.querySelector("#refresh-wishlist").disabled = wishlistBusy;
  detailWishlistButton.textContent = !wishlistUser ? "Sign in to add to wishlist"
    : (!wishlistReady ? "Wishlist unavailable" : (wishlistIds.has(selectedPhotocardId) ? "Remove from wishlist ♡" : "Add to wishlist ♡"));
  document.querySelector("#detail-account-link").hidden = Boolean(wishlistUser);
}

async function refreshWishlist() {
  if (!wishlistClient || !wishlistUser || wishlistBusy) return;
  const client = wishlistClient;
  const userId = wishlistUser.id;
  const request = ++wishlistRequest;
  let result;
  try {
    result = await client.from("wishlist_entries").select("card_id").eq("user_id", userId);
  } catch (error) {
    if (client === wishlistClient && userId === wishlistUser?.id && request === wishlistRequest) {
      wishlistReady = false;
      showWishlistMessage("Could not load your wishlist. Check your connection and try again.");
      renderWishlist();
    }
    return;
  }
  if (client !== wishlistClient || userId !== wishlistUser?.id || request !== wishlistRequest) return;
  const { data, error } = result;
  if (error) {
    wishlistReady = false;
    showWishlistMessage(`Could not load your wishlist: ${error.message}`);
  } else {
    wishlistIds = new Set(data.map((row) => row.card_id));
    wishlistReady = true;
    clearWishlistMessage();
    if (data.some((row) => !photocards.some((card) => card.id === row.card_id))) {
      showWishlistMessage("Some saved cards are not in this version of the catalog.");
    }
  }
  renderWishlist();
}

function applyWishlistSession(session) {
  wishlistRequest += 1;
  wishlistUser = session?.user || null;
  wishlistIds = new Set();
  wishlistReady = false;
  document.querySelector("#sign-out").hidden = !wishlistUser;
  document.querySelector("#refresh-wishlist").hidden = !wishlistUser;
  accountForm.hidden = Boolean(wishlistUser);
  accountStatus.textContent = wishlistUser ? `Signed in as ${wishlistUser.email}.` : "Sign in to save your wishlist to your account.";
  clearWishlistMessage();
  renderWishlist();
  if (wishlistUser) refreshWishlist();
}

async function connectWishlist(config) {
  if (!window.supabase) {
    accountStatus.textContent = "The account service could not be loaded.";
    showWishlistMessage("Could not load the Supabase client. Check your connection and reload the page.");
    return;
  }
  if (authSubscription) authSubscription.unsubscribe();
  wishlistRequest += 1;
  wishlistUser = null;
  wishlistIds = new Set();
  wishlistReady = false;
  accountForm.hidden = true;
  document.querySelector("#sign-out").hidden = true;
  document.querySelector("#refresh-wishlist").hidden = true;
  accountStatus.textContent = "Connecting to your account…";
  renderWishlist();
  try {
    const client = window.supabase.createClient(config.url, config.key);
    wishlistClient = client;
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      setTimeout(() => {
        if (client === wishlistClient) applyWishlistSession(session);
      }, 0);
    });
    authSubscription = data.subscription;
    const result = await client.auth.getSession();
    if (client !== wishlistClient) return;
    if (result.error) {
      accountStatus.textContent = "Could not load your account.";
      showWishlistMessage(`Could not load your account: ${result.error.message}`);
    } else {
      applyWishlistSession(result.data.session);
    }
  } catch (error) {
    accountStatus.textContent = "Could not load your account.";
    showWishlistMessage("Could not connect to your account. Check your settings and connection.");
  }
}

async function changeWishlist(cardId, add) {
  if (!wishlistClient || !wishlistUser || !wishlistReady || wishlistBusy) return;
  const client = wishlistClient;
  const userId = wishlistUser.id;
  wishlistBusy = true;
  wishlistRequest += 1;
  renderWishlist();
  try {
    const operation = add
      ? client.from("wishlist_entries").insert({ user_id: userId, card_id: cardId })
      : client.from("wishlist_entries").delete().eq("user_id", userId).eq("card_id", cardId);
    const { data, error } = await operation.select("card_id");
    if (client !== wishlistClient || userId !== wishlistUser?.id) return;
    if (error) {
      showWishlistMessage(`Could not update your wishlist: ${error.message}`);
      return;
    }
    if (data.length !== 1) {
      showWishlistMessage("The wishlist change was not confirmed. Please refresh and try again.");
      return;
    }
    if (add) wishlistIds.add(cardId);
    else wishlistIds.delete(cardId);
    clearWishlistMessage();
    if (wishlistChannel) wishlistChannel.postMessage({ userId });
  } catch (error) {
    if (client === wishlistClient && userId === wishlistUser?.id) {
      showWishlistMessage("Could not update your wishlist. Check your connection and try again.");
    }
  } finally {
    wishlistBusy = false;
    renderWishlist();
  }
}

backendForm.addEventListener("submit", (event) => {
  event.preventDefault();
  try {
    const config = validateBackendConfig(document.querySelector("#backend-url").value.trim(), document.querySelector("#backend-key").value.trim());
    localStorage.setItem(backendConfigKey, JSON.stringify(config));
    backendSettings.open = false;
    clearWishlistMessage();
    connectWishlist(config);
  } catch (error) {
    showWishlistMessage(error.message || "Could not save your connection settings in this browser.");
  }
});

async function authenticateWishlist(signUp) {
  if (!wishlistClient || !accountForm.reportValidity()) return;
  const client = wishlistClient;
  const email = document.querySelector("#account-email").value.trim();
  const password = document.querySelector("#account-password").value;
  const buttons = accountForm.querySelectorAll("button");
  for (const button of buttons) button.disabled = true;
  try {
    const options = location.protocol === "https:" || location.protocol === "http:"
      ? { emailRedirectTo: `${location.origin}${location.pathname}` } : {};
    const result = signUp
      ? await client.auth.signUp({ email, password, options })
      : await client.auth.signInWithPassword({ email, password });
    if (client !== wishlistClient) return;
    if (result.error) {
      showWishlistMessage(`Could not ${signUp ? "create your account" : "sign in"}: ${result.error.message}`);
    } else {
      document.querySelector("#account-password").value = "";
      clearWishlistMessage();
      if (signUp && !result.data.session) accountStatus.textContent = "Check your email to confirm your account, then sign in.";
    }
  } catch (error) {
    if (client === wishlistClient) showWishlistMessage("Could not connect to your account. Check your connection and try again.");
  } finally {
    for (const button of buttons) button.disabled = false;
  }
}

accountForm.addEventListener("submit", (event) => {
  event.preventDefault();
  authenticateWishlist(false);
});
document.querySelector("#sign-up").addEventListener("click", () => authenticateWishlist(true));

document.querySelector("#sign-out").addEventListener("click", async () => {
  const client = wishlistClient;
  if (!client) return;
  try {
    const { error } = await client.auth.signOut();
    if (client === wishlistClient && error) showWishlistMessage(`Could not sign out: ${error.message}`);
  } catch (error) {
    if (client === wishlistClient) showWishlistMessage("Could not sign out. Check your connection and try again.");
  }
});
document.querySelector("#refresh-wishlist").addEventListener("click", refreshWishlist);

wishlistFilters.addEventListener("input", renderWishlist);
wishlistFilters.addEventListener("change", renderWishlist);
wishlistFilters.addEventListener("submit", (event) => event.preventDefault());
wishlistFilters.addEventListener("reset", (event) => {
  event.preventDefault();
  wishlistSearch.value = "";
  for (const select of [wishlistMember, wishlistAlbum, wishlistType]) select.value = "";
  renderWishlist();
});
wishlistSort.addEventListener("change", renderWishlist);
document.addEventListener("photocard-selected", (event) => {
  selectedPhotocardId = event.detail;
  renderWishlist();
});
detailWishlistButton.addEventListener("click", () => changeWishlist(selectedPhotocardId, !wishlistIds.has(selectedPhotocardId)));
document.querySelector("#detail-account-link").addEventListener("click", () => photocardDialog.close());
if (wishlistChannel) {
  wishlistChannel.addEventListener("message", (event) => {
    if (wishlistUser && event.data?.userId === wishlistUser.id) refreshWishlist();
  });
}
window.addEventListener("focus", () => {
  if (wishlistUser && !wishlistBusy) refreshWishlist();
});

try {
  const siteConfig = window.TNT_SUPABASE_CONFIG;
  const storedConfig = localStorage.getItem(backendConfigKey);
  if (siteConfig && (siteConfig.url || siteConfig.key)) {
    const config = validateBackendConfig(siteConfig.url.trim(), siteConfig.key.trim());
    backendSettings.hidden = true;
    connectWishlist(config);
  } else if (storedConfig) {
    const saved = JSON.parse(storedConfig);
    const config = validateBackendConfig(saved.url, saved.key);
    document.querySelector("#backend-url").value = config.url;
    document.querySelector("#backend-key").value = config.key;
    connectWishlist(config);
  } else {
    accountStatus.textContent = "Connect a Supabase project to use account wishlists.";
    backendSettings.open = true;
  }
} catch (error) {
  accountStatus.textContent = "Supabase connection settings are unavailable.";
  backendSettings.open = true;
  showWishlistMessage(error.message || "Could not read the connection settings in this browser.");
}
renderWishlist();
