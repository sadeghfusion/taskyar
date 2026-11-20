
const STORAGE_KEY = "takhfyar_final_v1";

let data = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
    classes: [],
    tasks: [],
    students: []
};

let currentUser = null;
let currentSection = "dashboard";

const $ = (id) => document.getElementById(id);

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function today() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

$("loginRole").addEventListener("change", () => {
    const isStudent = $("loginRole").value === "student";
    $("classCodeGroup").classList.toggle("hidden", !isStudent);
});

function login() {
    const role = $("loginRole").value;
    const name = $("loginName").value.trim();
    const code = $("loginCode").value.trim();

    if (!name) {
        alert("لطفاً نام خود را وارد کنید");
        return;
    }

    if (role === "student") {
        if (!code) {
            alert("لطفاً کد کلاس را وارد کنید");
            return;
        }

        const cls = data.classes.find(c => c.code === code);

        if (!cls) {
            alert("کلاس پیدا نشد! کد کلاس را بررسی کنید.");
            return;
        }

        let student = data.students.find(s =>
            s.name === name && s.classId === cls.id
        );

        if (!student) {
            student = {
                id: Date.now(),
                name,
                classId: cls.id
            };

            data.students.push(student);
            saveData();
        }

        currentUser = {
            role: "student",
            name,
            classId: cls.id
        };
    } else {
        currentUser = {
            role: "teacher",
            name
        };
    }

    $("loginPage").classList.add("hidden");
    $("mainPage").classList.remove("hidden");

    initializeApp();
}

function logout() {
    currentUser = null;

    $("mainPage").classList.add("hidden");
    $("loginPage").classList.remove("hidden");

    $("loginName").value = "";
    $("loginCode").value = "";
}

function initializeApp() {
    $("userName").textContent = currentUser.name;

    $("userRole").textContent =
        currentUser.role === "teacher" ? "معلم" : "دانش‌آموز";

    $("welcomeText").textContent = `سلام ${currentUser.name} 👋`;

    $("today").textContent = new Date().toLocaleDateString("fa-IR", {
        year: "numeric",
        month: "long",
        day: "numeric"
    });

    document.querySelectorAll(".teacher-only").forEach(el => {
        el.classList.toggle("hidden", currentUser.role !== "teacher");
    });

    renderAll();
    showSection("dashboard");
}

function showSection(section) {
    if (!currentUser) return;

    if (
        currentUser.role !== "teacher" &&
        ["classes", "reports"].includes(section)
    ) {
        return;
    }

    currentSection = section;

    document.querySelectorAll(".section").forEach(el => {
        el.classList.remove("active");
    });

    $(section)?.classList.add("active");

    document.querySelectorAll(".nav-btn").forEach(el => {
        el.classList.remove("active");
    });

    const nav = document.querySelector(`.nav-btn[onclick*="${section}"]`);
    if (nav) nav.classList.add("active");

    const titles = {
        dashboard: "داشبورد",
        tasks: "تکالیف فعال",
        completed: "تکالیف انجام‌شده",
        classes: "مدیریت کلاس‌ها",
        reports: "گزارش‌ها"
    };

    $("pageTitle").textContent = titles[section] || "تکلیف‌یار";
}

function addClass() {
    if (currentUser?.role !== "teacher") return;

    const name = $("className").value.trim();
    const code = $("classCode").value.trim();

    if (!name || !code) {
        alert("نام و کد کلاس را وارد کنید");
        return;
    }

    if (data.classes.some(c => c.code === code)) {
        alert("این کد کلاس قبلاً استفاده شده است");
        return;
    }

    data.classes.push({
        id: Date.now(),
        name,
        code,
        teacher: currentUser.name
    });

    saveData();

    $("className").value = "";
    $("classCode").value = "";

    renderAll();

    alert("کلاس با موفقیت ساخته شد!");
}

function deleteClass(id) {
    if (currentUser?.role !== "teacher") return;

    if (!confirm("آیا از حذف کلاس و تکالیف مرتبط مطمئن هستید؟")) {
        return;
    }

    data.classes = data.classes.filter(c => c.id !== id);
    data.tasks = data.tasks.filter(t => t.classId !== id);
    data.students = data.students.filter(s => s.classId !== id);

    saveData();
    renderAll();
}

function openModal() {
    if (currentUser?.role !== "teacher") return;

    renderClassOptions();

    if (data.classes.filter(c => c.teacher === currentUser.name).length === 0) {
        alert("ابتدا یک کلاس ایجاد کنید");
        showSection("classes");
        return;
    }

    $("taskModal").classList.remove("hidden");
}

function closeModal() {
    $("taskModal").classList.add("hidden");
}

