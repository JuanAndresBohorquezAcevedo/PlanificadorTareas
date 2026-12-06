class TaskManager {
    constructor(currentId = 0) {
        this.tasks = [];
        this.currentId = currentId;
        this.load();
    }

    addTask(name, description, dueDate, status = "pendiente", priority = "media", category = "personal") {
        this.currentId++;

        this.tasks.push({
            id: this.currentId,
            name: name,
            description: description,
            dueDate: dueDate,
            status: status,
            priority: priority,
            category: category
        });
    }

    updateTask(taskId, name, description, dueDate, priority, category) {
        const task = this.getTaskById(taskId);
        if (!task) return false;

        task.name = name;
        task.description = description;
        task.dueDate = dueDate;
        task.priority = priority;
        task.category = category;
        return true;
    }

    deleteTask(taskId) {
        this.tasks = this.tasks.filter(task => task.id !== taskId);
    }

    updateTaskStatus(taskId, status) {
        for (let task of this.tasks) {
            if (task.id === taskId) {
                task.status = status;
                break;
            }
        }
    }

    getTaskById(taskId) {
        return this.tasks.find(task => task.id === taskId);
    }

    save() {
        const data = {
            tasks: this.tasks,
            currentId: this.currentId
        };
        localStorage.setItem("tasks", JSON.stringify(data));
    }

    load() {
        const stored = localStorage.getItem("tasks");
        if (stored) {
            try {
                const data = JSON.parse(stored);
                this.tasks = data.tasks || [];
                this.currentId = data.currentId || 0;
            } catch (e) {
                console.error("Error al cargar tareas desde localStorage:", e);
                this.tasks = [];
                this.currentId = 0;
            }
        }
    }

    isCompletada(status) {
        return status === "completada" || status === "DONE";
    }

    isVencida(task) {
        if (!task.dueDate || this.isCompletada(task.status)) return false;
        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);
        const fecha = new Date(task.dueDate + "T00:00:00");
        fecha.setHours(0, 0, 0, 0);
        return fecha < hoy;
    }

    getFilteredTasks(filters) {
        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);

        const inicioSemana = new Date(hoy);
        const diaSemana = hoy.getDay();
        const diffLunes = diaSemana === 0 ? -6 : 1 - diaSemana;
        inicioSemana.setDate(hoy.getDate() + diffLunes);

        const finSemana = new Date(inicioSemana);
        finSemana.setDate(inicioSemana.getDate() + 6);

        return this.tasks.filter(task => {
            if (filters.estado === "pendientes") {
                if (this.isCompletada(task.status)) return false;
            } else if (filters.estado === "completadas") {
                if (!this.isCompletada(task.status)) return false;
            }

            if (filters.prioridad !== "todas" && task.priority !== filters.prioridad) {
                return false;
            }

            if (filters.categoria !== "todas") {
                const cat = (task.category || "").toLowerCase();
                if (cat !== filters.categoria) return false;
            }

            if (filters.fecha !== "todas") {
                if (!task.dueDate) return false;

                const fechaTarea = new Date(task.dueDate + "T00:00:00");
                fechaTarea.setHours(0, 0, 0, 0);

                if (filters.fecha === "hoy") {
                    if (fechaTarea.getTime() !== hoy.getTime()) return false;
                } else if (filters.fecha === "esta-semana") {
                    if (fechaTarea < inicioSemana || fechaTarea > finSemana) return false;
                } else if (filters.fecha === "vencidas") {
                    if (fechaTarea >= hoy || this.isCompletada(task.status)) return false;
                }
            }

            return true;
        });
    }

    createTaskHtml(task) {
        const fechaTexto = this.formatearFecha(task.dueDate);
        const prioridadTexto = this.capitalizar(task.priority);
        const categoriaTexto = this.capitalizar(task.category);
        const isCompletada = this.isCompletada(task.status);
        const isVencida = this.isVencida(task);
        const checkedAttr = isCompletada ? "checked" : "";
        let estadoClass = "tarea-pendiente";
        let estadoLabel = "Por hacer";
        let estadoBadgeClass = "estado-pendiente";
        if (isCompletada) {
            estadoClass = "tarea-completada";
            estadoLabel = "Hecha";
            estadoBadgeClass = "estado-hecha";
        } else if (isVencida) {
            estadoClass = "tarea-vencida";
            estadoLabel = "Vencida";
            estadoBadgeClass = "estado-vencida";
        }

        const prioridadClass = {
            alta: "etiqueta-prioridad-alta",
            media: "etiqueta-prioridad-media",
            baja: "etiqueta-prioridad-baja"
        }[task.priority] || "etiqueta-atributo";


        return `
            <div class="border rounded-3 task-card ${estadoClass}"
                 data-task-card="true"
                 data-task-id="${task.id}"
                 data-status="${task.status || "pendiente"}"
                 data-priority="${task.priority}"
                 data-category="${(task.category || "").toLowerCase()}"
                 data-fecha="${task.dueDate}">

                <div class="task-card-header">
                    <input class="form-check-input flex-shrink-0 mt-1" type="checkbox"
                           title="Marcar como completada" ${checkedAttr} />

                    <div class="task-card-title ${isCompletada ? "text-decoration-line-through text-muted" : ""}"
                         title="${this.escapeHtml(task.name)}">
                        ${this.escapeHtml(task.name)}
                    </div>

                    <div class="task-card-actions">
                                                <button class="btn btn-sm btn-task-action edit-button" type="button" title="Editar">
                            <i class="bi bi-pencil"></i>
                        </button>
                        <button class="btn btn-sm btn-task-action btn-eliminar delete-button" type="button" title="Eliminar">
                            <i class="bi bi-trash"></i>
                        </button>
                        <button class="btn btn-sm btn-task-action" type="button"
                                data-bs-toggle="collapse"
                                data-bs-target="#desc-tarea-${task.id}"
                                aria-expanded="false"
                                aria-controls="desc-tarea-${task.id}"
                                title="Ver descripción">
                            <i class="bi bi-chevron-down"></i>
                        </button>
                    </div>
                </div>

                <div class="task-card-meta">
                    <span class="badge rounded-pill estado-badge ${estadoBadgeClass}">
                        <span class="estado-dot"></span>${estadoLabel}
                    </span>
                    <span class="badge rounded-pill px-2 py-1 etiqueta-atributo etiqueta-fecha">
                        <i class="bi bi-calendar3 me-1"></i>${fechaTexto}
                    </span>
                    <span class="badge rounded-pill px-2 py-1 etiqueta-atributo etiqueta-categoria">
                        <i class="bi bi-tag me-1"></i>${categoriaTexto}
                    </span>
                    <span class="badge rounded-pill px-2 py-1 etiqueta-atributo ${prioridadClass}">
                        <i class="bi bi-flag me-1"></i>${prioridadTexto}
                    </span>
                </div>

                <div class="collapse" id="desc-tarea-${task.id}">
                    <div class="task-card-body">
                        <div class="desc-texto">${this.escapeHtml(task.description) || "Sin descripción"}</div>
                    </div>
                </div>
            </div>
        `;
    }

    render(filters = null) {
        const listaTareas = document.querySelector("#listaTareas");
        if (!listaTareas) return;

        if (!filters) {
            filters = this.leerFiltrosDelDOM();
        }

        const tareasFiltradas = this.getFilteredTasks(filters);

        listaTareas.innerHTML = "";

        if (this.tasks.length === 0) {
            listaTareas.innerHTML = `
                <div class="text-center text-muted py-5 empty-state">
                    <i class="bi bi-inbox fs-1 d-block mb-2"></i>
                    <p class="mb-0">No hay tareas. ¡Crea una nueva!</p>
                </div>
            `;
            return;
        }

        if (tareasFiltradas.length === 0) {
            listaTareas.innerHTML = `
                <div class="text-center text-muted py-5 empty-state">
                    <i class="bi bi-funnel fs-1 d-block mb-2"></i>
                    <p class="mb-0">No hay tareas que coincidan con los filtros.</p>
                </div>
            `;
            return;
        }

        const sorted = [...tareasFiltradas].sort((a, b) => {
            if (a.dueDate !== b.dueDate) {
                return (a.dueDate || "").localeCompare(b.dueDate || "");
            }
            return a.id - b.id;
        });

        for (const task of sorted) {
            listaTareas.insertAdjacentHTML("beforeend", this.createTaskHtml(task));
        }
    }

    leerFiltrosDelDOM() {
        const estado = document.querySelector('input[name="filtroEstado"]:checked')?.value || "todas";
        const fecha = document.querySelector('input[name="filtroFecha"]:checked')?.value || "todas";
        const prioridad = document.querySelector('input[name="filtroPrioridad"]:checked')?.value || "todas";
        const categoria = document.querySelector('input[name="filtroCategoria"]:checked')?.value || "todas";

        return { estado, fecha, prioridad, categoria };
    }

    formatearFecha(fechaISO) {
        if (!fechaISO) return "Sin fecha";

        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);

        const fecha = new Date(fechaISO + "T00:00:00");
        const diffDias = Math.round((fecha - hoy) / (1000 * 60 * 60 * 24));

        if (diffDias === 0) return "Hoy";
        if (diffDias === 1) return "Mañana";
        if (diffDias === -1) return "Ayer";

        return fecha.toLocaleDateString("es-ES", { day: "numeric", month: "short" });
    }

    capitalizar(texto) {
        if (!texto) return "";
        return texto.charAt(0).toUpperCase() + texto.slice(1).toLowerCase();
    }

    escapeHtml(text) {
        if (!text) return "";
        const div = document.createElement("div");
        div.textContent = text;
        return div.innerHTML;
    }
}
