const API = "http://localhost:3000";

let productosIniciales = [
    { id: 1, nombre: "Libro escolar", precio: 180, categoria: "libros", descripcion: "Libro escolar.", imagen: "imagenes/libroesc.png" },
    { id: 2, nombre: "Libro de Matemáticas", precio: 150, categoria: "libros", descripcion: "Libro de Matemáticas.", imagen: "imagenes/libromate.png" },
    { id: 3, nombre: "Libro de Inglés", precio: 120, categoria: "libros", descripcion: "Libro de Inglés.", imagen: "imagenes/libro.png" },
    { id: 4, nombre: "Libro de Ciencias", precio: 180, categoria: "libros", descripcion: "Libro de Ciencias.", imagen: "imagenes/ciencias.png" },
    { id: 5, nombre: "Diccionario", precio: 100, categoria: "libros", descripcion: "Diccionario escolar.", imagen: "imagenes/diccionario.png" },

    { id: 6, nombre: "Cuaderno profesional", precio: 45, categoria: "papeleria", descripcion: "Cuaderno profesional.", imagen: "imagenes/cuaderno.jpg" },
    { id: 7, nombre: "Colores", precio: 60, categoria: "papeleria", descripcion: "Caja de colores.", imagen: "imagenes/colores.png" },
    { id: 8, nombre: "Plumas", precio: 25, categoria: "papeleria", descripcion: "Plumas de colores.", imagen: "imagenes/plumas.png" },
    { id: 9, nombre: "Marcadores", precio: 50, categoria: "papeleria", descripcion: "Marcadores de colores.", imagen: "imagenes/marcadores.png" },

    { id: 10, nombre: "Calculadora", precio: 250, categoria: "tecnologia", descripcion: "Calculadora científica.", imagen: "imagenes/calculadora.png" },
    { id: 11, nombre: "Audífonos", precio: 180, categoria: "tecnologia", descripcion: "Audífonos escolares.", imagen: "imagenes/audifonos.png" },
    { id: 12, nombre: "Memoria USB", precio: 100, categoria: "tecnologia", descripcion: "Memoria USB.", imagen: "imagenes/usb.png" },
    { id: 13, nombre: "Mouse inalámbrico", precio: 150, categoria: "tecnologia", descripcion: "Mouse inalámbrico.", imagen: "imagenes/mouse.png" },

    { id: 14, nombre: "Mochila escolar", precio: 350, categoria: "accesorios", descripcion: "Mochila escolar.", imagen: "imagenes/mochila.png" },
    { id: 15, nombre: "Lapicera", precio: 80, categoria: "accesorios", descripcion: "Lapicera escolar.", imagen: "imagenes/lapicera.png" },
    { id: 16, nombre: "Lonchera", precio: 120, categoria: "accesorios", descripcion: "Lonchera escolar.", imagen: "imagenes/lonchera.png" },
    { id: 17, nombre: "Estuche", precio: 65, categoria: "accesorios", descripcion: "Estuche escolar.", imagen: "imagenes/estuche.png" }
];

function obtenerToken() {
    return localStorage.getItem("tokenStudimarket");
}

function encabezadoSesion() {
    return {
        "Authorization": "Bearer " + obtenerToken()
    };
}

async function verificarSesion() {

    let token = obtenerToken();

    if (!token) return null;

    try {

        let respuesta = await fetch(API + "/sesion", {
            headers: encabezadoSesion()
        });

        if (!respuesta.ok) {

            localStorage.removeItem("tokenStudimarket");
            localStorage.removeItem("usuarioNombre");
            localStorage.removeItem("usuarioCorreo");

            return null;
        }

        let datos = await respuesta.json();

        localStorage.setItem("usuarioNombre", datos.usuario.nombre);
        localStorage.setItem("usuarioCorreo", datos.usuario.correo);

        return datos.usuario;

    } catch (error) {

        console.log(error);
        return null;
    }
}


async function obtenerProductos() {

    try {

        let respuesta = await fetch(API + "/productos");

        if (!respuesta.ok) {
            throw new Error("No se pudieron obtener los productos.");
        }

        let publicaciones = await respuesta.json();

        if (!Array.isArray(publicaciones)) {
            publicaciones = [];
        }

        return productosIniciales.concat(publicaciones);

    } catch (error) {

        console.log("Error al obtener productos:", error);

        return productosIniciales;
    }
}


