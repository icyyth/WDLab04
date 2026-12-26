const DATA_URL = "data/recipes.json";
const KEY = "recipebox.recipes";
const $ = (selector) => document.querySelector(selector);
const grid = $("#grid"), form = $("#form"), stateBox = $("#state");
let recipes = [];          // một nguồn dữ liệu
let apiResults = [];
const filters = { keyword: "", category: "all", level: "all", sort: "newest", favorite: false };

/* ---------- Tiện ích ---------- */
function escapeHTML(text) {
  return String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}
function formatTime(minutes) {
  const h = Math.floor(minutes / 60), m = minutes % 60;
  if (!h) return `${m} phút`;
  return m ? `${h} giờ ${m} phút` : `${h} giờ`;
}

/* ---------- Render ---------- */
function createCard(r) {
  return `<article class="book-card" data-id="${r.id}">
    <h3>${escapeHTML(r.name)}</h3>
    <p>${escapeHTML(r.category)} · ${escapeHTML(r.cuisine)}</p>
    <p>${formatTime(r.time)} · ${escapeHTML(r.difficulty)} · ${r.ingredients.length} nguyên liệu</p>
    <div class="card-actions">
      <button data-action="favorite">${r.favorite ? "♥" : "♡"}</button>
      <button data-action="detail">Chi tiết</button>
      <button data-action="edit">Sửa</button>
      <button data-action="delete">Xóa</button>
    </div></article>`;
}
function getVisible() {
  const word = filters.keyword.trim().toLowerCase();
  const list = recipes.filter((r) =>
    (r.name.toLowerCase().includes(word) || r.ingredients.join(" ").toLowerCase().includes(word)) &&
    (filters.category === "all" || r.category === filters.category) &&
    (filters.level === "all" || r.difficulty === filters.level) &&
    (!filters.favorite || r.favorite));
  switch (filters.sort) {
    case "name": return list.sort((a, b) => a.name.localeCompare(b.name, "vi"));
    case "time": return list.sort((a, b) => a.time - b.time);
    default: return list.sort((a, b) => b.id - a.id);
  }
}
function renderList() {
  const list = getVisible();
  grid.innerHTML = list.map(createCard).join("");
  showState(list.length ? "" : "Không có món nào khớp điều kiện lọc.");
}
function renderStats() {
  const total = recipes.length;
  const average = total ? Math.round(recipes.reduce((sum, r) => sum + r.time, 0) / total) : 0;
  const items = [["Tổng số món", total], ["Yêu thích", recipes.filter((r) => r.favorite).length],
    ["Nấu ≤ 30 phút", recipes.filter((r) => r.time <= 30).length], ["Thời gian TB", formatTime(average)]];
  $("#stats").innerHTML = items.map(([label, value]) => `<div class="stat"><div><strong>${value}</strong><p>${label}</p></div></div>`).join("");
}
function refresh() {
  localStorage.setItem(KEY, JSON.stringify(recipes));
  renderStats();
  renderList();
}
function showState(message) {
  stateBox.textContent = message;
  stateBox.hidden = !message;
}

/* ---------- Fetch & lưu trữ ---------- */
async function loadRecipes() {
  grid.innerHTML = "";
  showState("Đang tải công thức…");
  try {
    const res = await fetch(DATA_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    recipes = await res.json();
    refresh();
  } catch (error) {
    showState(`Không tải được dữ liệu (${error.message}). `);
    const retry = document.createElement("button");
    retry.textContent = "Thử lại";
    retry.addEventListener("click", loadRecipes);
    stateBox.append(retry);
  }
}
function start() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(saved)) {
      recipes = saved;
      refresh();
      return;
    }
  } catch { /* dữ liệu hỏng: tải lại từ JSON */ }
  loadRecipes();
}

/* ---------- Sự kiện lọc ---------- */
$("#search").addEventListener("input", (e) => { filters.keyword = e.target.value; renderList(); });
$("#level").addEventListener("change", (e) => { filters.level = e.target.value; renderList(); });
$("#sort").addEventListener("change", (e) => { filters.sort = e.target.value; renderList(); });
$("#fav").addEventListener("change", (e) => { filters.favorite = e.target.checked; renderList(); });
$("#cats").addEventListener("click", (e) => {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  document.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c === chip));
  filters.category = chip.dataset.cat;
  renderList();
});
$("#restore").addEventListener("click", () => {
  if (!confirm("Khôi phục dữ liệu gốc?")) return;
  localStorage.removeItem(KEY);
  loadRecipes();
});

