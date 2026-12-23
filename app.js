const TASKS_KEY = "atokago-tasks";
const FAVORITES_KEY = "atokago-favorites";

const CATEGORY_LABELS = {
	seasoning: "調味料",
	vegetable: "野菜",
	daily: "日用品",
	other: "その他",
};

const itemList = document.getElementById("item-list");
const favoriteList = document.getElementById("favorite-list");
const favoriteForm = document.getElementById("favorite-form");
const favoriteNameInput = document.getElementById("favorite-name-input");
const favoriteCategorySelect = document.getElementById("favorite-category-select");
const cartCount = document.getElementById("cart-count");
const remainingCount = document.getElementById("remaining-count");
const remainingList = document.getElementById("remaining-list");
const remainingNavButton = document.getElementById("remaining-nav-button");
const actionFeedback = document.getElementById("action-feedback");
const listEmpty = document.getElementById("list-empty");
const favoriteEmpty = document.getElementById("favorite-empty");
const remainingEmpty = document.getElementById("remaining-empty");
const clearCheckedButton = document.getElementById("clear-checked-button");
const categoryTabs = document.getElementById("category-tabs");
const viewNav = document.getElementById("view-nav");

const categoryLists = {
	seasoning: document.getElementById("seasoning-list"),
	vegetable: document.getElementById("vegetable-list"),
	daily: document.getElementById("daily-list"),
	other: document.getElementById("other-list"),
};

const views = {
	"list-view": document.getElementById("list-view"),
	"favorite-view": document.getElementById("favorite-view"),
	"remaining-view": document.getElementById("remaining-view"),
};

let tasks = [];
let favorites = [];
let nextTaskId = 1;
let selectedCategory = "all";
let feedbackTimer = 0;

function loadJson(key, fallback) {
	try {
		const raw = localStorage.getItem(key);
		if (!raw) return fallback;
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed : fallback;
	} catch (error) {
		return fallback;
	}
}

function saveJson(key, value) {
	try {
		localStorage.setItem(key, JSON.stringify(value));
	} catch (error) {
		// 保存できない環境でも操作は続けられるようにする
	}
}

function saveTasks() {
	saveJson(
		TASKS_KEY,
		tasks.map((task) => ({
			id: task.id,
			name: task.name,
			category: task.category,
			checked: task.checked,
		})),
	);
}

function saveFavorites() {
	saveJson(FAVORITES_KEY, favorites);
}

function showFeedback(message) {
	if (!actionFeedback) return;
	actionFeedback.textContent = message;
	window.clearTimeout(feedbackTimer);
	feedbackTimer = window.setTimeout(() => {
		actionFeedback.textContent = "";
	}, 3200);
}

function findTaskByName(name) {
	return tasks.find((task) => task.name === name);
}

function remainingTasks() {
	return tasks.filter((task) => !task.checked);
}

function updateTaskAppearance(task) {
	task.row.classList.toggle("is-checked", task.checked);
	task.checkbox.checked = task.checked;
}

function updateCategoryTabs() {
	categoryTabs.querySelectorAll("[data-category-tab]").forEach((button) => {
		const category = button.dataset.categoryTab;
		const selected = category === selectedCategory;
		button.setAttribute("aria-selected", selected ? "true" : "false");

		if (category === "all") {
			button.textContent = "すべて";
			return;
		}

		const unchecked = tasks.filter((task) => task.category === category && !task.checked).length;
		const label = CATEGORY_LABELS[category];
		button.textContent = unchecked > 0 ? `${label}(${unchecked})` : label;
	});
}

function updateVisibleSections() {
	itemList.querySelectorAll("section[data-category]").forEach((section) => {
		const category = section.dataset.category;
		const visible = selectedCategory === "all" || selectedCategory === category;
		section.hidden = !visible;

		const emptyHint = section.querySelector(".category-empty");
		const list = categoryLists[category];
		if (emptyHint && list) {
			const showCategoryEmpty = visible && list.children.length === 0 && !(selectedCategory === "all" && tasks.length === 0);
			emptyHint.hidden = !showCategoryEmpty;
		}
	});

	if (listEmpty) {
		listEmpty.hidden = !(tasks.length === 0 && selectedCategory === "all");
	}
}

