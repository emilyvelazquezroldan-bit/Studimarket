const express = require("express");
const cors = require("cors");
const conexion = require("./conexion");
const crypto = require("crypto");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const app = express();

app.use(cors());
app.use(express.json());

const carpetaImagenes = path.join(__dirname, "uploads");

if (!fs.existsSync(carpetaImagenes)) {
    fs.mkdirSync(carpetaImagenes, { recursive: true });
}

app.use("/uploads", express.static(carpetaImagenes));

const almacenamiento = multer.diskStorage({

    destination: function(req, file, cb) {
        cb(null, carpetaImagenes);
    },

    filename: function(req, file, cb) {

        const extension = path.extname(file.originalname).toLowerCase();

        const nombre = Date.now() + "-" +
            crypto.randomBytes(6).toString("hex") + extension;

        cb(null, nombre);
    }

});

const subirImagen = multer({

    storage: almacenamiento,

    limits: {
        fileSize: 5 * 1024 * 1024
    },

    fileFilter: function(req, file, cb) {

        if (file.mimetype.startsWith("image/")) {
            cb(null, true);
        } else {
            cb(new Error("Solo se permiten imágenes."));
        }

    }

});

function verificarSesion(req, res, next) {

    let token = req.headers.authorization;

    if (!token) {

        return res.status(401).json({
            mensaje: "Debes iniciar sesión."
        });

    }

    token = token.replace("Bearer ", "");

    let sql = `
        SELECT usuarios.id, usuarios.nombre, usuarios.correo
        FROM sesiones
        INNER JOIN usuarios
        ON sesiones.usuario_id = usuarios.id
        WHERE sesiones.token = ?
        AND sesiones.fecha_expiracion > NOW()
    `;

    conexion.query(sql, [token], function(error, resultados) {

        if (error) {
            return res.status(500).json(error);
        }

        if (resultados.length === 0) {

            return res.status(401).json({
                mensaje: "Sesión no válida."
            });

        }

        req.usuario = resultados[0];

        next();

    });

}

app.post("/registro", function(req, res) {

    let nombre = req.body.nombre;
    let correo = req.body.correo;
    let contrasena = req.body.contrasena;

    if (!nombre || !correo || !contrasena) {

        return res.status(400).json({
            mensaje: "Completa todos los campos."
        });

    }

    let sql = `
        INSERT INTO usuarios
        (nombre, correo, contrasena)
        VALUES (?, ?, ?)
    `;

    conexion.query(
        sql,
        [nombre.trim(), correo.trim(), contrasena],
        function(error, resultado) {

            if (error) {

                if (error.code === "ER_DUP_ENTRY") {

                    return res.status(409).json({
                        mensaje: "Este correo ya está registrado."
                    });

                }

                return res.status(500).json(error);

            }

            res.json({
                mensaje: "Cuenta creada correctamente.",
                id: resultado.insertId
            });

        }
    );

});

app.post("/login", function(req, res) {

    let correo = req.body.correo;
    let contrasena = req.body.contrasena;

    let sql = `
        SELECT id, nombre, correo
        FROM usuarios
        WHERE correo = ?
        AND contrasena = ?
    `;

    conexion.query(
        sql,
        [correo.trim(), contrasena],
        function(error, resultados) {

            if (error) {
                return res.status(500).json(error);
            }

            if (resultados.length === 0) {

                return res.status(401).json({
                    mensaje: "Correo o contraseña incorrectos."
                });

            }

            let usuario = resultados[0];

            let token = crypto.randomBytes(40).toString("hex");

            let sqlSesion = `
                INSERT INTO sesiones
                (token, usuario_id, fecha_expiracion)
                VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 7 DAY))
            `;

            conexion.query(
                sqlSesion,
                [token, usuario.id],
                function(error) {

                    if (error) {
                        return res.status(500).json(error);
                    }

                    res.json({
                        mensaje: "Bienvenido a Studimarket.",
                        token: token,
                        usuario: usuario
                    });

                }
            );

        }
    );

});

app.get("/sesion", verificarSesion, function(req, res) {

    res.json({
        usuario: req.usuario
    });

});

app.post("/cerrar-sesion", function(req, res) {

    let token = req.headers.authorization;

    if (!token) {
        return res.json({
            mensaje: "Sesión cerrada."
        });
    }

    token = token.replace("Bearer ", "");

    conexion.query(
        "DELETE FROM sesiones WHERE token = ?",
        [token],
        function(error) {

            if (error) {
                return res.status(500).json(error);
            }

            res.json({
                mensaje: "Sesión cerrada correctamente."
            });

        }
    );

});

