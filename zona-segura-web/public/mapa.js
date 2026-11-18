// =====================================
// ZONA SEGURA — Mapa de incidentes
// Depende de: leaflet.js, datos.js, firebase-config.js, autoridad-guard.js
// Ahora lee los reportes de Firestore (colección "reportes") en
// tiempo real, en vez de localStorage.
// =====================================

import {
  db,
  doc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  orderBy,
  onSnapshot
} from "./firebase-config.js";

import { protegerYObtenerRol } from "./autoridad-guard.js";

// Centro por defecto: Ciudad del Carmen, Campeche.
// Si el navegador da permiso de ubicación, recentramos ahí.
const CENTRO_DEFECTO = [18.6516, -91.8075];

let map;
let markersLayer;
let categoriaActiva = "todas";
let reporteSeleccionadoId = null;

// Reportes en memoria, sincronizados en tiempo real desde Firestore.
let reportesCache = [];

// Usuario actual y su rol, para saber qué botones mostrar en el modal.
let usuarioActual = null;
let esAutoridadActual = false;

// =====================================
// PROTEGER PÁGINA + OBTENER ROL
// (también oculta "Nuevo reporte"/"Mis reportes" para autoridades,
// vía los atributos data-hide-for-autoridad ya puestos en mapa.html)
// =====================================

protegerYObtenerRol(({ user, esAutoridad }) => {
  usuarioActual = user;
  esAutoridadActual = esAutoridad;
});

// =====================================
// INICIALIZAR MAPA
// =====================================

function iniciarMapa() {

  map = L.map("map", { zoomControl: true }).setView(CENTRO_DEFECTO, 13);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; colaboradores de OpenStreetMap"
  }).addTo(map);

  markersLayer = L.layerGroup().addTo(map);

  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        map.setView([pos.coords.latitude, pos.coords.longitude], 14);
      },
      () => { /* si no hay permiso, nos quedamos en el centro por defecto */ },
      { timeout: 5000 }
    );
  }
}

// =====================================
// ESCUCHAR REPORTES EN TIEMPO REAL (Firestore)
// =====================================

function suscribirReportes() {

  const q = query(collection(db, "reportes"), orderBy("creadoEn", "desc"));

  onSnapshot(q, (snapshot) => {

    reportesCache = snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));

    renderizarCategorias();
    renderizarMarcadores();

  }, (error) => {

    console.error("Error al escuchar reportes:", error);

  });

}

function obtenerReportes() {
  return reportesCache;
}

// =====================================
// ICONOS DE MARCADOR POR CATEGORÍA
// =====================================

function crearIcono(categoriaId) {
  const categoria = obtenerCategoria(categoriaId);

  return L.divIcon({
    className: "",
    html: `
      <div style="
        width:36px;height:36px;border-radius:50% 50% 50% 0;
        background:${categoria.color};
        transform:rotate(-45deg);
        display:flex;align-items:center;justify-content:center;
        box-shadow:0 6px 14px rgba(0,0,0,0.25);
        border:2px solid #fff;">
        <span style="transform:rotate(45deg);font-size:16px;">${categoria.icono}</span>
      </div>
    `,
    iconSize: [36, 36],
    iconAnchor: [18, 34],
    popupAnchor: [0, -32]
  });
}

// =====================================
// RENDERIZAR CATEGORÍAS (SIDEBAR)
// =====================================

