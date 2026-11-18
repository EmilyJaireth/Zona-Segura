// =====================================
// ZONA SEGURA — Catálogo de categorías
// Se usa en mapa.html (filtros + modal
// de nuevo reporte) y podría reusarse
// en otras páginas.
// =====================================

const CATEGORIAS = [
  { id: "baches",     nombre: "Baches",               icono: "🚧", color: "#e07a2c" },
  { id: "calles",     nombre: "Calles en mal estado",  icono: "🛣️", color: "#7c8695" },
  { id: "alumbrado",  nombre: "Alumbrado público",     icono: "💡", color: "#ba6f00" },
  { id: "basura",     nombre: "Basura acumulada",      icono: "🗑️", color: "#3f9142" },
  { id: "agua",       nombre: "Fugas de agua",         icono: "💧", color: "#2d6cdf" },
  { id: "seguridad",  nombre: "Zona peligrosa",        icono: "⚠️", color: "#d63b3b" },
  { id: "otros",      nombre: "Otros",                 icono: "📌", color: "#7c3aed" }
];

// Acceso rápido por id
const CATEGORIAS_POR_ID = Object.fromEntries(
  CATEGORIAS.map((categoria) => [categoria.id, categoria])
);

function obtenerCategoria(id) {
  return CATEGORIAS_POR_ID[id] || CATEGORIAS_POR_ID["otros"];
}

// Colores del estado del reporte, para reusar en mapa y detalle
const ESTADOS = {
  "Pendiente":   { color: "#ba6f00", fondo: "#fff4d6" },
  "En atención": { color: "#1d4ed8", fondo: "#dbeafe" },
  "Resuelto":    { color: "#15803d", fondo: "#dcfce7" }
};

function obtenerEstado(estado) {
  return ESTADOS[estado] || ESTADOS["Pendiente"];
}
