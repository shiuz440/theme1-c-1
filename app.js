const tasks = [];

const favorites = [
	{ name: "醤油", listId: "seasoning-list" },
	{ name: "味噌", listId: "seasoning-list" },
	{ name: "玉ねぎ", listId: "vegetable-list" },
	{ name: "食器用洗剤", listId: "daily-list" },
];

const itemForm = document.getElementById("item-form");
const itemInput = document.getElementById("item-input");
const itemList = document.getElementById("item-list");
const cartCount = document.getElementById("cart-count");
const remainingCount = document.getElementById("remaining-count");
const remainingList = document.getElementById("remaining-list");
let nextTaskId = 1;

function updateCounts() {
	const remaining = tasks.filter((task) => !task.checked);
	cartCount.textContent = String(tasks.length - remaining.length);
	remainingCount.textContent = String(remaining.length);
	remainingList.replaceChildren(
		...remaining.map((task) => {
			const entry = document.createElement("li");
			entry.textContent = task.name;
			return entry;
		}),
	);
}

function addTask(name, checkboxId) {
	const task = { name, checkboxId: checkboxId ?? `check-task-${nextTaskId++}`, checked: false };
	tasks.push(task);

	const row = document.createElement("li");
	row.className = "shopping-item";

	const checkbox = document.createElement("input");
	checkbox.type = "checkbox";
	checkbox.id = task.checkboxId;
	checkbox.checked = task.checked;
	checkbox.addEventListener("change", () => {
		task.checked = checkbox.checked;
		row.classList.toggle("is-complete", task.checked);
		updateCounts();
	});

	const label = document.createElement("label");
	label.className = "item-name";
	label.htmlFor = task.checkboxId;
	label.textContent = task.name;

	row.append(checkbox, label);
	itemList.append(row);
	updateCounts();
}

favorites.forEach((favorite) => {
	const button = document.createElement("button");
	button.type = "button";
	button.textContent = `＋ ${favorite.name}`;
	button.addEventListener("click", () => addTask(favorite.name));
	document.getElementById(favorite.listId).append(button);
});

[
	["醤油", "check-soy-sauce"],
	["味噌", "check-miso"],
	["玉ねぎ", "check-onion"],
	["食器用洗剤", "check-detergent"],
].forEach(([name, checkboxId]) => addTask(name, checkboxId));

itemForm.addEventListener("submit", (event) => {
	event.preventDefault();
	const name = itemInput.value.trim();
	if (!name) return;

	addTask(name);
	itemInput.value = "";
	itemInput.focus();
});