function renderizarCategorias() {

  const lista = document.getElementById("categoryList");
  const reportes = obtenerReportes();

  lista.innerHTML = "";

  const itemTodas = document.createElement("li");
  itemTodas.className = "category-item" + (categoriaActiva === "todas" ? " activa" : "");
  itemTodas.innerHTML = `
    <span>🗂️</span>
    <span>Todas</span>
    <span class="contador">${reportes.length}</span>
  `;
  itemTodas.addEventListener("click", () => {
    categoriaActiva = "todas";
    renderizarCategorias();
    renderizarMarcadores();
  });
  lista.appendChild(itemTodas);

  CATEGORIAS.forEach((categoria) => {
    const cantidad = reportes.filter((r) => r.category === categoria.id).length;

    const item = document.createElement("li");
    item.className = "category-item" + (categoriaActiva === categoria.id ? " activa" : "");
    item.innerHTML = `
      <span>${categoria.icono}</span>
      <span>${categoria.nombre}</span>
      <span class="contador">${cantidad}</span>
    `;
    item.addEventListener("click", () => {
      categoriaActiva = categoriaActiva === categoria.id ? "todas" : categoria.id;
      renderizarCategorias();
      renderizarMarcadores();
    });
    lista.appendChild(item);
  });
}

// =====================================
// RENDERIZAR MARCADORES
// =====================================

function renderizarMarcadores() {

  markersLayer.clearLayers();

  const reportes = obtenerReportes().filter(
    (r) => categoriaActiva === "todas" || r.category === categoriaActiva
  );

  reportes.forEach((reporte) => {

    if (typeof reporte.lat === "number" && typeof reporte.lng === "number") {
      agregarMarcador(reporte);
    } else if (reporte.location) {
      // Reporte sin coordenadas guardadas: lo geocodificamos una vez
      // y actualizamos el documento en Firestore para no repetirlo.
      geocodificarDireccion(reporte.location, async (coords) => {
        if (!coords) return;
        try {
          await updateDoc(doc(db, "reportes", reporte.id), { lat: coords.lat, lng: coords.lng });
          // El onSnapshot va a recibir la actualización solo y volver a dibujar.
        } catch (error) {
          console.error("No se pudo guardar la coordenada geocodificada:", error);
        }
      });
    }
  });
}

function agregarMarcador(reporte) {

  const categoria = obtenerCategoria(reporte.category);
  const titulo = reporte.title || categoria.nombre;
  const descripcionCorta =
    (reporte.description || "").length > 90
      ? reporte.description.slice(0, 90) + "…"
      : (reporte.description || "");

  const marker = L.marker([reporte.lat, reporte.lng], {
    icon: crearIcono(reporte.category)
  });

  const popupHtml = `
    <div class="mapa-popup">
      <span class="popup-tag">${categoria.icono} ${categoria.nombre}</span>
      <strong>${escapeHtml(titulo)}</strong>
      <div>${escapeHtml(descripcionCorta)}</div>
      <button data-id="${reporte.id}" class="btn-ver-detalle">Ver detalles</button>
    </div>
  `;

  marker.bindPopup(popupHtml);

  marker.on("popupopen", () => {
    const boton = document.querySelector(`.btn-ver-detalle[data-id="${reporte.id}"]`);
    if (boton) {
      boton.addEventListener("click", () => abrirDetalle(reporte.id));
    }
  });

  marker.addTo(markersLayer);
}

function escapeHtml(texto) {
  const div = document.createElement("div");
  div.textContent = texto || "";
  return div.innerHTML;
}

// =====================================
// MODAL: DETALLE DE REPORTE
// =====================================

const modalDetalle = document.getElementById("modalDetalle");
const detalleTitulo = document.getElementById("detalleTitulo");
const detalleTag = document.getElementById("detalleTag");
const detalleDescripcion = document.getElementById("detalleDescripcion");
const detalleFecha = document.getElementById("detalleFecha");
const cerrarModalDetalle = document.getElementById("cerrarModalDetalle");
const eliminarReporteBtn = document.getElementById("eliminarReporte");

