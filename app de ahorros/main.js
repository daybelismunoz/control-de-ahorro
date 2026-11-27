// Clave única para guardar y leer los datos en LocalStorage
const STORAGE_KEY = "unitec_app_ahorro_v1";

// Estructura base por defecto (respaldo si no hay datos previos o si falla fetch en local)
const DATOS_INICIALES = {
  metadatos: {
    version: "1.0.0",
    institucion: "UNITEC",
    proyecto: "Control y Administración de Ahorros"
  },
  metaAhorro: {
    nombre: "",
    montoObjetivo: 0
  },
  registros: []
};

// Estado global de la aplicación
let estadoApp = structuredClone(DATOS_INICIALES);

// Referencias a elementos del DOM
const dom = {
  // Tarjetas del panel principal
  saldoActual: document.getElementById("saldo-actual"),
  totalIngresos: document.getElementById("total-ingresos"),
  totalRetiros: document.getElementById("total-retiros"),
  textoMeta: document.getElementById("texto-meta"),
  barraMeta: document.getElementById("barra-meta"),
  porcentajeMeta: document.getElementById("porcentaje-meta"),

  // Formulario de meta
  formMeta: document.getElementById("form-meta"),
  nombreMeta: document.getElementById("nombre-meta"),
  montoMeta: document.getElementById("monto-meta"),
  mensajeMeta: document.getElementById("mensaje-meta"),

  // Formulario de movimientos
  formMovimiento: document.getElementById("form-movimiento"),
  movimientoId: document.getElementById("movimiento-id"),
  tipoMovimiento: document.getElementById("tipo-movimiento"),
  montoMovimiento: document.getElementById("monto-movimiento"),
  descripcionMovimiento: document.getElementById("descripcion-movimiento"),
  fechaMovimiento: document.getElementById("fecha-movimiento"),
  btnGuardarMovimiento: document.getElementById("btn-guardar-movimiento"),
  btnCancelarEdicion: document.getElementById("btn-cancelar-edicion"),
  mensajeMovimiento: document.getElementById("mensaje-movimiento"),

  // Filtros y tabla dinámica
  filtroTipo: document.getElementById("filtro-tipo"),
  buscarDescripcion: document.getElementById("buscar-descripcion"),
  cuerpoTabla: document.getElementById("cuerpo-tabla"),
  mensajeTablaVacia: document.getElementById("mensaje-tabla-vacia"),

  // Módulo de reportes y acciones
  reporteCantidad: document.getElementById("reporte-cantidad"),
  reportePromedioIngreso: document.getElementById("reporte-promedio-ingreso"),
  reporteRestanteMeta: document.getElementById("reporte-restante-meta"),
  btnExportarJson: document.getElementById("btn-exportar-json"),
  btnReiniciarDatos: document.getElementById("btn-reiniciar-datos")
};

/* =========================================================
   1. UTILIDADES DE SEGURIDAD Y FORMATO
   ========================================================= */

// Sanitiza cadenas eliminando etiquetas HTML/scripts y espacios sobrantes
function sanitizarTexto(texto) {
  return String(texto)
    .replace(/<[^>]*>/g, "")
    .replace(/[<>"'`]/g, "")
    .trim();
}

// Formatea números a moneda ($) con 2 decimales
function formatearMoneda(valor) {
  return new Intl.NumberFormat("es-VE", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2
  }).format(valor);
}

// Muestra mensajes de retroalimentación accesibles
function mostrarMensaje(elemento, texto, tipo = "exito") {
  elemento.textContent = texto;
  elemento.className = tipo === "error" ? "mensaje-error" : "mensaje-exito";
}

/* =========================================================
   2. PERSISTENCIA DE DATOS (LocalStorage + respaldo data.json)
   ========================================================= */

async function inicializarDatos() {
  const guardadoLocal = localStorage.getItem(STORAGE_KEY);

  if (guardadoLocal) {
    try {
      const parsed = JSON.parse(guardadoLocal);
      if (parsed && Array.isArray(parsed.registros) && parsed.metaAhorro) {
        estadoApp = parsed;
        return;
      }
    } catch (error) {
      console.warn("Datos locales corruptos, restaurando estructura base:", error);
    }
  }

  // Si no hay datos en LocalStorage, intenta cargar data.json como plantilla inicial
  try {
    const respuesta = await fetch("data.json");
    if (respuesta.ok) {
      const jsonInicial = await respuesta.json();
      estadoApp = {
        metadatos: jsonInicial.metadatos || DATOS_INICIALES.metadatos,
        metaAhorro: jsonInicial.metaAhorro || DATOS_INICIALES.metaAhorro,
        registros: Array.isArray(jsonInicial.registros) ? jsonInicial.registros : []
      };
    }
  } catch (error) {
    // En protocolo file:// algunos navegadores bloquean fetch; se usa DATOS_INICIALES sin romperse
    estadoApp = structuredClone(DATOS_INICIALES);
  }

  guardarEnLocalStorage();
}

function guardarEnLocalStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(estadoApp));
}