function addTask(event) {
    event.preventDefault();

    if (currentUser?.role !== "teacher") return;

    const title = $("newTaskTitle").value.trim();
    const subject = $("newTaskSubject").value.trim();
    const classId = Number($("newTaskClass").value);
    const date = $("newTaskDate").value;
    const description = $("newTaskDescription").value.trim();

    if (!title || !subject || !classId || !date) {
        alert("لطفاً اطلاعات ضروری را کامل وارد کنید");
        return;
    }

    const cls = data.classes.find(c =>
        c.id === classId && c.teacher === currentUser.name
    );

    if (!cls) {
        alert("کلاس موردنظر پیدا نشد");
        return;
    }

    data.tasks.push({
        id: Date.now(),
        title,
        subject,
        classId,
        className: cls.name,
        date,
        description,
        teacher: currentUser.name,
        completedBy: []
    });

    saveData();
    closeModal();
    renderAll();

    $("newTaskTitle").value = "";
    $("newTaskSubject").value = "";
    $("newTaskClass").value = "";
    $("newTaskDate").value = "";
    $("newTaskDescription").value = "";

    alert("تکلیف با موفقیت ثبت شد");
}

function completeTask(id) {
    if (currentUser?.role !== "student") return;

    const task = data.tasks.find(t =>
        t.id === id && t.classId === currentUser.classId
    );

    if (!task) return;

    if (!task.completedBy.includes(currentUser.name)) {
        task.completedBy.push(currentUser.name);
    }

    saveData();
    renderAll();
}

function deleteTask(id) {
    if (currentUser?.role !== "teacher") return;

    if (!confirm("از حذف این تکلیف مطمئن هستید؟")) return;

    data.tasks = data.tasks.filter(t =>
        t.id !== id && t.teacher === currentUser.name
    );

    saveData();
    renderAll();
}

function getUserTasks() {
    if (!currentUser) return [];

    if (currentUser.role === "student") {
        return data.tasks.filter(t => t.classId === currentUser.classId);
    }

    return data.tasks.filter(t => t.teacher === currentUser.name);
}

function isCompleted(task) {
    if (currentUser.role === "student") {
        return task.completedBy.includes(currentUser.name);
    }

    const students = data.students.filter(s =>
        s.classId === task.classId
    );

    return students.length > 0 &&
        students.every(s => task.completedBy.includes(s.name));
}

function isOverdue(task) {
    return !isCompleted(task) && task.date < today();
}

function renderAll() {
    if (!currentUser) return;

    renderTasks();
    renderDashboard();
    renderClasses();
    renderClassOptions();
    renderReports();
}

function renderTasks() {
    const tasks = getUserTasks();

    const pending = tasks.filter(t => !isCompleted(t));
    const completed = tasks.filter(t => isCompleted(t));

    $("taskList").innerHTML = "";
    $("completedList").innerHTML = "";

    if (pending.length === 0) {
        $("taskList").innerHTML =
            `<div class="empty">تکلیف باقی‌مانده‌ای وجود ندارد 🎉</div>`;
    }

    if (completed.length === 0) {
        $("completedList").innerHTML =
            `<div class="empty">هنوز تکلیفی تکمیل نشده است.</div>`;
    }

    pending.forEach(task => {
        $("taskList").appendChild(createTaskCard(task, false));
    });

    completed.forEach(task => {
        $("completedList").appendChild(createTaskCard(task, true));
    });
}

function createTaskCard(task, completed) {
    const card = document.createElement("div");

    card.className = "task-card";

    if (completed) {
        card.classList.add("completed-card");
    }

    const overdue = isOverdue(task);
    const students = data.students.filter(s => s.classId === task.classId);

    const doneCount = students.filter(s =>
        task.completedBy.includes(s.name)
    ).length;

    card.innerHTML = `
        <span class="subject-badge">${escapeHTML(task.subject)}</span>
        <h3>${escapeHTML(task.title)}</h3>
        <p>🏫 کلاس: ${escapeHTML(task.className)}</p>
        <p class="deadline ${overdue ? "overdue-label" : ""}">
            📅 مهلت: ${escapeHTML(task.date)}
            ${overdue ? " (مهلت گذشته)" : ""}
        </p>
        ${task.description ? `<p>${escapeHTML(task.description)}</p>` : ""}
        ${
            currentUser.role === "teacher"
            ? `<p>👥 تکمیل‌شده: ${doneCount} از ${students.length} نفر</p>`
            : ""
        }
        <div class="task-actions">
            ${
                currentUser.role === "student" && !completed
                ? `<button class="done-btn" data-action="done">✓ انجام شد</button>`
                : ""
            }
            ${
                currentUser.role === "teacher"
                ? `<button class="delete-btn" data-action="delete">🗑 حذف</button>`
                : ""
            }
        </div>
    `;

    const doneButton = card.querySelector('[data-action="done"]');

    if (doneButton) {
        doneButton.onclick = () => completeTask(task.id);
    }

    const deleteButton = card.querySelector('[data-action="delete"]');

    if (deleteButton) {
        deleteButton.onclick = () => deleteTask(task.id);
    }

    return card;
}

