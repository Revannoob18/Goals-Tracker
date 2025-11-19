// Simple Goal Tracker logic with localStorage persistence

const STORAGE_KEY = "goal-tracker-goals-v1";

const form = document.getElementById("goal-form");
const titleInput = document.getElementById("goal-title");
const categoryInput = document.getElementById("goal-category");
const deadlineInput = document.getElementById("goal-deadline");
const notesInput = document.getElementById("goal-notes");
const clearAllBtn = document.getElementById("clear-all");

const listEl = document.getElementById("goal-list");
const emptyStateEl = document.getElementById("empty-state");

const progressBarFill = document.getElementById("progress-bar-fill");
const progressPercentage = document.getElementById("progress-percentage");
const countCompletedEl = document.getElementById("count-completed");
const countPendingEl = document.getElementById("count-pending");
const countTotalEl = document.getElementById("count-total");

const filterButtons = document.querySelectorAll(".chip[data-filter]");

let goals = [];
let activeFilter = "all";

function loadFromStorage() {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		goals = raw ? JSON.parse(raw) : [];
	} catch (e) {
		goals = [];
	}
}

function saveToStorage() {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(goals));
}

function createGoal(data) {
	return {
		id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
		title: data.title.trim(),
		category: data.category.trim(),
		deadline: data.deadline || "",
		notes: data.notes.trim(),
		completed: false,
		createdAt: Date.now(),
	};
}

function handleSubmit(e) {
	e.preventDefault();
	const title = titleInput.value.trim();
	const category = categoryInput.value || "";
	const deadline = deadlineInput.value || "";
	const notes = notesInput.value || "";

	if (!title) {
		titleInput.focus();
		return;
	}

	const newGoal = createGoal({ title, category, deadline, notes });
	goals.unshift(newGoal);
	saveToStorage();
	render();

	form.reset();
	titleInput.focus();
}

function toggleCompleted(id) {
	const goal = goals.find((g) => g.id === id);
	if (!goal) return;
	goal.completed = !goal.completed;
	saveToStorage();
	render();
}

function deleteGoal(id) {
	goals = goals.filter((g) => g.id !== id);
	saveToStorage();
	render();
}

function confirmClearAll() {
	if (goals.length === 0) return;
	const ok = confirm("Hapus semua tujuan? Tindakan ini tidak bisa dibatalkan.");
	if (!ok) return;
	goals = [];
	saveToStorage();
	render();
}

function updateProgress() {
	const total = goals.length;
	const completed = goals.filter((g) => g.completed).length;
	const pending = total - completed;
	const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

	progressBarFill.style.width = `${percentage}%`;
	progressPercentage.textContent = `${percentage}%`;
	countCompletedEl.textContent = completed.toString();
	countPendingEl.textContent = pending.toString();
	countTotalEl.textContent = total.toString();
}

function isOverdue(deadlineStr) {
	if (!deadlineStr) return false;
	const today = new Date();
	const deadline = new Date(deadlineStr + "T23:59:59");
	return deadline < today;
}

function formatDate(deadlineStr) {
	if (!deadlineStr) return "";
	const d = new Date(deadlineStr);
	if (Number.isNaN(d.getTime())) return deadlineStr;
	return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
}

function renderList() {
	listEl.innerHTML = "";

	const filtered = goals.filter((g) => {
		if (activeFilter === "active") return !g.completed;
		if (activeFilter === "completed") return g.completed;
		return true;
	});

	if (filtered.length === 0) {
		emptyStateEl.classList.remove("hidden");
		return;
	}

	emptyStateEl.classList.add("hidden");

	filtered.forEach((goal) => {
		const li = document.createElement("li");
		li.className = "goal-item" + (goal.completed ? " completed" : "");
		li.dataset.id = goal.id;

		const checkbox = document.createElement("input");
		checkbox.type = "checkbox";
		checkbox.className = "goal-checkbox";
		checkbox.checked = goal.completed;
		checkbox.setAttribute("aria-label", "Tandai tujuan selesai");

		const content = document.createElement("div");
		content.className = "goal-content";

		const title = document.createElement("div");
		title.className = "goal-title" + (goal.completed ? " completed" : "");
		title.textContent = goal.title;

		const meta = document.createElement("div");
		meta.className = "goal-meta";

		if (goal.category) {
			const tag = document.createElement("span");
			tag.className = "tag tag-category";
			tag.textContent = goal.category;
			meta.appendChild(tag);
		}

		if (goal.deadline) {
			const overdue = isOverdue(goal.deadline) && !goal.completed;
			const tag = document.createElement("span");
			tag.className = "tag tag-deadline" + (overdue ? " tag-overdue" : "");
			tag.textContent = overdue ? `Terlambat · ${formatDate(goal.deadline)}` : `Deadline · ${formatDate(goal.deadline)}`;
			meta.appendChild(tag);
		}

		if (meta.children.length > 0) {
			content.appendChild(meta);
		}

		if (goal.notes) {
			const notes = document.createElement("div");
			notes.className = "goal-notes";
			notes.textContent = goal.notes;
			content.appendChild(notes);
		}

		content.prepend(title);

		const actions = document.createElement("div");
		actions.className = "goal-actions";

		const deleteBtn = document.createElement("button");
		deleteBtn.className = "icon-btn delete";
		deleteBtn.innerHTML = "✕";
		deleteBtn.title = "Hapus tujuan";

		actions.appendChild(deleteBtn);

		li.appendChild(checkbox);
		li.appendChild(content);
		li.appendChild(actions);

		listEl.appendChild(li);
	});
}

function render() {
	updateProgress();
	renderList();
}

function handleListClick(e) {
	const target = e.target;
	const item = target.closest(".goal-item");
	if (!item) return;
	const id = item.dataset.id;

	if (target.matches("input[type='checkbox']")) {
		toggleCompleted(id);
		return;
	}

	if (target.closest(".icon-btn.delete")) {
		deleteGoal(id);
	}
}

function handleFilterClick(e) {
	const btn = e.target.closest(".chip[data-filter]");
	if (!btn) return;
	const value = btn.getAttribute("data-filter");
	if (!value || value === activeFilter) return;
	activeFilter = value;

	filterButtons.forEach((b) => {
		if (b === btn) b.classList.add("active");
		else b.classList.remove("active");
	});

	render();
}

function init() {
	loadFromStorage();
	render();

	form.addEventListener("submit", handleSubmit);
	listEl.addEventListener("click", handleListClick);
	clearAllBtn.addEventListener("click", confirmClearAll);
	document.addEventListener("click", handleFilterClick);
}

if (document.readyState === "loading") {
	document.addEventListener("DOMContentLoaded", init);
} else {
	init();
}

