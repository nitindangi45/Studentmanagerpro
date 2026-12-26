
// ==========================================
// STUDENT TASK MANAGER PRO - KANBAN VERSION
// ==========================================


// 1. SELECT HTML ELEMENTS

const taskModal = document.getElementById("taskModal");
const taskForm = document.getElementById("taskForm");

const taskTitle = document.getElementById("taskTitle");
const taskDescription = document.getElementById("taskDescription");
const taskPriority = document.getElementById("taskPriority");
const taskDate = document.getElementById("taskDate");

const searchInput = document.getElementById("searchInput");
const priorityFilter = document.getElementById("priorityFilter");
const sortTasks = document.getElementById("sortTasks");

const themeToggle = document.getElementById("themeToggle");

const todoList = document.getElementById("todoList");
const progressList = document.getElementById("progressList");
const doneList = document.getElementById("doneList");

const openModalBtn = document.getElementById("openModal");
const closeModalBtn = document.getElementById("closeModal");
const kanbanBoard = document.getElementById("kanbanBoard");


// 2. APPLICATION VARIABLES

let currentFilter = "all";
let editingTaskId = null;
let draggedTaskId = null;
let toastTimer;


// 3. LOAD TASKS FROM LOCAL STORAGE

function loadTasks() {

    try {

        const savedTasks = localStorage.getItem("studentTasks");
        const parsedTasks = savedTasks ? JSON.parse(savedTasks) : [];

        if (!Array.isArray(parsedTasks)) return [];

        return parsedTasks
            .filter(task =>
                task &&
                typeof task.id === "string" &&
                typeof task.title === "string"
            )
            .map(task => {

                let status = task.status;

                if (!["todo", "inprogress", "completed"].includes(status)) {
                    status = task.completed ? "completed" : "todo";
                }

                return {
                    id: task.id,
                    title: task.title,
                    description: task.description || "",
                    priority: ["high", "medium", "low"].includes(task.priority)
                        ? task.priority
                        : "medium",
                    dueDate: task.dueDate || "",
                    status: status,
                    completed: status === "completed",
                    createdAt: Number(task.createdAt) || Date.now()
                };

            });

    } catch (error) {

        console.error("Error loading tasks:", error);
        return [];

    }

}


let tasks = loadTasks();


// 4. SAVE TASKS

function saveTasks() {

    try {

        localStorage.setItem("studentTasks", JSON.stringify(tasks));

    } catch (error) {

        console.error("Error saving tasks:", error);
        showToast("Unable to save tasks!");

    }

}


// 5. SHOW NOTIFICATIONS

function showToast(message) {

    const toast = document.getElementById("toast");

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);

}


// 6. PREVENT HTML INJECTION

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];

    });

}


// 7. FORMAT DATE

function formatDate(date) {

    if (!date) return "No deadline";

    const parts = date.split("-");

    if (parts.length !== 3) return "No deadline";

    const formatted = new Date(
        Number(parts[0]),
        Number(parts[1]) - 1,
        Number(parts[2])
    );

    return formatted.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });

}


// 8. DISPLAY CURRENT DATE

function displayCurrentDate() {

    const today = new Date();

    document.getElementById("currentDate").textContent =
        today.toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });

}


// 9. UPDATE DASHBOARD STATISTICS

function updateStatistics() {

    const total = tasks.length;

    const completed = tasks.filter(
        task => task.status === "completed"
    ).length;

    const pending = total - completed;

    const progress = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    document.getElementById("totalTasks").textContent = total;
    document.getElementById("pendingTasks").textContent = pending;
    document.getElementById("completedTasks").textContent = completed;
    document.getElementById("progressPercent").textContent = progress + "%";
    document.getElementById("progressLabel").textContent = progress + "%";

    document.getElementById("progressBar").style.width = progress + "%";

}


// 10. UPDATE KANBAN COUNTERS

function updateKanbanCounters() {

    document.getElementById("todoCount").textContent =
        tasks.filter(task => task.status === "todo").length;

    document.getElementById("progressCount").textContent =
        tasks.filter(task => task.status === "inprogress").length;

    document.getElementById("doneCount").textContent =
        tasks.filter(task => task.status === "completed").length;

}


// 11. CREATE TASK CARD