/* =========================================================
   3. LÓGICA DE NEGOCIO Y CÁLCULOS FINANCIEROS
   ========================================================= */

function calcularMetricas() {
  let totalIngresos = 0;
  let totalRetiros = 0;
  let cantidadIngresos = 0;

  for (const reg of estadoApp.registros) {
    if (reg.tipo === "ingreso") {
      totalIngresos += reg.monto;
      cantidadIngresos++;
    } else if (reg.tipo === "retiro") {
      totalRetiros += reg.monto;
    }
  }

  const saldo = totalIngresos - totalRetiros;
  const promedioIngreso = cantidadIngresos > 0 ? totalIngresos / cantidadIngresos : 0;

  const objetivo = Number(estadoApp.metaAhorro.montoObjetivo) || 0;
  let porcentajeMeta = 0;
  let restanteMeta = 0;

  if (objetivo > 0) {
    const saldoPositivo = Math.max(0, saldo);
    porcentajeMeta = Math.min(100, (saldoPositivo / objetivo) * 100);
    restanteMeta = Math.max(0, objetivo - saldoPositivo);
  }

  return {
    saldo,
    totalIngresos,
    totalRetiros,
    promedioIngreso,
    objetivo,
    porcentajeMeta,
    restanteMeta,
    totalOperaciones: estadoApp.registros.length
  };
}

/* =========================================================
   4. RENDERIZADO DE INTERFAZ (DOM NATIVO)
   ========================================================= */

function renderizarTodo() {
  const metricas = calcularMetricas();

  // Actualizar tarjetas del panel principal
  dom.saldoActual.textContent = formatearMoneda(metricas.saldo);
  dom.totalIngresos.textContent = formatearMoneda(metricas.totalIngresos);
  dom.totalRetiros.textContent = formatearMoneda(metricas.totalRetiros);

  // Actualizar progreso de meta
  if (metricas.objetivo > 0 && estadoApp.metaAhorro.nombre) {
    dom.textoMeta.textContent = `${estadoApp.metaAhorro.nombre} (${formatearMoneda(metricas.objetivo)})`;
    dom.barraMeta.value = metricas.porcentajeMeta;
    dom.porcentajeMeta.textContent = `${metricas.porcentajeMeta.toFixed(1)}%`;
  } else {
    dom.textoMeta.textContent = "Sin meta definida";
    dom.barraMeta.value = 0;
    dom.porcentajeMeta.textContent = "0%";
  }

  // Sincronizar campos del formulario de meta
  dom.nombreMeta.value = estadoApp.metaAhorro.nombre || "";
  dom.montoMeta.value = metricas.objetivo > 0 ? metricas.objetivo : "";

  // Actualizar módulo de reportes
  dom.reporteCantidad.textContent = String(metricas.totalOperaciones);
  dom.reportePromedioIngreso.textContent = formatearMoneda(metricas.promedioIngreso);
  dom.reporteRestanteMeta.textContent = formatearMoneda(metricas.restanteMeta);

  // Renderizar tabla filtrada
  renderizarTabla();
}

