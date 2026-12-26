const mysql = require("mysql2");

const conexion = mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,

    ssl: {
        ca: process.env.DB_CA_CERT,
        rejectUnauthorized: true
    }
});

conexion.connect(function(error) {
    if (error) {
        console.log("Error de conexión:", error);
    } else {
        console.log("Conexión exitosa a Studimarket");
    }
});

module.exports = conexion;