function normalizarCategoria(categoria) {

    return String(categoria || "")
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

function obtenerRutaImagen(imagen) {

    if (!imagen) {
        return "imagenes/sin-imagen.jpg";
    }

    if (imagen.startsWith("/uploads/")) {
        return API + imagen;
    }

    if (imagen.startsWith("http")) {
        return imagen;
    }

    if (imagen.startsWith("imagenes/")) {
        return imagen;
    }

    return "imagenes/" + imagen;
}
async function mostrarProductos(categoria = "todos") {

    let productos = await obtenerProductos();

    let categoriaSeleccionada = normalizarCategoria(categoria);

    if (categoriaSeleccionada !== "todos" && categoriaSeleccionada !== "") {

        productos = productos.filter(function(producto) {

            return normalizarCategoria(producto.categoria) === categoriaSeleccionada;

        });

    }

    mostrarResultados(productos);
}


function mostrarResultados(productos) {

    let contenedor = document.getElementById("catalogo");
    let mensaje = document.getElementById("mensaje");

    if (!contenedor) return;

    contenedor.innerHTML = "";

    if (mensaje) {
        mensaje.textContent = "";
    }

    if (!productos || productos.length === 0) {

        contenedor.innerHTML = "<p>No se encontraron productos.</p>";

        return;
    }

    productos.forEach(function(producto) {

        let imagen = obtenerRutaImagen(producto.imagen);

        contenedor.innerHTML += `
            <div class="producto">

                <img
                    src="${imagen}"
                    alt="${producto.nombre}"
                    onerror="this.onerror=null; this.src='imagenes/sin-imagen.jpg';"
                >

                <h3>${producto.nombre}</h3>

                <p>${producto.descripcion || ""}</p>

                <p>$${producto.precio} MXN</p>

                <button onclick="agregarAlCarrito('${String(producto.nombre).replace(/'/g, "\\'")}', ${Number(producto.precio)})">
                    Agregar al carrito
                </button>

            </div>
        `;
    });
}

async function buscarProductos() {

    let busqueda = document.getElementById("busqueda");
    let categoria = document.getElementById("categoria");
    let precio = document.getElementById("precio");

    let texto = busqueda ? busqueda.value.toLowerCase().trim() : "";

    let categoriaSeleccionada = categoria
        ? normalizarCategoria(categoria.value)
        : "todos";

    let precioMaximo = precio ? precio.value : "";

    let productos = await obtenerProductos();

    let resultados = productos.filter(function(producto) {

        let nombre = String(producto.nombre || "").toLowerCase();

        let categoriaProducto = normalizarCategoria(producto.categoria);

        let coincideNombre = nombre.includes(texto);

        let coincideCategoria =
            categoriaSeleccionada === "todos" ||
            categoriaSeleccionada === "" ||
            categoriaProducto === categoriaSeleccionada;

        let coincidePrecio =
            precioMaximo === "" ||
            Number(producto.precio) <= Number(precioMaximo);

        return coincideNombre && coincideCategoria && coincidePrecio;

    });

    mostrarResultados(resultados);
}

function filtrarCategoria() {
    buscarProductos();
}

async function limpiarFiltros() {

    let busqueda = document.getElementById("busqueda");
    let categoria = document.getElementById("categoria");
    let precio = document.getElementById("precio");

    if (busqueda) busqueda.value = "";

    if (categoria) categoria.value = "todos";

    if (precio) precio.value = "";

    let productos = await obtenerProductos();

    mostrarResultados(productos);
}

function mostrarVistaPrevia() {

    let inputImagen = document.getElementById("imagen");

    if (!inputImagen) return;

    let archivo = inputImagen.files[0];

    let vistaPrevia = document.getElementById("vistaPrevia");

    if (!archivo || !vistaPrevia) return;

    if (!archivo.type.startsWith("image/")) {

        alert("Selecciona un archivo de imagen.");

        inputImagen.value = "";

        vistaPrevia.style.display = "none";

        return;
    }

    if (archivo.size > 5 * 1024 * 1024) {

        alert("La imagen no debe superar los 5 MB.");

        inputImagen.value = "";

        vistaPrevia.style.display = "none";

        return;
    }

    vistaPrevia.src = URL.createObjectURL(archivo);

    vistaPrevia.style.display = "block";
}

async function publicarProducto(evento) {

    evento.preventDefault();

    let usuario = await verificarSesion();

    if (!usuario) {

        alert("Primero debes iniciar sesión para publicar.");

        window.location.href = "sesion.html";

        return;
    }

    let nombre = document.getElementById("nombre").value.trim();

    let precio = Number(document.getElementById("precio").value);

    let categoria = document.getElementById("categoria").value;

    let descripcion = document.getElementById("descripcion").value.trim();

    let archivo = document.getElementById("imagen").files[0];

    if (!nombre || !descripcion || !categoria || !Number.isFinite(precio) || precio <= 0) {

        alert("Completa correctamente todos los campos.");

        return;
    }

    if (!archivo) {

        alert("Selecciona una imagen para tu producto.");

        return;
    }

    if (!archivo.type.startsWith("image/") || archivo.size > 5 * 1024 * 1024) {

        alert("Selecciona una imagen válida de máximo 5 MB.");

        return;
    }

    let formulario = new FormData();

    formulario.append("nombre", nombre);
    formulario.append("precio", precio);
    formulario.append("categoria", categoria);
    formulario.append("descripcion", descripcion);
    formulario.append("imagen", archivo);

    try {

        let respuesta = await fetch(API + "/productos", {

            method: "POST",

            headers: encabezadoSesion(),

            body: formulario

        });

        let datos = await respuesta.json();

        if (!respuesta.ok) {

            alert(datos.mensaje || "No se pudo publicar.");

            return;
        }

        alert("¡Tu producto y su imagen se publicaron correctamente!");

        document.getElementById("formulario").reset();

        let vista = document.getElementById("vistaPrevia");

        if (vista) {

            vista.src = "";

            vista.style.display = "none";
        }

        window.location.href = "productos.html";

    } catch (error) {

        console.log(error);

        alert("No se pudo conectar con el servidor.");
    }
}

async function mostrarPublicacionesPerfil() {

    let contenedor =
        document.getElementById("listaMisPublicaciones") ||
        document.getElementById("misPublicaciones");

    if (!contenedor) return;

    let usuario = await verificarSesion();

    if (!usuario) {

        contenedor.innerHTML =
            "<p>Inicia sesión para ver tus publicaciones.</p>";

        return;
    }

    try {

        let respuesta = await fetch(API + "/mis-publicaciones", {
            headers: encabezadoSesion()
        });

        let publicaciones = await respuesta.json();

        if (!respuesta.ok) {

            contenedor.innerHTML =
                "<p>No se pudieron cargar tus publicaciones.</p>";

            return;
        }

        contenedor.innerHTML = "";

        if (publicaciones.length === 0) {

            contenedor.innerHTML =
                "<p>Aún no tienes publicaciones.</p>";

            return;
        }

        publicaciones.forEach(function(producto) {

            let imagen = obtenerRutaImagen(producto.imagen);

            contenedor.innerHTML += `
                <div class="publicacion-perfil">

                    <img
                        src="${imagen}"
                        alt="${producto.nombre}"
                        onerror="this.onerror=null; this.src='imagenes/sin-imagen.jpg';"
                    >

                    <h3>${producto.nombre}</h3>

                    <p>${producto.descripcion || ""}</p>

                    <p>Precio: $${producto.precio} MXN</p>

                    <p>Categoría: ${producto.categoria}</p>

                    <button onclick="eliminarPublicacion(${producto.id})">
                        Eliminar publicación
                    </button>

                </div>
            `;
        });

    } catch (error) {

        console.log(error);

        contenedor.innerHTML =
            "<p>Error al conectar con el servidor.</p>";
    }
}


// =================================
// ELIMINAR PUBLICACIÓN
// =================================

async function eliminarPublicacion(id) {

    if (!confirm("¿Quieres eliminar esta publicación?")) {
        return;
    }

    try {

        let respuesta = await fetch(API + "/productos/" + id, {

            method: "DELETE",

            headers: encabezadoSesion()

        });

        let datos = await respuesta.json();

        if (!respuesta.ok) {

            alert(datos.mensaje || "No se pudo eliminar.");

            return;
        }

        alert("Publicación eliminada correctamente.");

        mostrarPublicacionesPerfil();

    } catch (error) {

        console.log(error);

        alert("Error al conectar con el servidor.");
    }
}

async function registrarUsuario(evento) {

    evento.preventDefault();

    let nombre = document.getElementById("nombreRegistro").value.trim();

    let correo = document.getElementById("correoRegistro").value.trim();

    let contrasena = document.getElementById("contrasenaRegistro").value;

    if (!nombre || !correo || !contrasena) {

        alert("Completa todos los campos.");

        return;
    }

    try {

        let respuesta = await fetch(API + "/registro", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                nombre: nombre,
                correo: correo,
                contrasena: contrasena
            })

        });

        let datos = await respuesta.json();

        if (!respuesta.ok) {

            alert(datos.mensaje || "Error al registrar usuario.");

            return;
        }

        alert("¡Cuenta creada correctamente!");

        document.querySelector("form").reset();

    } catch (error) {

        console.log(error);

        alert("No se pudo conectar con el servidor.");
    }
}