/* ---------- Thao tác trên card (event delegation) ---------- */
grid.addEventListener("click", (e) => {
  const button = e.target.closest("button[data-action]");
  if (!button) return;
  const id = Number(button.closest(".book-card").dataset.id);
  const recipe = recipes.find((r) => r.id === id);
  const action = button.dataset.action;
  if (action === "favorite") {
    recipe.favorite = !recipe.favorite;
    refresh();
  } else if (action === "detail") {
    openDetail(recipe);
  } else if (action === "edit") {
    startEdit(recipe);
  } else if (action === "delete" && confirm(`Xóa "${recipe.name}"?`)) {
    recipes = recipes.filter((r) => r.id !== id);
    refresh();
  }
});
function openDetail(r) {
  $("#detail").innerHTML = `<h2>${escapeHTML(r.name)}</h2>
    <p>${escapeHTML(r.category)} · ${escapeHTML(r.cuisine)} · ${formatTime(r.time)} · ${escapeHTML(r.difficulty)} · ${r.servings} người</p>
    <ul>${r.ingredients.map((i) => `<li>${escapeHTML(i)}</li>`).join("")}</ul>`;
  $("#dialog").showModal();
}

/* ---------- Form thêm / sửa ---------- */
function validate(data) {
  const errors = {};
  if (data.name.length < 2) errors.name = "Tên món cần ít nhất 2 ký tự.";
  if (!data.category) errors.category = "Hãy chọn loại món.";
  if (!Number.isInteger(data.time) || data.time < 1 || data.time > 1440) errors.time = "Nhập số phút từ 1 đến 1440.";
  if (!data.ingredients.length) errors.ingredients = "Cần ít nhất 1 nguyên liệu.";
  return errors;
}
function showError(input, message = "") {
  const box = input.closest(".field")?.querySelector(".error");
  if (box) box.textContent = message;
  input.classList.toggle("invalid", Boolean(message));
}
form.addEventListener("input", (e) => {
  showError(e.target);
  $("#serv").textContent = form.elements.servings.value;
});
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const fd = new FormData(form);
  const data = {
    name: fd.get("name").trim(),
    category: fd.get("category"),
    cuisine: fd.get("cuisine"),
    time: Number(fd.get("time")),
    difficulty: fd.get("difficulty"),
    servings: Number(fd.get("servings")),
    ingredients: fd.get("ingredients").split("\n").map((x) => x.trim()).filter(Boolean),
  };
  const errors = validate(data);
  ["name", "category", "time", "ingredients"].forEach((n) => showError(form.elements[n], errors[n]));
  if (Object.keys(errors).length) return;
  const id = Number(fd.get("id"));
  if (id) Object.assign(recipes.find((r) => r.id === id) ?? {}, data);
  else recipes.push({ id: Date.now(), favorite: false, ...data });
  form.reset();
  refresh();
});
form.addEventListener("reset", () => setTimeout(() => {
  form.elements.id.value = "";
  $("#form-title").textContent = "Thêm công thức";
  $("#serv").textContent = form.elements.servings.value;
  ["name", "category", "time", "ingredients"].forEach((n) => showError(form.elements[n]));
}));
function startEdit(r) {
  ["id", "name", "category", "cuisine", "time", "difficulty", "servings"].forEach((n) => { form.elements[n].value = r[n]; });
  form.elements.ingredients.value = r.ingredients.join("\n");
  $("#serv").textContent = r.servings;
  $("#form-title").textContent = `Sửa: ${r.name}`;
  form.scrollIntoView();
}

/* ---------- Public API: TheMealDB ---------- */
$("#api-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const status = $("#api-state");
  $("#api-list").innerHTML = "";
  status.textContent = "Đang tìm…";
  try {
    const res = await fetch(`https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent($("#api-q").value.trim())}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    apiResults = (json.meals ?? []).slice(0, 8).map((meal) => ({
      name: meal.strMeal,
      country: meal.strArea,
      thumb: `${meal.strMealThumb}/preview`,
      ingredients: Array.from({ length: 20 }, (_, i) => meal[`strIngredient${i + 1}`]).filter((x) => x && x.trim()),
    }));
    status.textContent = apiResults.length ? "" : "Không có kết quả.";
    $("#api-list").innerHTML = apiResults.map((m, i) => `<li><img src="${escapeHTML(m.thumb)}" alt="" width="60">
      <div class="info"><strong>${escapeHTML(m.name)}</strong><span>${escapeHTML(m.country)} · ${m.ingredients.length} nguyên liệu</span></div>
      <button class="btn btn-ghost" data-index="${i}">＋ Thêm</button></li>`).join("");
  } catch (error) {
    status.textContent = `Không gọi được API (${error.message}). Kiểm tra mạng rồi thử lại.`;
  }
});
$("#api-list").addEventListener("click", (e) => {
  const button = e.target.closest("button[data-index]");
  if (!button) return;
  const meal = apiResults[Number(button.dataset.index)];
  // API không có thời gian, độ khó, khẩu phần → dùng giá trị mặc định
  recipes.push({ id: Date.now(), name: meal.name, category: "Món chính", cuisine: "Khác", time: 45,
    difficulty: "Vừa", servings: 2, favorite: false, ingredients: meal.ingredients });
  button.disabled = true;
  refresh();
});

start();