function renderizarTabla() {
  const filtroTipo = dom.filtroTipo.value;
  const textoBusqueda = sanitizarTexto(dom.buscarDescripcion.value).toLowerCase();

  const registrosFiltrados = estadoApp.registros.filter((reg) => {
    const coincideTipo = filtroTipo === "todos" || reg.tipo === filtroTipo;
    const coincideTexto = reg.descripcion.toLowerCase().includes(textoBusqueda);
    return coincideTipo && coincideTexto;
  });

  // Limpiar cuerpo de tabla de forma segura
  dom.cuerpoTabla.innerHTML = "";

  if (registrosFiltrados.length === 0) {
    dom.mensajeTablaVacia.hidden = false;
    return;
  }

  dom.mensajeTablaVacia.hidden = true;

  // Ordenar del más reciente al más antiguo
  const ordenados = [...registrosFiltrados].sort((a, b) => b.fecha.localeCompare(a.fecha));

  ordenados.forEach((reg) => {
    const fila = document.createElement("tr");

    const tdFecha = document.createElement("td");
    tdFecha.textContent = reg.fecha;

    const tdTipo = document.createElement("td");
    tdTipo.textContent = reg.tipo === "ingreso" ? "Ingreso / Ahorro" : "Retiro / Gasto";

    const tdDescripcion = document.createElement("td");
    tdDescripcion.textContent = reg.descripcion;

    const tdMonto = document.createElement("td");
    const signo = reg.tipo === "ingreso" ? "+" : "-";
    tdMonto.textContent = `${signo}${formatearMoneda(reg.monto)}`;

    const tdAcciones = document.createElement("td");
    tdAcciones.className = "acciones-form";

    const btnEditar = document.createElement("button");
    btnEditar.type = "button";
    btnEditar.textContent = "Editar";
    btnEditar.addEventListener("click", () => cargarEdicionMovimiento(reg.id));

    const btnEliminar = document.createElement("button");
    btnEliminar.type = "button";
    btnEliminar.textContent = "Eliminar";
    btnEliminar.style.backgroundColor = "#b91c1c";
    btnEliminar.addEventListener("click", () => eliminarMovimiento(reg.id));

    tdAcciones.append(btnEditar, btnEliminar);
    fila.append(tdFecha, tdTipo, tdDescripcion, tdMonto, tdAcciones);
    dom.cuerpoTabla.appendChild(fila);
  });
}

/* =========================================================
   5. VALIDACIONES Y CONTROLADORES DE EVENTOS
   ========================================================= */

function manejarGuardarMeta(evento) {
  evento.preventDefault();

  const nombreLimpio = sanitizarTexto(dom.nombreMeta.value);
  const montoNumerico = Number(dom.montoMeta.value);

  if (!nombreLimpio) {
    mostrarMensaje(dom.mensajeMeta, "Error: El nombre de la meta no puede estar vacío ni contener solo símbolos.", "error");
    return;
  }

  if (!Number.isFinite(montoNumerico) || montoNumerico <= 0) {
    mostrarMensaje(dom.mensajeMeta, "Error: El monto objetivo debe ser un número mayor a 0.", "error");
    return;
  }

  estadoApp.metaAhorro = {
    nombre: nombreLimpio,
    montoObjetivo: Number(montoNumerico.toFixed(2))
  };

  guardarEnLocalStorage();
  renderizarTodo();
  mostrarMensaje(dom.mensajeMeta, "Meta de ahorro actualizada correctamente.");
}

function manejarGuardarMovimiento(evento) {
  evento.preventDefault();

  const idEdicion = dom.movimientoId.value;
  const tipo = dom.tipoMovimiento.value;
  const monto = Number(dom.montoMovimiento.value);
  const descripcion = sanitizarTexto(dom.descripcionMovimiento.value);
  const fecha = dom.fechaMovimiento.value;

  // Validaciones de casos límite
  if (tipo !== "ingreso" && tipo !== "retiro") {
    mostrarMensaje(dom.mensajeMovimiento, "Error: Selecciona si el movimiento es ingreso o retiro.", "error");
    return;
  }

  if (!Number.isFinite(monto) || monto <= 0) {
    mostrarMensaje(dom.mensajeMovimiento, "Error: El monto debe ser un número válido mayor a 0.", "error");
    return;
  }

  if (!descripcion) {
    mostrarMensaje(dom.mensajeMovimiento, "Error: La descripción es obligatoria y no admite etiquetas HTML.", "error");
    return;
  }

  if (!fecha) {
    mostrarMensaje(dom.mensajeMovimiento, "Error: Selecciona una fecha válida.", "error");
    return;
  }

  // Validar que un retiro no deje el saldo en negativo
  const { saldo } = calcularMetricas();
  let saldoDisponibleParaRetiro = saldo;

  if (idEdicion) {
    const anterior = estadoApp.registros.find((r) => r.id === idEdicion);
    if (anterior) {
      saldoDisponibleParaRetiro += anterior.tipo === "ingreso" ? -anterior.monto : anterior.monto;
    }
  }

  if (tipo === "retiro" && monto > saldoDisponibleParaRetiro) {
    mostrarMensaje(
      dom.mensajeMovimiento,
      `Error: Saldo insuficiente (${formatearMoneda(saldoDisponibleParaRetiro)} disponible).`,
      "error"
    );
    return;
  }

  const montoRedondeado = Number(monto.toFixed(2));

  if (idEdicion) {
    // Modificar registro existente
    const indice = estadoApp.registros.findIndex((r) => r.id === idEdicion);
    if (indice !== -1) {
      estadoApp.registros[indice] = {
        id: idEdicion,
        tipo,
        monto: montoRedondeado,
        descripcion,
        fecha
      };
      mostrarMensaje(dom.mensajeMovimiento, "Movimiento modificado correctamente.");
    }
  } else {
    // Crear nuevo registro
    estadoApp.registros.push({
      id: `mov_${Date.now()}`,
      tipo,
      monto: montoRedondeado,
      descripcion,
      fecha
    });
    mostrarMensaje(dom.mensajeMovimiento, "Movimiento registrado correctamente.");
  }

  limpiarFormularioMovimiento();
  guardarEnLocalStorage();
  renderizarTodo();
}

