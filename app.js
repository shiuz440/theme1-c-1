const itemInput = document.getElementById("item-input");
const addButton = document.getElementById("add-button");
const itemList = document.getElementById("item-list");
const favoriteList = document.getElementById("favorite-list");
const favoriteForm = document.getElementById("favorite-form");
const favoriteNameInput = document.getElementById("favorite-name-input");
const favoriteCategorySelect = document.getElementById("favorite-category-select");
const cartCount = document.getElementById("cart-count");
const remainingCount = document.getElementById("remaining-count");
const remainingList = document.getElementById("remaining-list");
const tasks = [];
const categoryLists = {
	seasoning: document.getElementById("seasoning-list"),
	vegetable: document.getElementById("vegetable-list"),
	daily: document.getElementById("daily-list"),
	other: null,
};
let addedItemsList;
let nextTaskId = 1;

function updateTaskAppearance(task) {
	task.label.style.textDecoration = task.checkbox.checked ? "line-through" : "none";
	task.label.style.color = task.checkbox.checked ? "#777" : "";
}

function updateCounts() {
	const remaining = tasks.filter((task) => !task.checkbox.checked);
	const checkedCount = tasks.length - remaining.length;
	if (cartCount) cartCount.textContent = `カゴに${checkedCount}/${tasks.length}品`;
	if (remainingCount) remainingCount.textContent = `あと${remaining.length}品`;
	if (remainingList) {
		remainingList.replaceChildren(
			...remaining.map((task) => {
				const entry = document.createElement("li");
				entry.textContent = task.label.textContent;
				return entry;
			}),
		);
	}
}

function registerTask(checkbox, label) {
	const task = { checkbox, label };
	tasks.push(task);
	updateTaskAppearance(task);
	checkbox.addEventListener("change", () => {
		updateTaskAppearance(task);
		updateCounts();
	});
}

itemList.querySelectorAll('input[type="checkbox"]').forEach((checkbox) => {
	const label = itemList.querySelector(`label[for="${checkbox.id}"]`);
	if (label) registerTask(checkbox, label);
});

function addItem(name, targetList) {
	if (!targetList && !addedItemsList) {
		const section = document.createElement("section");
		const heading = document.createElement("h3");
		heading.textContent = "追加商品";
		addedItemsList = document.createElement("ul");
		section.append(heading, addedItemsList);
		itemList.append(section);
	}

	const checkbox = document.createElement("input");
	checkbox.type = "checkbox";
	checkbox.id = `check-added-${nextTaskId++}`;

	const label = document.createElement("label");
	label.htmlFor = checkbox.id;
	label.textContent = name;

	const row = document.createElement("li");
	row.append(checkbox, label);
	(targetList || addedItemsList).append(row);
	registerTask(checkbox, label);
	updateCounts();
}

if (addButton && itemInput) {
	addButton.addEventListener("click", () => {
		const name = itemInput.value.trim();
		if (!name) return;

		addItem(name);
		itemInput.value = "";
		itemInput.focus();
	});
}

function registerFavoriteButton(button) {
	button.addEventListener("click", () => {
		const category = button.dataset.category || "other";
		addItem(button.textContent.trim(), categoryLists[category]);
	});
}

favoriteList.querySelectorAll("button").forEach(registerFavoriteButton);

favoriteForm.addEventListener("submit", (event) => {
	event.preventDefault();
	const name = favoriteNameInput.value.trim();
	if (!name) return;

	const category = favoriteCategorySelect.value;
	const button = document.createElement("button");
	button.type = "button";
	button.dataset.category = category;
	button.textContent = name;
	const entry = document.createElement("li");
	entry.append(button);
	favoriteList.append(entry);
	registerFavoriteButton(button);
	addItem(name, categoryLists[category]);
	favoriteForm.reset();
	favoriteNameInput.focus();
});

[
	["seasoning-input", "seasoning-add-button", "seasoning-list"],
	["vegetable-input", "vegetable-add-button", "vegetable-list"],
	["daily-input", "daily-add-button", "daily-list"],
].forEach(([inputId, buttonId, listId]) => {
	const input = document.getElementById(inputId);
	const button = document.getElementById(buttonId);
	const list = document.getElementById(listId);
	button.addEventListener("click", () => {
		const name = input.value.trim();
		if (!name) return;

		addItem(name, list);
		input.value = "";
		input.focus();
	});
});

updateCounts();