async function iniciarSesion(evento) {

    evento.preventDefault();

    let correo = document.getElementById("correoLogin").value.trim();

    let contrasena = document.getElementById("contrasenaLogin").value;

    try {

        let respuesta = await fetch(API + "/login", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                correo: correo,
                contrasena: contrasena
            })

        });

        let datos = await respuesta.json();

        if (!respuesta.ok) {

            alert(datos.mensaje || "Error al iniciar sesión.");

            return;
        }

        localStorage.setItem("tokenStudimarket", datos.token);

        localStorage.setItem("usuarioNombre", datos.usuario.nombre);

        localStorage.setItem("usuarioCorreo", datos.usuario.correo);

        alert("¡Bienvenido a Studimarket!");

        window.location.href = "perfil.html";

    } catch (error) {

        console.log(error);

        alert("No se pudo conectar con el servidor.");
    }
}

async function mostrarDatosPerfil() {

    let nombreElemento = document.getElementById("nombreUsuario");

    let correoElemento = document.getElementById("correoUsuario");

    let usuario = await verificarSesion();

    if (!usuario) {

        if (nombreElemento) {
            nombreElemento.textContent = "No has iniciado sesión";
        }

        if (correoElemento) {
            correoElemento.textContent = "No disponible";
        }

        return;
    }

    if (nombreElemento) {
        nombreElemento.textContent = usuario.nombre;
    }

    if (correoElemento) {
        correoElemento.textContent = usuario.correo;
    }
}

