import { auth, db } from "./firebase-config.js";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";

import {
  collection,
  addDoc,
  serverTimestamp,
  query,
  where,
  onSnapshot,
  doc,
  updateDoc,
  deleteDoc
} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";

const estado = document.getElementById("estado");
const acceso = document.getElementById("acceso");
const panel = document.getElementById("panel");

const formulario = document.getElementById("form-acceso");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");

const usuarioEmail = document.getElementById("usuario-email");

const btnIngresar = document.getElementById("btn-ingresar");
const btnRegistrar = document.getElementById("btn-registrar");
const btnSalir = document.getElementById("btn-salir");

function cambiarEstadoBotones(procesando) {
  btnIngresar.disabled = procesando;
  btnRegistrar.disabled = procesando;
  btnSalir.disabled = procesando;
}

function mostrarError(error) {
  const mensajes = {
    "auth/invalid-email": "El correo electrónico no es válido.",
    "auth/missing-password": "Ingresá una contraseña.",
    "auth/weak-password":
      "La contraseña debe tener al menos 6 caracteres.",
    "auth/password-does-not-meet-requirements":
      "La contraseña no cumple la política configurada.",
    "auth/email-already-in-use":
      "No se pudo crear la cuenta con ese correo. Probá iniciar sesión.",
    "auth/invalid-credential":
      "No se pudo iniciar sesión. Revisá el correo y la contraseña.",
    "auth/user-not-found":
      "No se pudo iniciar sesión. Revisá el correo y la contraseña.",
    "auth/wrong-password":
      "No se pudo iniciar sesión. Revisá el correo y la contraseña.",
    "auth/operation-not-allowed":
      "El acceso con correo y contraseña no está habilitado.",
    "auth/network-request-failed":
      "No se pudo conectar. Revisá tu conexión a Internet.",
    "auth/too-many-requests":
      "Se realizaron demasiados intentos. Probá nuevamente más tarde."
  };

  estado.textContent =
    mensajes[error.code] ??
    "No se pudo completar la operación. Revisá la consola.";

  console.error("Error de autenticación:", error.code);
}

async function autenticar(tipo) {
  if (!formulario.reportValidity()) {
    return;
  }

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  cambiarEstadoBotones(true);
  estado.textContent = "Procesando…";

  try {
    if (tipo === "registro") {
      await createUserWithEmailAndPassword(auth, email, password);
    } else {
      await signInWithEmailAndPassword(auth, email, password);
    }

    formulario.reset();
  } catch (error) {
    mostrarError(error);
  } finally {
    cambiarEstadoBotones(false);
  }
}

formulario.addEventListener("submit", (evento) => {
  evento.preventDefault();
  autenticar("ingreso");
});

btnRegistrar.addEventListener("click", () => {
  autenticar("registro");
});

btnSalir.addEventListener("click", async () => {
  cambiarEstadoBotones(true);

  try {
    await signOut(auth);
  } catch (error) {
    mostrarError(error);
  } finally {
    cambiarEstadoBotones(false);
  }
});

const tablaPeliculas = document.getElementById("tabla-peliculas");
const estadoListado = document.getElementById("estado-listado");

let cancelarEscuchaPeliculas = null;

function detenerListadoPeliculas() {
  if (cancelarEscuchaPeliculas) {
    cancelarEscuchaPeliculas();
    cancelarEscuchaPeliculas = null;
  }

  tablaPeliculas.replaceChildren();
  estadoListado.textContent = "";
}

function escucharPeliculas(usuarioId) {
  detenerListadoPeliculas();

  estadoListado.textContent = "Cargando películas…";

  const consulta = query(
    collection(db, "peliculas"),
    where("propietarioId", "==", usuarioId)
  );

  cancelarEscuchaPeliculas = onSnapshot(
    consulta,
    (snapshot) => {
      tablaPeliculas.replaceChildren();

      if (snapshot.empty) {
        estadoListado.textContent =
          "Todavía no registraste películas.";
        return;
      }

      const peliculas = snapshot.docs.map((documento) => ({
        ...documento.data(),
        id: documento.id
      }));

      peliculas.sort((a, b) => a.titulo.localeCompare(b.titulo, "es"));

      const fragmento = document.createDocumentFragment();

      for (const pelicula of peliculas) {
        const fila = document.createElement("tr");

        for (const valor of [
          pelicula.titulo,
          pelicula.director,
          pelicula.estado
        ]) {
          const celda = document.createElement("td");
          celda.textContent = valor;
          fila.appendChild(celda);
        }

        const celdaAcciones = document.createElement("td");

        const botonEditar = document.createElement("button");
        botonEditar.type = "button";
        botonEditar.textContent = "Editar";

        botonEditar.addEventListener("click", () => {
          editarPelicula(pelicula);
        });

        const botonEliminar = document.createElement("button");
        botonEliminar.type = "button";
        botonEliminar.textContent = "Eliminar";

        botonEliminar.addEventListener("click", () => {
          eliminarPelicula(pelicula);
        });

        celdaAcciones.append(
          botonEditar,
          document.createTextNode(" "),
          botonEliminar
        );

        fila.appendChild(celdaAcciones);
        fragmento.appendChild(fila);
      }

      tablaPeliculas.appendChild(fragmento);

      estadoListado.textContent =
        `Películas registradas: ${peliculas.length}`;
    },
    (error) => {
      tablaPeliculas.replaceChildren();
      console.error("Error al listar películas:", error.code);

      estadoListado.textContent =
        error.code === "permission-denied"
          ? "No tenés permiso para consultar las películas. Revisá las reglas."
          : "No se pudo cargar el listado. Revisá la consola.";
    }
  );
}

