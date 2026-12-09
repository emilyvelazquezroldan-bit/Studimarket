const mysql = require("mysql2");

const conexion = mysql.createConnection({

    host: "localhost",
    user: "root",
    password: "",
    database: "studimarket"

});

conexion.connect(function(error) {

    if (error) {

        console.log("Error al conectar con MySQL:");
        console.log(error);

        return;

    }

    console.log("Conexión exitosa a Studimarket");

});

module.exports = conexion;