function createTaskCard(task) {

    const priorityName =
        task.priority.charAt(0).toUpperCase() +
        task.priority.slice(1);

    const card = document.createElement("div");

    card.className = "kanban-card";
    card.draggable = true;
    card.dataset.id = task.id;

    card.innerHTML = `

        <h4>${escapeHTML(task.title)}</h4>

        <p>${escapeHTML(task.description || "No description added.")}</p>

        <div class="priority ${task.priority}">
            ${priorityName}
        </div>

        <div class="task-date">
            📅 ${formatDate(task.dueDate)}
        </div>

        <div class="kanban-card-footer">

            <button data-action="edit" data-id="${escapeHTML(task.id)}">
                ✏ Edit
            </button>

            <button data-action="delete"
                data-id="${escapeHTML(task.id)}"
                class="delete-btn">
                🗑 Delete
            </button>

        </div>

    `;

    return card;

}


// 12. RENDER TASKS

function renderTasks() {

    todoList.innerHTML = "";
    progressList.innerHTML = "";
    doneList.innerHTML = "";

    let filteredTasks = [...tasks];

    const searchValue = searchInput.value.toLowerCase().trim();

    filteredTasks = filteredTasks.filter(task =>
        task.title.toLowerCase().includes(searchValue) ||
        task.description.toLowerCase().includes(searchValue)
    );

    if (priorityFilter.value !== "all") {

        filteredTasks = filteredTasks.filter(task =>
            task.priority === priorityFilter.value
        );

    }

    if (currentFilter === "pending") {

        filteredTasks = filteredTasks.filter(task =>
            task.status !== "completed"
        );

    }

    if (currentFilter === "completed") {

        filteredTasks = filteredTasks.filter(task =>
            task.status === "completed"
        );

    }

    if (sortTasks.value === "newest") {

        filteredTasks.sort((a, b) => b.createdAt - a.createdAt);

    } else if (sortTasks.value === "oldest") {

        filteredTasks.sort((a, b) => a.createdAt - b.createdAt);

    } else if (sortTasks.value === "deadline") {

        filteredTasks.sort((a, b) => {

            if (!a.dueDate) return 1;
            if (!b.dueDate) return -1;

            return a.dueDate.localeCompare(b.dueDate);

        });

    }

    filteredTasks.forEach(task => {

        const card = createTaskCard(task);

        if (task.status === "todo") {
            todoList.appendChild(card);
        }

        else if (task.status === "inprogress") {
            progressList.appendChild(card);
        }

        else if (task.status === "completed") {
            doneList.appendChild(card);
        }

    });

    if (todoList.children.length === 0) {
        todoList.innerHTML =
            '<div class="kanban-empty">No tasks here yet.</div>';
    }

    if (progressList.children.length === 0) {
        progressList.innerHTML =
            '<div class="kanban-empty">No tasks here yet.</div>';
    }

    if (doneList.children.length === 0) {
        doneList.innerHTML =
            '<div class="kanban-empty">No tasks here yet.</div>';
    }

    updateStatistics();
    updateKanbanCounters();

}


// 13. OPEN MODAL

function showModal() {

    taskModal.classList.add("active");

    taskTitle.focus();

}


// 14. CLOSE MODAL

function hideModal() {

    taskModal.classList.remove("active");

    taskForm.reset();

    editingTaskId = null;

    document.getElementById("modalTitle").textContent =
        "Add New Task";

    document.getElementById("saveTaskBtn").textContent =
        "Save Task";

}


// OPEN ADD TASK MODAL

openModalBtn.addEventListener("click", () => {

    editingTaskId = null;

    taskForm.reset();

    document.getElementById("modalTitle").textContent =
        "Add New Task";

    document.getElementById("saveTaskBtn").textContent =
        "Save Task";

    showModal();

});


// CLOSE MODAL BUTTON

closeModalBtn.addEventListener("click", hideModal);


// CLOSE MODAL BY CLICKING OUTSIDE

taskModal.addEventListener("click", event => {

    if (event.target === taskModal) {
        hideModal();
    }

});


// CLOSE MODAL USING ESCAPE KEY

document.addEventListener("keydown", event => {

    if (event.key === "Escape" && taskModal.classList.contains("active")) {
        hideModal();
    }

});


// 15. ADD OR EDIT TASK

taskForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const title = taskTitle.value.trim();
    const description = taskDescription.value.trim();
    const priority = taskPriority.value;
    const dueDate = taskDate.value;

    if (!title) {
        showToast("Please enter a task title!");
        return;
    }

    if (editingTaskId !== null) {

        const task = tasks.find(t => t.id === editingTaskId);

        if (!task) {
            showToast("Task not found!");
            hideModal();
            return;
        }

        task.title = title;
        task.description = description;
        task.priority = priority;
        task.dueDate = dueDate;

        showToast("Task updated successfully!");

    } else {

        const newTask = {

            id: crypto.randomUUID(),
            title: title,
            description: description,
            priority: priority,
            dueDate: dueDate,
            status: "todo",
            completed: false,
            createdAt: Date.now()

        };

        tasks.push(newTask);

        showToast("Task added successfully!");

    }

    saveTasks();
    renderTasks();
    hideModal();

});


// 16. EDIT AND DELETE TASKS

kanbanBoard.addEventListener("click", function(event) {

    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const taskId = button.dataset.id;
    const action = button.dataset.action;

    const task = tasks.find(t => t.id === taskId);

    if (!task) return;

    if (action === "edit") {

        editingTaskId = task.id;

        taskTitle.value = task.title;
        taskDescription.value = task.description;
        taskPriority.value = task.priority;
        taskDate.value = task.dueDate;

        document.getElementById("modalTitle").textContent =
            "Edit Task";

        document.getElementById("saveTaskBtn").textContent =
            "Update Task";

        showModal();

    }

    else if (action === "delete") {

        const confirmed = confirm(
            "Are you sure you want to delete this task?"
        );

        if (!confirmed) return;

        tasks = tasks.filter(t => t.id !== taskId);

        saveTasks();
        renderTasks();

        showToast("Task deleted successfully!");

    }

});


// 17. DRAG AND DROP

const dropZones = document.querySelectorAll(".kanban-dropzone");


kanbanBoard.addEventListener("dragstart", event => {

    const card = event.target.closest(".kanban-card");

    if (!card) return;

    draggedTaskId = card.dataset.id;

    event.dataTransfer.setData("text/plain", draggedTaskId);
    event.dataTransfer.effectAllowed = "move";

    card.classList.add("dragging");

});


kanbanBoard.addEventListener("dragend", event => {

    const card = event.target.closest(".kanban-card");

    if (card) {
        card.classList.remove("dragging");
    }

    dropZones.forEach(zone => {
        zone.classList.remove("drag-over");
    });

    draggedTaskId = null;

});


dropZones.forEach(zone => {

    zone.addEventListener("dragover", event => {

        event.preventDefault();

        event.dataTransfer.dropEffect = "move";

        zone.classList.add("drag-over");

    });

    zone.addEventListener("dragleave", event => {

        if (!zone.contains(event.relatedTarget)) {
            zone.classList.remove("drag-over");
        }

    });

    zone.addEventListener("drop", event => {

        event.preventDefault();

        zone.classList.remove("drag-over");

        const taskId =
            event.dataTransfer.getData("text/plain") || draggedTaskId;

        const newStatus = zone.dataset.status;

        const task = tasks.find(t => t.id === taskId);

        if (!task || task.status === newStatus) return;

        task.status = newStatus;
        task.completed = newStatus === "completed";

        saveTasks();
        renderTasks();

        showToast("Task moved successfully! 🎉");

    });

});


// 18. SIDEBAR FILTERS

document.querySelectorAll(".nav-link").forEach(button => {

    button.addEventListener("click", function() {

        document.querySelectorAll(".nav-link").forEach(link => {
            link.classList.remove("active");
        });

        this.classList.add("active");

        currentFilter = this.dataset.filter;

        renderTasks();

    });

});


// 19. SEARCH

searchInput.addEventListener("input", renderTasks);


// 20. PRIORITY FILTER

priorityFilter.addEventListener("change", renderTasks);


// 21. SORT TASKS

sortTasks.addEventListener("change", renderTasks);


// 22. DARK AND LIGHT MODE

function applyTheme(theme) {

    document.body.classList.toggle("dark", theme === "dark");

    themeToggle.textContent =
        theme === "dark" ? "☀️" : "🌙";

    themeToggle.setAttribute(
        "aria-label",
        theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
    );

}


const savedTheme = localStorage.getItem("taskTheme") || "light";

applyTheme(savedTheme);


themeToggle.addEventListener("click", function() {

    const newTheme = document.body.classList.contains("dark")
        ? "light"
        : "dark";

    localStorage.setItem("taskTheme", newTheme);

    applyTheme(newTheme);

});


// 23. INITIALIZE APPLICATION

displayCurrentDate();

renderTasks();


