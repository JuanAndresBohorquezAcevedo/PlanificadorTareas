const taskManager = new TaskManager();
console.log("TaskManager inicial:", taskManager.tasks);

taskManager.render();

const formNuevaTarea = document.querySelector("#formNuevaTarea");
const alertaError = document.querySelector("#alertaError");
const mensajeError = document.querySelector("#mensajeError");
const alertaExito = document.querySelector("#alertaExito");
const mensajeExito = document.querySelector("#mensajeExito");
const listaTareas = document.querySelector("#listaTareas");

const tituloTareaInput = document.querySelector("#tituloTarea");
const MAX_TITLE_LEN = 80;
const descripcionTareaInput = document.querySelector("#descripcionTarea");
const fechaLimiteInput = document.querySelector("#fechaLimite");
const prioridadTareaSelect = document.querySelector("#prioridadTarea");
const categoriaTareaInput = document.querySelector("#categoriaTarea");

const modalNuevaTareaEl = document.querySelector("#modalNuevaTarea");
const modalNuevaTareaLabel = document.querySelector("#modalNuevaTareaLabel");
const btnSubmitTarea = document.querySelector("#btnSubmitTarea");

const modalConfirmarEliminarEl = document.querySelector("#modalConfirmarEliminar");
const btnConfirmarEliminar = document.querySelector("#btnConfirmarEliminar");
const textoConfirmarEliminar = document.querySelector("#textoConfirmarEliminar");
const toastExitoEl = document.querySelector("#toastExito");
const toastExitoMensaje = document.querySelector("#toastExitoMensaje");

let modoEdicion = false;
let taskIdEnEdicion = null;

let taskIdAEliminar = null;
let nombreTareaAEliminar = "";

function fechaHoyISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

function aplicarMinFecha() {
    if (!fechaLimiteInput) return;
    const hoy = fechaHoyISO();
    fechaLimiteInput.setAttribute("min", hoy);
    if (!modoEdicion && fechaLimiteInput.value && fechaLimiteInput.value < hoy) {
        fechaLimiteInput.value = "";
    }
}

aplicarMinFecha();


function mostrarToastExito(mensaje) {
    if (!toastExitoEl || !toastExitoMensaje) return;
    toastExitoMensaje.textContent = mensaje;
    const toast = bootstrap.Toast.getOrCreateInstance(toastExitoEl, { delay: 2500 });
    toast.show();
}

function validFormFieldInput(data) {
    let isValid = true;

    if (!data.name || data.name.trim() === "") {
        tituloTareaInput.classList.add("is-invalid");
        isValid = false;
    } else if (data.name.trim().length > MAX_TITLE_LEN) {
        tituloTareaInput.classList.add("is-invalid");
        isValid = false;
        if (mensajeError) {
            mensajeError.textContent = "El título no puede superar " + MAX_TITLE_LEN + " caracteres.";
        }
    } else {
        tituloTareaInput.classList.remove("is-invalid");
    }

    if (!data.description || data.description.trim() === "") {
        descripcionTareaInput.classList.add("is-invalid");
        isValid = false;
    } else {
        descripcionTareaInput.classList.remove("is-invalid");
    }

    if (!data.dueDate || data.dueDate.trim() === "") {
        fechaLimiteInput.classList.add("is-invalid");
        isValid = false;
    } else if (!modoEdicion && data.dueDate < fechaHoyISO()) {
        fechaLimiteInput.classList.add("is-invalid");
        isValid = false;
        if (mensajeError) {
            mensajeError.textContent = "La fecha de entrega no puede ser anterior a hoy.";
        }
    } else if (modoEdicion && data.dueDate < fechaHoyISO()) {
        fechaLimiteInput.classList.remove("is-invalid");
    } else {
        fechaLimiteInput.classList.remove("is-invalid");
    }

    if (!data.priority || data.priority.trim() === "") {
        prioridadTareaSelect.classList.add("is-invalid");
        isValid = false;
    } else {
        prioridadTareaSelect.classList.remove("is-invalid");
    }

    if (!data.category || data.category.trim() === "") {
        categoriaTareaInput.classList.add("is-invalid");
        isValid = false;
    } else {
        categoriaTareaInput.classList.remove("is-invalid");
    }

    return isValid;
}

function limpiarFormulario() {
    formNuevaTarea.reset();
    alertaError.classList.add("d-none");
    alertaExito.classList.add("d-none");
    [tituloTareaInput, descripcionTareaInput, fechaLimiteInput, prioridadTareaSelect, categoriaTareaInput]
        .forEach(el => el.classList.remove("is-invalid"));
}

function ponerModoCrear() {
    modoEdicion = false;
    taskIdEnEdicion = null;
    modalNuevaTareaLabel.textContent = "Nueva tarea";
    btnSubmitTarea.innerHTML = '<i class="bi bi-plus-lg me-1"></i> Agregar tarea';
    limpiarFormulario();
    aplicarMinFecha();
}

function ponerModoEditar(task) {
    modoEdicion = true;
    taskIdEnEdicion = task.id;
    modalNuevaTareaLabel.textContent = "Editar tarea";
    btnSubmitTarea.innerHTML = '<i class="bi bi-check-lg me-1"></i> Guardar cambios';

    tituloTareaInput.value = task.name || "";
    descripcionTareaInput.value = task.description || "";
    fechaLimiteInput.value = task.dueDate || "";
    prioridadTareaSelect.value = task.priority || "";
    categoriaTareaInput.value = task.category || "";

    aplicarMinFecha();
    if (task.dueDate && task.dueDate < fechaHoyISO()) {
        fechaLimiteInput.removeAttribute("min");
    }

    alertaError.classList.add("d-none");
    alertaExito.classList.add("d-none");
    [tituloTareaInput, descripcionTareaInput, fechaLimiteInput, prioridadTareaSelect, categoriaTareaInput]
        .forEach(el => el.classList.remove("is-invalid"));
}

