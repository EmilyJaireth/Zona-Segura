// autoridad-guard.js
//
// Script reutilizable para todas las páginas internas de Zona Segura.
// Hace 3 cosas:
//   1. Protege la página: si no hay sesión, manda a index.html.
//   2. Lee el rol del usuario en Firestore (usuarios/{uid}).
//   3. Si es autoridad, oculta automáticamente cualquier elemento del HTML
//      que tenga el atributo data-hide-for-autoridad, y agrega la clase
//      "es-autoridad" al <body> por si quieres usarla en CSS.
//
// USO en cualquier página:
//
//   <script type="module">
//       import { protegerYObtenerRol } from "./autoridad-guard.js";
//
//       protegerYObtenerRol(({ user, data, rol, esAutoridad }) => {
//           // tu código extra aquí, si lo necesitas
//       });
//   </script>
//
// Y en el HTML, en cualquier botón/enlace/sección que un autoridad NO
// deba ver, agrega el atributo:
//
//   <button data-hide-for-autoridad>+ Registrar incidente</button>
//   <a href="mis-reportes.html" data-hide-for-autoridad>Mis reportes</a>
//
// Al revés, para algo que SOLO debe ver una autoridad, agrega
// data-show-for-autoridad y ponle style="display:none" en el HTML
// (así los usuarios normales nunca lo ven, ni por un instante):
//
//   <button data-show-for-autoridad style="display:none;">Ir a asignar</button>
//
// Para que el link "Inicio" del navbar se convierta en "Panel" (y apunte
// a panel-autoridad.html) cuando entra una autoridad, márcalo así:
//
//   <a href="inicio.html" class="nav-link" data-inicio-link>🏠 Inicio</a>

import { auth, db, onAuthStateChanged, doc, getDoc } from "./firebase-config.js";


// Convierte el link "Inicio" del navbar en "Panel" para una autoridad.
// Respeta la estructura ícono + texto (<span class="nav-icon"> y
// <span class="nav-label">) que usa el navbar en móvil; si el link no
// la tiene, reemplaza el texto completo como antes.
export function convertirEnLinkPanel(elemento) {

    elemento.setAttribute("href", "panel-autoridad.html");

    const icono = elemento.querySelector(".nav-icon");
    const etiqueta = elemento.querySelector(".nav-label");

    if (icono && etiqueta) {
        icono.textContent = "🛠️";
        etiqueta.textContent = "Panel";
    } else {
        elemento.textContent = "🛠️ Panel";
    }

}

export function protegerYObtenerRol(callback) {

    onAuthStateChanged(auth, async (user) => {

        if (!user) {
            window.location.href = "index.html";
            return;
        }

        try {

            const snap = await getDoc(doc(db, "usuarios", user.uid));
            const data = snap.exists() ? snap.data() : {};
            const rol = (data.rol || "usuario").trim().toLowerCase();
            const esAutoridad = rol === "autoridad";

            if (esAutoridad) {

                document
                    .querySelectorAll("[data-hide-for-autoridad]")
                    .forEach((elemento) => { elemento.style.display = "none"; });

                document
                    .querySelectorAll("[data-show-for-autoridad]")
                    .forEach((elemento) => { elemento.style.display = ""; });

                document
                    .querySelectorAll("[data-inicio-link]")
                    .forEach(convertirEnLinkPanel);

                document.body.classList.add("es-autoridad");

            }

            if (typeof callback === "function") {
                callback({ user, data, rol, esAutoridad });
            }

        } catch (error) {

            console.error("No se pudo verificar el rol del usuario:", error);

        }

    });

}


// Página exclusiva de usuarios normales (ej. mis-reportes.html): si entra
// una autoridad, la mandamos a su panel en vez de dejarla ver esta página.
export function soloUsuarios(callback) {

    protegerYObtenerRol(({ user, data, rol, esAutoridad }) => {

        if (esAutoridad) {
            window.location.href = "panel-autoridad.html";
            return;
        }

        if (typeof callback === "function") {
            callback({ user, data, rol, esAutoridad });
        }

    });

}