function renderRemaining() {
	const remaining = remainingTasks();
	remainingCount.textContent = `あと${remaining.length}品`;
	remainingNavButton.textContent = `買い忘れ（あと${remaining.length}品）`;
	remainingEmpty.hidden = remaining.length > 0;

	remainingList.replaceChildren(
		...remaining.map((task) => {
			const entry = document.createElement("li");
			const button = document.createElement("button");
			button.type = "button";
			button.className = "remaining-item";
			button.dataset.taskId = task.id;

			const name = document.createElement("span");
			name.className = "remaining-name";
			name.textContent = task.name;

			const category = document.createElement("span");
			category.className = "remaining-category";
			category.textContent = CATEGORY_LABELS[task.category];

			const hint = document.createElement("span");
			hint.className = "remaining-hint";
			hint.textContent = "タップしてカゴに入れる";

			button.append(name, category, hint);
			entry.append(button);
			return entry;
		}),
	);
}

function updateCounts() {
	const remaining = remainingTasks();
	const checkedCount = tasks.length - remaining.length;

	if (tasks.length > 0 && remaining.length === 0) {
		cartCount.textContent = "すべてカゴに入りました！";
		cartCount.classList.add("is-complete");
	} else {
		cartCount.textContent = `カゴに ${checkedCount}/${tasks.length}品`;
		cartCount.classList.remove("is-complete");
	}

	updateCategoryTabs();
	updateVisibleSections();
	renderRemaining();
	clearCheckedButton.disabled = checkedCount === 0;
}

function createTaskRow(task) {
	const row = document.createElement("li");
	row.dataset.taskId = task.id;

	const checkbox = document.createElement("input");
	checkbox.type = "checkbox";
	checkbox.id = task.id;
	checkbox.checked = task.checked;

	const label = document.createElement("label");
	label.htmlFor = task.id;
	label.textContent = task.name;

	const deleteButton = document.createElement("button");
	deleteButton.type = "button";
	deleteButton.className = "item-delete";
	deleteButton.setAttribute("aria-label", `${task.name}を削除`);
	deleteButton.textContent = "×";

	row.append(checkbox, label, deleteButton);
	task.row = row;
	task.checkbox = checkbox;
	task.label = label;
	updateTaskAppearance(task);

	checkbox.addEventListener("change", () => {
		task.checked = checkbox.checked;
		updateTaskAppearance(task);
		updateCounts();
		saveTasks();
	});

	deleteButton.addEventListener("click", () => {
		removeTask(task.id);
	});

	return row;
}

function renderTasks() {
	Object.values(categoryLists).forEach((list) => list.replaceChildren());
	tasks.forEach((task) => {
		const list = categoryLists[task.category] || categoryLists.other;
		list.append(createTaskRow(task));
	});
	updateCounts();
}

function addOrRestoreTask(name, category, options = {}) {
	const existing = findTaskByName(name);
	if (existing) {
		existing.checked = false;
		updateTaskAppearance(existing);
		updateCounts();
		saveTasks();
		showFeedback(`『${name}』はすでにリストにあります（未購入に戻しました）`);
		return existing;
	}

	const task = {
		id: `check-added-${nextTaskId++}`,
		name,
		category: categoryLists[category] ? category : "other",
		checked: false,
	};
	tasks.push(task);
	categoryLists[task.category].append(createTaskRow(task));
	updateCounts();
	saveTasks();

	if (options.feedback !== false) {
		showFeedback(`『${name}』を${CATEGORY_LABELS[task.category]}リストに追加しました！`);
	}
	return task;
}

function removeTask(taskId) {
	const index = tasks.findIndex((task) => task.id === taskId);
	if (index < 0) return;
	const [removed] = tasks.splice(index, 1);
	removed.row.remove();
	updateCounts();
	saveTasks();
}

function clearCheckedTasks() {
	const checked = tasks.filter((task) => task.checked);
	if (checked.length === 0) return;
	checked.forEach((task) => task.row.remove());
	tasks = tasks.filter((task) => !task.checked);
	updateCounts();
	saveTasks();
	showFeedback("チェック済みの商品をリストから消しました");
}

function renderFavorites() {
	favoriteEmpty.hidden = favorites.length > 0;
	favoriteList.replaceChildren(
		...favorites.map((favorite, index) => {
			const entry = document.createElement("li");

			const addButton = document.createElement("button");
			addButton.type = "button";
			addButton.className = "favorite-add";
			addButton.dataset.category = favorite.category;
			addButton.dataset.favoriteIndex = String(index);
			addButton.textContent = `＋ ${favorite.name}（${CATEGORY_LABELS[favorite.category]}）`;

			const deleteButton = document.createElement("button");
			deleteButton.type = "button";
			deleteButton.className = "favorite-delete";
			deleteButton.dataset.favoriteIndex = String(index);
			deleteButton.setAttribute("aria-label", `${favorite.name}を定番から削除`);
			deleteButton.textContent = "×";

			entry.append(addButton, deleteButton);
			return entry;
		}),
	);
}