async function cerrarSesion() {

    try {

        await fetch(API + "/cerrar-sesion", {

            method: "POST",

            headers: encabezadoSesion()

        });

    } catch (error) {

        console.log(error);
    }

    localStorage.removeItem("tokenStudimarket");

    localStorage.removeItem("usuarioNombre");

    localStorage.removeItem("usuarioCorreo");

    alert("Sesión cerrada correctamente.");

    window.location.href = "sesion.html";
}

function obtenerCarrito() {

    return JSON.parse(localStorage.getItem("carrito")) || [];
}

function agregarAlCarrito(nombre, precio) {

    let carrito = obtenerCarrito();

    carrito.push({
        nombre: nombre,
        precio: Number(precio)
    });

    localStorage.setItem("carrito", JSON.stringify(carrito));

    alert("¡Producto agregado al carrito!");
}

function mostrarCarrito() {

    let contenedor = document.getElementById("productos");

    let totalElemento = document.getElementById("total");

    if (!contenedor) return;

    let carrito = obtenerCarrito();

    contenedor.innerHTML = "";

    let total = 0;

    if (carrito.length === 0) {

        contenedor.innerHTML = "<p>Tu carrito está vacío.</p>";
    }

    carrito.forEach(function(producto, indice) {

        total += Number(producto.precio);

        contenedor.innerHTML += `
            <div class="producto">

                <h3>${producto.nombre}</h3>

                <p>$${producto.precio} MXN</p>

                <button onclick="eliminarDelCarrito(${indice})">
                    Eliminar
                </button>

            </div>
        `;
    });

    if (totalElemento) {

        totalElemento.textContent = "Total: $" + total + " MXN";
    }
}

function eliminarDelCarrito(indice) {

    let carrito = obtenerCarrito();

    carrito.splice(indice, 1);

    localStorage.setItem("carrito", JSON.stringify(carrito));

    mostrarCarrito();
}

function vaciarCarrito() {

    localStorage.removeItem("carrito");

    mostrarCarrito();
}

function finalizarCompra() {

    let carrito = obtenerCarrito();

    if (carrito.length === 0) {

        alert("Tu carrito está vacío.");

        return;
    }

    alert("¡Gracias por tu compra en Studimarket!");

    localStorage.removeItem("carrito");

    mostrarCarrito();
}

function continuarCompra() {

    let carrito = obtenerCarrito();

    if (carrito.length === 0) {

        alert("Tu carrito está vacío.");

        return;
    }

    window.location.href = "pago.html";
}

document.addEventListener("DOMContentLoaded", function() {

    if (document.getElementById("catalogo")) {

        if (document.getElementById("busqueda")) {
            buscarProductos();
        } else {
            mostrarProductos();
        }
    }

    if (document.getElementById("productos")) {
        mostrarCarrito();
    }

    if (document.getElementById("nombreUsuario")) {
        mostrarDatosPerfil();
    }

    if (
        document.getElementById("listaMisPublicaciones") ||
        document.getElementById("misPublicaciones")
    ) {
        mostrarPublicacionesPerfil();
    }

});