app.get("/usuarios", function(req, res) {

    conexion.query(
        "SELECT id, nombre, correo FROM usuarios",
        function(error, resultados) {

            if (error) {
                return res.status(500).json(error);
            }

            res.json(resultados);

        }
    );

});
app.get("/productos", function(req, res) {

    let categoria = req.query.categoria;

    let sql = "SELECT * FROM productos";
    let parametros = [];

    if (categoria && categoria !== "todos") {

        sql += " WHERE LOWER(TRIM(categoria)) = LOWER(?)";

        parametros.push(categoria);
    }

    conexion.query(sql, parametros, function(error, resultados) {

        if (error) {

            console.log("Error al obtener productos:", error);

            return res.status(500).json({
                mensaje: "Error al consultar los productos."
            });
        }

        res.json(resultados);

    });

});

app.post(
    "/productos",
    verificarSesion,
    subirImagen.single("imagen"),
    function(req, res) {

        let nombre = req.body.nombre;
        let precio = Number(req.body.precio);
        let categoria = req.body.categoria;
        let descripcion = req.body.descripcion;

        if (
            !nombre ||
            !descripcion ||
            !categoria ||
            !Number.isFinite(precio) ||
            precio <= 0
        ) {

            if (req.file && fs.existsSync(req.file.path)) {
                fs.unlinkSync(req.file.path);
            }

            return res.status(400).json({
                mensaje: "Completa correctamente todos los campos."
            });

        }

        if (!req.file) {

            return res.status(400).json({
                mensaje: "Debes seleccionar una imagen."
            });

        }

        let correo = req.usuario.correo;

        let imagen = "/uploads/" + req.file.filename;

        let sql = `
            INSERT INTO productos
            (nombre, precio, categoria, descripcion, correo_vendedor, imagen)
            VALUES (?, ?, ?, ?, ?, ?)
        `;

        conexion.query(
            sql,
            [nombre, precio, categoria, descripcion, correo, imagen],
            function(error, resultado) {

                if (error) {

                    if (fs.existsSync(req.file.path)) {
                        fs.unlinkSync(req.file.path);
                    }

                    return res.status(500).json(error);

                }

                res.json({
                    mensaje: "Producto publicado correctamente.",
                    id: resultado.insertId,
                    imagen: imagen
                });

            }
        );

    }
);

app.get("/mis-publicaciones", verificarSesion, function(req, res) {

    let sql = `
        SELECT *
        FROM productos
        WHERE correo_vendedor = ?
    `;

    conexion.query(
        sql,
        [req.usuario.correo],
        function(error, resultados) {

            if (error) {
                return res.status(500).json(error);
            }

            res.json(resultados);

        }
    );

});

app.delete("/productos/:id", verificarSesion, function(req, res) {

    let id = req.params.id;

    let sql = `
        SELECT imagen
        FROM productos
        WHERE id = ?
        AND correo_vendedor = ?
    `;

    conexion.query(
        sql,
        [id, req.usuario.correo],
        function(error, resultados) {

            if (error) {
                return res.status(500).json(error);
            }

            if (resultados.length === 0) {

                return res.status(404).json({
                    mensaje: "No se encontró la publicación."
                });

            }

            let imagen = resultados[0].imagen;

            conexion.query(
                "DELETE FROM productos WHERE id = ? AND correo_vendedor = ?",
                [id, req.usuario.correo],
                function(error) {

                    if (error) {
                        return res.status(500).json(error);
                    }

                    if (imagen && imagen.startsWith("/uploads/")) {

                        let archivo = path.join(
                            carpetaImagenes,
                            path.basename(imagen)
                        );

                        if (fs.existsSync(archivo)) {
                            fs.unlinkSync(archivo);
                        }

                    }

                    res.json({
                        mensaje: "Publicación eliminada correctamente."
                    });

                }
            );

        }
    );

});

app.use(function(error, req, res, next) {

    if (error instanceof multer.MulterError) {

        return res.status(400).json({
            mensaje: "La imagen supera el límite de 5 MB."
        });

    }

    if (error) {

        return res.status(400).json({
            mensaje: error.message
        });

    }

    next();

});

app.listen(3000, function() {

    console.log("Servidor iniciado en el puerto 3000");

});