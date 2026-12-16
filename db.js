const { Sequelize, DataTypes} = require('sequelize');

const db = new Sequelize('Pixel', 'server_pixel', 'server_pixel', {
    host: 'localhost',
    dialect: 'mssql',
    dialectOptions: {
        options: {
            encrypt: true,
            trustServerCertificate: true
        }
    }
});

module.exports = { db, DataTypes };