function switchView(viewId) {
	Object.entries(views).forEach(([id, section]) => {
		section.hidden = id !== viewId;
	});
	viewNav.querySelectorAll("[data-view-target]").forEach((button) => {
		button.setAttribute("aria-pressed", button.dataset.viewTarget === viewId ? "true" : "false");
	});
}

function addFromCategoryInput(input, category) {
	const name = input.value.trim();
	if (!name) return;
	addOrRestoreTask(name, category);
	input.value = "";
	input.focus();
}

viewNav.addEventListener("click", (event) => {
	const button = event.target.closest("[data-view-target]");
	if (!button) return;
	switchView(button.dataset.viewTarget);
});

categoryTabs.addEventListener("click", (event) => {
	const button = event.target.closest("[data-category-tab]");
	if (!button) return;
	selectedCategory = button.dataset.categoryTab;
	updateVisibleSections();
	updateCategoryTabs();
});

[
	["seasoning-input", "seasoning-add-button", "seasoning"],
	["vegetable-input", "vegetable-add-button", "vegetable"],
	["daily-input", "daily-add-button", "daily"],
	["other-input", "other-add-button", "other"],
].forEach(([inputId, buttonId, category]) => {
	const input = document.getElementById(inputId);
	const button = document.getElementById(buttonId);
	button.addEventListener("click", () => addFromCategoryInput(input, category));
	input.addEventListener("keydown", (event) => {
		if (event.key === "Enter") {
			event.preventDefault();
			addFromCategoryInput(input, category);
		}
	});
});

favoriteForm.addEventListener("submit", (event) => {
	event.preventDefault();
	const name = favoriteNameInput.value.trim();
	if (!name) return;

	if (favorites.some((favorite) => favorite.name === name)) {
		showFeedback(`『${name}』はすでに定番に登録されています`);
		favoriteNameInput.focus();
		return;
	}

	favorites.push({
		name,
		category: favoriteCategorySelect.value,
	});
	saveFavorites();
	renderFavorites();
	favoriteForm.reset();
	favoriteNameInput.focus();
	switchView("favorite-view");
	showFeedback(`『${name}』をよく買うものに登録しました`);
});

favoriteList.addEventListener("click", (event) => {
	const deleteButton = event.target.closest(".favorite-delete");
	if (deleteButton) {
		const index = Number(deleteButton.dataset.favoriteIndex);
		const removed = favorites[index];
		if (!removed) return;
		favorites.splice(index, 1);
		saveFavorites();
		renderFavorites();
		showFeedback(`『${removed.name}』を定番から削除しました`);
		return;
	}

	const addButton = event.target.closest(".favorite-add");
	if (!addButton) return;
	const index = Number(addButton.dataset.favoriteIndex);
	const favorite = favorites[index];
	if (!favorite) return;
	addOrRestoreTask(favorite.name, favorite.category);
});

remainingList.addEventListener("click", (event) => {
	const button = event.target.closest(".remaining-item");
	if (!button) return;
	const task = tasks.find((item) => item.id === button.dataset.taskId);
	if (!task) return;
	task.checked = true;
	updateTaskAppearance(task);
	updateCounts();
	saveTasks();
});

clearCheckedButton.addEventListener("click", clearCheckedTasks);

function restoreState() {
	favorites = loadJson(FAVORITES_KEY, [])
		.filter((item) => item && typeof item.name === "string" && item.name.trim())
		.map((item) => ({
			name: item.name.trim(),
			category: CATEGORY_LABELS[item.category] ? item.category : "other",
		}));

	const storedTasks = loadJson(TASKS_KEY, []);
	tasks = storedTasks
		.filter((item) => item && typeof item.name === "string" && item.name.trim())
		.map((item) => {
			const numericId = Number(String(item.id || "").replace("check-added-", ""));
			if (Number.isFinite(numericId) && numericId >= nextTaskId) {
				nextTaskId = numericId + 1;
			}
			return {
				id: item.id || `check-added-${nextTaskId++}`,
				name: item.name.trim(),
				category: CATEGORY_LABELS[item.category] ? item.category : "other",
				checked: Boolean(item.checked),
			};
		});

	renderFavorites();
	renderTasks();
	switchView("list-view");
}

restoreState();