function abrirDetalle(id) {
  const reporte = obtenerReportes().find((r) => r.id === id);
  if (!reporte) return;

  reporteSeleccionadoId = id;

  const categoria = obtenerCategoria(reporte.category);

  detalleTitulo.textContent = reporte.title || categoria.nombre;
  detalleTag.textContent = `${categoria.icono} ${categoria.nombre}`;
  detalleDescripcion.textContent = reporte.description;
  detalleFecha.textContent = `📅 ${reporte.date}  ·  📍 ${reporte.location}  ·  ${reporte.status}`;

  const verEnTabla = document.getElementById("verEnMisReportes");
  if (verEnTabla) {
    verEnTabla.onclick = () => {
      window.location.href = "mis-reportes.html";
    };
  }

  // "Ver en Mis reportes" y "Eliminar reporte" solo tienen sentido para
  // quien creó el reporte (y nunca para autoridades, que ya se ocultan
  // globalmente vía data-hide-for-autoridad).
  const esDueño = usuarioActual && reporte.creadoPor === usuarioActual.uid;

  if (verEnTabla) {
    verEnTabla.style.display = (esDueño && !esAutoridadActual) ? "" : "none";
  }
  if (eliminarReporteBtn) {
    eliminarReporteBtn.style.display = (esDueño && !esAutoridadActual) ? "" : "none";
  }

  modalDetalle.style.display = "flex";
}

cerrarModalDetalle.addEventListener("click", () => {
  modalDetalle.style.display = "none";
});

modalDetalle.addEventListener("click", (evento) => {
  if (evento.target === modalDetalle) modalDetalle.style.display = "none";
});

eliminarReporteBtn.addEventListener("click", async () => {
  if (!reporteSeleccionadoId) return;
  if (!confirm("¿Eliminar este reporte? Esta acción no se puede deshacer.")) return;

  try {

    await deleteDoc(doc(db, "reportes", reporteSeleccionadoId));

    modalDetalle.style.display = "none";
    reporteSeleccionadoId = null;
    // El onSnapshot va a actualizar la lista y los marcadores solo.

  } catch (error) {

    console.error("No se pudo eliminar el reporte:", error);
    alert("No se pudo eliminar el reporte: " + (error.message || error.code || error));

  }
});

// =====================================
// BUSCADOR DE UBICACIONES
// =====================================

const buscarUbicacion = document.getElementById("buscarUbicacion");

buscarUbicacion.addEventListener("keydown", (evento) => {
  if (evento.key !== "Enter") return;
  const consulta = buscarUbicacion.value.trim();
  if (!consulta) return;

  geocodificarDireccion(consulta, (coords) => {
    if (!coords) {
      alert("No se encontró esa ubicación.");
      return;
    }
    map.setView([coords.lat, coords.lng], 16);
  });
});

// =====================================
// GEOCODIFICACIÓN (Nominatim / OpenStreetMap)
// Con caché en localStorage (esto sí puede seguir en localStorage,
// es solo una caché de direcciones -> coordenadas, no datos del usuario)
// y una fila simple para respetar el límite de 1 solicitud/seg.
// =====================================

const CACHE_GEOCODE_KEY = "zonaSeguraGeocodeCache";
let filaGeocode = Promise.resolve();

function obtenerCacheGeocode() {
  return JSON.parse(localStorage.getItem(CACHE_GEOCODE_KEY)) || {};
}

function guardarCacheGeocode(cache) {
  localStorage.setItem(CACHE_GEOCODE_KEY, JSON.stringify(cache));
}

function geocodificarDireccion(direccion, callback) {

  const cache = obtenerCacheGeocode();

  if (cache[direccion]) {
    callback(cache[direccion]);
    return;
  }

  filaGeocode = filaGeocode.then(() => esperar(1100)).then(async () => {
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(direccion)}`;
      const respuesta = await fetch(url);
      const datos = await respuesta.json();

      if (datos && datos.length > 0) {
        const coords = { lat: parseFloat(datos[0].lat), lng: parseFloat(datos[0].lon) };
        const cacheActual = obtenerCacheGeocode();
        cacheActual[direccion] = coords;
        guardarCacheGeocode(cacheActual);
        callback(coords);
      } else {
        callback(null);
      }
    } catch (error) {
      console.error("Error al geocodificar:", error);
      callback(null);
    }
  });
}

function esperar(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// =====================================
// INICIO
// =====================================

iniciarMapa();
suscribirReportes();