function renderDashboard() {
    const tasks = getUserTasks();

    const completed = tasks.filter(t => isCompleted(t));
    const pending = tasks.filter(t => !isCompleted(t));
    const overdue = pending.filter(t => isOverdue(t));

    $("totalCount").textContent = tasks.length;
    $("pendingCount").textContent = pending.length;
    $("completedCount").textContent = completed.length;
    $("overdueCount").textContent = overdue.length;

    const percentage = tasks.length
        ? Math.round((completed.length / tasks.length) * 100)
        : 0;

    $("progressBar").style.width = percentage + "%";
    $("progressText").textContent = `${percentage}% تکمیل شده`;

    const recent = [...pending]
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 5);

    $("recentTasks").innerHTML = recent.length
        ? recent.map(t => `
            <div class="recent-item">
                <strong>${escapeHTML(t.title)}</strong>
                <small>${escapeHTML(t.subject)} — ${escapeHTML(t.date)}</small>
            </div>
        `).join("")
        : `<div class="empty">همه تکالیف انجام شده‌اند 🎉</div>`;
}

function renderClasses() {
    if (currentUser.role !== "teacher") return;

    const myClasses = data.classes.filter(c =>
        c.teacher === currentUser.name
    );

    $("classList").innerHTML = "";

    if (myClasses.length === 0) {
        $("classList").innerHTML =
            `<div class="empty">هنوز کلاسی ایجاد نکرده‌اید.</div>`;
        return;
    }

    myClasses.forEach(cls => {
        const students = data.students.filter(s =>
            s.classId === cls.id
        );

        const taskCount = data.tasks.filter(t =>
            t.classId === cls.id
        ).length;

        const card = document.createElement("div");
        card.className = "class-card";

        card.innerHTML = `
            <h3>${escapeHTML(cls.name)}</h3>
            <p>🔑 کد کلاس: <strong>${escapeHTML(cls.code)}</strong></p>
            <p>👨‍🎓 تعداد دانش‌آموز: ${students.length}</p>
            <p>📝 تعداد تکالیف: ${taskCount}</p>
            <button data-delete-class>حذف کلاس</button>
        `;

        card.querySelector("[data-delete-class]").onclick = () =>
            deleteClass(cls.id);

        $("classList").appendChild(card);
    });
}

function renderClassOptions() {
    if (!currentUser || currentUser.role !== "teacher") return;

    const myClasses = data.classes.filter(c =>
        c.teacher === currentUser.name
    );

    $("newTaskClass").innerHTML = `
        <option value="">انتخاب کلاس</option>
        ${myClasses.map(c => `
            <option value="${c.id}">${escapeHTML(c.name)}</option>
        `).join("")}
    `;
}

function renderReports() {
    if (!currentUser || currentUser.role !== "teacher") return;

    const select = $("reportClass");
    const previousValue = select.value;

    const myClasses = data.classes.filter(c =>
        c.teacher === currentUser.name
    );

    select.innerHTML = `
        <option value="">انتخاب کلاس</option>
        ${myClasses.map(c => `
            <option value="${c.id}">${escapeHTML(c.name)}</option>
        `).join("")}
    `;

    if (myClasses.some(c => String(c.id) === previousValue)) {
        select.value = previousValue;
    }

    const cls = myClasses.find(c =>
        c.id === Number(select.value)
    );

    if (!cls) {
        $("reportList").innerHTML =
            `<div class="empty">برای مشاهده گزارش، کلاس را انتخاب کنید.</div>`;
        return;
    }

    const students = data.students.filter(s =>
        s.classId === cls.id
    );

    const tasks = data.tasks.filter(t =>
        t.classId === cls.id
    );

    $("reportList").innerHTML = "";

    if (students.length === 0) {
        $("reportList").innerHTML =
            `<div class="empty">هنوز دانش‌آموزی وارد این کلاس نشده است.</div>`;
        return;
    }

    students.forEach(student => {
        const completed = tasks.filter(t =>
            t.completedBy.includes(student.name)
        ).length;

        const pending = tasks.length - completed;

        const card = document.createElement("div");
        card.className = "report-card";

        card.innerHTML = `
            <h3>👤 ${escapeHTML(student.name)}</h3>
            <p>تکمیل‌شده: ${completed} از ${tasks.length}</p>
            <p>باقی‌مانده: ${pending}</p>
            <div class="report-row">
                <span>وضعیت</span>
                <span class="report-status ${pending === 0 ? "status-done" : "status-pending"}">
                    ${pending === 0 ? "تکمیل همه تکالیف" : "دارای تکلیف"}
                </span>
            </div>
        `;

        $("reportList").appendChild(card);
    });
}