function abrirModalEditar(taskId) {
    const task = taskManager.getTaskById(taskId);
    if (!task) return;

    ponerModoEditar(task);
    const modal = bootstrap.Modal.getOrCreateInstance(modalNuevaTareaEl);
    modal.show();
}

function pedirConfirmacionEliminar(taskId, nombreTarea) {
    taskIdAEliminar = taskId;
    nombreTareaAEliminar = nombreTarea || "esta tarea";

    let nombreVisible = nombreTareaAEliminar;
    if (nombreVisible.length > 80) {
        nombreVisible = nombreVisible.slice(0, 77) + "...";
    }
    textoConfirmarEliminar.textContent =
        '¿Estás seguro de que deseas eliminar la tarea "' + nombreVisible + '"?';

    const modal = bootstrap.Modal.getOrCreateInstance(modalConfirmarEliminarEl);
    modal.show();
}

function aplicarFiltros() {
    taskManager.render();
}

document.querySelectorAll(
    'input[name="filtroEstado"], input[name="filtroFecha"], input[name="filtroPrioridad"], input[name="filtroCategoria"]'
).forEach(radio => {
    radio.addEventListener("change", aplicarFiltros);
});

listaTareas.addEventListener("click", function (event) {
    const btnEliminar = event.target.closest(".delete-button, .btn-eliminar");
    if (btnEliminar) {
        event.preventDefault();
        event.stopPropagation();

        const tarjeta = btnEliminar.closest("[data-task-id]");
        if (!tarjeta) return;

        const taskId = Number(tarjeta.dataset.taskId);
        const tituloEl = tarjeta.querySelector(".task-card-title");
        const nombre = tituloEl ? tituloEl.textContent.trim() : "esta tarea";

        pedirConfirmacionEliminar(taskId, nombre);
        return;
    }

    const btnEditar = event.target.closest(".edit-button");
    if (btnEditar) {
        event.preventDefault();
        event.stopPropagation();

        const tarjeta = btnEditar.closest("[data-task-id]");
        if (!tarjeta) return;

        const taskId = Number(tarjeta.dataset.taskId);
        abrirModalEditar(taskId);
        return;
    }
});

listaTareas.addEventListener("change", function (event) {
    const checkbox = event.target.closest('input[type="checkbox"].form-check-input');
    if (!checkbox) return;

    const tarjeta = checkbox.closest("[data-task-id]");
    if (!tarjeta) return;

    const taskId = Number(tarjeta.dataset.taskId);
    const nuevoStatus = checkbox.checked ? "completada" : "pendiente";

    taskManager.updateTaskStatus(taskId, nuevoStatus);
    taskManager.save();
    taskManager.render();
});

btnConfirmarEliminar.addEventListener("click", function () {
    if (taskIdAEliminar === null) return;

    taskManager.deleteTask(taskIdAEliminar);
    taskManager.save();
    taskManager.render();

    const modal = bootstrap.Modal.getInstance(modalConfirmarEliminarEl);
    if (modal) modal.hide();

    mostrarToastExito('Tarea "' + nombreTareaAEliminar + '" eliminada correctamente.');

    taskIdAEliminar = null;
    nombreTareaAEliminar = "";
});

function limpiarErrorAlEscribir(input) {
    input.addEventListener("input", function () {
        if (input.value.trim() !== "") input.classList.remove("is-invalid");
    });
    input.addEventListener("change", function () {
        if (input.value.trim() !== "") input.classList.remove("is-invalid");
    });
}

limpiarErrorAlEscribir(tituloTareaInput);
limpiarErrorAlEscribir(descripcionTareaInput);
limpiarErrorAlEscribir(fechaLimiteInput);
limpiarErrorAlEscribir(prioridadTareaSelect);
limpiarErrorAlEscribir(categoriaTareaInput);

modalNuevaTareaEl.addEventListener("hidden.bs.modal", function () {
    ponerModoCrear();
});

document.querySelector('[data-bs-target="#modalNuevaTarea"]')?.addEventListener("click", function () {
    ponerModoCrear();
});

formNuevaTarea.addEventListener("submit", function (event) {
    event.preventDefault();

    alertaExito.classList.add("d-none");

    const name = tituloTareaInput.value.trim();
    const description = descripcionTareaInput.value.trim();
    const dueDate = fechaLimiteInput.value;
    const priority = prioridadTareaSelect.value;
    const category = categoriaTareaInput.value;

    const formData = { name, description, dueDate, priority, category };

    if (!validFormFieldInput(formData)) {
        mensajeError.textContent = "Por favor completa los campos marcados en rojo.";
        alertaError.classList.remove("d-none");
        return;
    }

    alertaError.classList.add("d-none");

    if (modoEdicion && taskIdEnEdicion !== null) {
        taskManager.updateTask(taskIdEnEdicion, name, description, dueDate, priority, category);
        taskManager.save();
        taskManager.render();

        mostrarToastExito('Tarea "' + name + '" actualizada correctamente.');

        const modal = bootstrap.Modal.getInstance(modalNuevaTareaEl);
        if (modal) modal.hide();
    } else {
        taskManager.addTask(name, description, dueDate, "pendiente", priority, category);
        taskManager.save();
        taskManager.render();

        mostrarToastExito('¡Tarea "' + name + '" creada correctamente!');

        limpiarFormulario();
        tituloTareaInput.focus();
    }
});
