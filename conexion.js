const mysql = require("mysql2");

const conexion = mysql.createConnection({
    host: "mysql-1c3564c0-emilyvelazquezroldan-c3f3.d.aivencloud.com",
    port: 25976,
    user: "avnadmin",
    password: "AVNS_0KjA5-xoQ6iGX3ngsXE",
    database: "defaultdb",

    ssl: {
         ca: fs.readFileSync("./ca.pem"),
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