function cargarEdicionMovimiento(id) {
  const registro = estadoApp.registros.find((r) => r.id === id);
  if (!registro) return;

  dom.movimientoId.value = registro.id;
  dom.tipoMovimiento.value = registro.tipo;
  dom.montoMovimiento.value = registro.monto;
  dom.descripcionMovimiento.value = registro.descripcion;
  dom.fechaMovimiento.value = registro.fecha;

  dom.btnGuardarMovimiento.textContent = "Actualizar Movimiento";
  dom.btnCancelarEdicion.hidden = false;
  mostrarMensaje(dom.mensajeMovimiento, "Editando movimiento seleccionado...");
  dom.formMovimiento.scrollIntoView({ behavior: "smooth" });
}

function limpiarFormularioMovimiento() {
  dom.formMovimiento.reset();
  dom.movimientoId.value = "";
  dom.btnGuardarMovimiento.textContent = "Guardar Movimiento";
  dom.btnCancelarEdicion.hidden = true;
}

function eliminarMovimiento(id) {
  estadoApp.registros = estadoApp.registros.filter((r) => r.id !== id);
  if (dom.movimientoId.value === id) {
    limpiarFormularioMovimiento();
  }
  guardarEnLocalStorage();
  renderizarTodo();
  mostrarMensaje(dom.mensajeMovimiento, "Movimiento eliminado.");
}

function exportarRespaldoJson() {
  const contenido = JSON.stringify(estadoApp, null, 2);
  const blob = new Blob([contenido], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = "respaldo-ahorros.json";
  enlace.click();

  URL.revokeObjectURL(url);
}

function reiniciarDatos() {
  const confirmar = window.confirm("¿Seguro que deseas borrar todos los registros y reiniciar la aplicación?");
  if (!confirmar) return;

  estadoApp = structuredClone(DATOS_INICIALES);
  localStorage.removeItem(STORAGE_KEY);
  guardarEnLocalStorage();
  limpiarFormularioMovimiento();
  renderizarTodo();
  mostrarMensaje(dom.mensajeMovimiento, "Datos reiniciados correctamente.");
}

/* =========================================================
   6. INICIALIZACIÓN DE LA APLICACIÓN
   ========================================================= */

document.addEventListener("DOMContentLoaded", async () => {
  await inicializarDatos();
  renderizarTodo();

  dom.formMeta.addEventListener("submit", manejarGuardarMeta);
  dom.formMovimiento.addEventListener("submit", manejarGuardarMovimiento);
  dom.btnCancelarEdicion.addEventListener("click", () => {
    limpiarFormularioMovimiento();
    mostrarMensaje(dom.mensajeMovimiento, "Edición cancelada.");
  });

  dom.filtroTipo.addEventListener("change", renderizarTabla);
  dom.buscarDescripcion.addEventListener("input", renderizarTabla);
  dom.btnExportarJson.addEventListener("click", exportarRespaldoJson);
  dom.btnReiniciarDatos.addEventListener("click", reiniciarDatos);
});