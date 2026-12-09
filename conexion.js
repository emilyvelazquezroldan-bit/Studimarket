const mysql = require("mysql2");

const conexion = mysql.createConnection({
    host: mysql-1c3564c0-emilyvelazquezroldan-c3f3.d.aivencloud.com,
    port: 25976,
    user: avnadmin,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: {
        rejectUnauthorized: true
    }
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