onAuthStateChanged(auth, (usuario) => {
  if (usuario) {
    acceso.hidden = true;
    panel.hidden = false;

    usuarioEmail.textContent = usuario.email ?? "";
    estado.textContent = "Sesión iniciada correctamente.";

    escucharPeliculas(usuario.uid);
  } else {
    detenerListadoPeliculas();

    acceso.hidden = false;
    panel.hidden = true;

    usuarioEmail.textContent = "";
    estado.textContent = "Ingresá o creá una cuenta para continuar.";

    reiniciarFormularioPelicula();
    mensajePelicula.textContent = "";
  }
});

const formPelicula = document.getElementById("form-pelicula");
const tituloInput = document.getElementById("titulo");
const directorInput = document.getElementById("director");
const estadoPeliculaInput = document.getElementById("estado-pelicula");
const btnGuardar = document.getElementById("btn-guardar");
const btnCancelar = document.getElementById("btn-cancelar");
const mensajePelicula = document.getElementById("mensaje-pelicula");

let peliculaEnEdicionId = null;
let operacionEnCurso = false;

function reiniciarFormularioPelicula() {
  formPelicula.reset();
  peliculaEnEdicionId = null;

  btnGuardar.textContent = "Guardar película";
  btnCancelar.hidden = true;
}

function cambiarEstadoFormulario(procesando) {
  operacionEnCurso = procesando;

  tituloInput.disabled = procesando;
  directorInput.disabled = procesando;
  estadoPeliculaInput.disabled = procesando;
  btnGuardar.disabled = procesando;
  btnCancelar.disabled = procesando;
}

function editarPelicula(pelicula) {
  if (operacionEnCurso || !auth.currentUser) {
    return;
  }

  peliculaEnEdicionId = pelicula.id;

  tituloInput.value = pelicula.titulo;
  directorInput.value = pelicula.director;
  estadoPeliculaInput.value = pelicula.estado;

  btnGuardar.textContent = "Guardar cambios";
  btnCancelar.hidden = false;

  mensajePelicula.textContent =
    `Editando "${pelicula.titulo}".`;

  tituloInput.focus();
}

btnCancelar.addEventListener("click", () => {
  reiniciarFormularioPelicula();
  mensajePelicula.textContent = "Edición cancelada.";
});

formPelicula.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  if (operacionEnCurso) {
    return;
  }

  const usuario = auth.currentUser;

  if (!usuario) {
    mensajePelicula.textContent =
      "Debés iniciar sesión para continuar.";
    return;
  }

  const titulo = tituloInput.value.trim();
  const director = directorInput.value.trim();
  const estadoPelicula = estadoPeliculaInput.value;

  if (
    !titulo ||
    !director ||
    titulo.length > 80 ||
    director.length > 80 ||
    !["Pendiente", "Viendo", "Terminada"].includes(estadoPelicula)
  ) {
    mensajePelicula.textContent =
      "Completá título y director de hasta 80 caracteres, y seleccioná un estado.";
    return;
  }

  const idAEditar = peliculaEnEdicionId;

  cambiarEstadoFormulario(true);
  mensajePelicula.textContent = "Guardando…";

  try {
    if (idAEditar) {
      await updateDoc(doc(db, "peliculas", idAEditar), {
        titulo,
        director,
        estado: estadoPelicula
      });
    } else {
      await addDoc(collection(db, "peliculas"), {
        titulo,
        director,
        estado: estadoPelicula,
        propietarioId: usuario.uid,
        creadoEn: serverTimestamp()
      });
    }

    if (auth.currentUser?.uid === usuario.uid) {
      reiniciarFormularioPelicula();

      mensajePelicula.textContent = idAEditar
        ? "Película actualizada correctamente."
        : "Película guardada correctamente.";
    }
  } catch (error) {
    console.error("Error al guardar película:", error.code);

    if (auth.currentUser?.uid === usuario.uid) {
      mensajePelicula.textContent =
        error.code === "permission-denied"
          ? "No tenés permiso para realizar esta operación."
          : error.code === "not-found"
            ? "La película ya no existe. Cancelá la edición y revisá el listado."
            : "No se pudo guardar. Revisá la conexión y la consola.";
    }
  } finally {
    cambiarEstadoFormulario(false);
  }
});

async function eliminarPelicula(pelicula) {
  if (operacionEnCurso) {
    return;
  }

  const usuario = auth.currentUser;

  if (!usuario) {
    return;
  }

  const confirmado = window.confirm(
    `¿Eliminar "${pelicula.titulo}"? Esta acción no se puede deshacer.`
  );

  if (!confirmado) {
    return;
  }

  cambiarEstadoFormulario(true);
  mensajePelicula.textContent = "Eliminando película…";

  try {
    await deleteDoc(doc(db, "peliculas", pelicula.id));

    if (auth.currentUser?.uid === usuario.uid) {
      if (peliculaEnEdicionId === pelicula.id) {
        reiniciarFormularioPelicula();
      }

      mensajePelicula.textContent =
        "Película eliminada correctamente.";
    }
  } catch (error) {
    console.error("Error al eliminar película:", error.code);

    if (auth.currentUser?.uid === usuario.uid) {
      mensajePelicula.textContent =
        error.code === "permission-denied"
          ? "No tenés permiso para eliminar esta película."
          : "No se pudo eliminar la película. Revisá la consola.";
    }
  } finally {
    cambiarEstadoFormulario(false);
  }
}