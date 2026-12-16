const Sequelize = require('sequelize');
module.exports = function(sequelize, DataTypes) {
  return sequelize.define('Orders', {
    orderId: {
      autoIncrement: true,
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      field: 'OrderID'
    },
    article: {
      type: DataTypes.STRING(20),
      allowNull: false,
      field: 'Article'
    },
    status: {
      type: DataTypes.STRING(20),
      allowNull: false,
      field: 'Status'
    },
    address: {
      type: DataTypes.STRING(150),
      allowNull: true,
      field: 'Address'
    },
    orderDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      field: 'OrderDate'
    },
    receiveDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      field: 'ReceiveDate'
    }
  }, {
    sequelize,
    tableName: 'Orders',
    schema: 'dbo',
    timestamps: false,
    indexes: [
      {
        name: "PK__Orders__C3905BAF7F19F855",
        unique: true,
        fields: [
          { name: "OrderID" },
        ]
      },
    ]
  });
};
