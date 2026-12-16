const Sequelize = require('sequelize');
module.exports = function(sequelize, DataTypes) {
  return sequelize.define('Products', {
    productId: {
      autoIncrement: true,
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      field: 'ProductID'
    },
    article: {
      type: DataTypes.STRING(20),
      allowNull: false,
      field: 'Article'
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      field: 'Name'
    },
    category: {
      type: DataTypes.STRING(30),
      allowNull: false,
      field: 'Category'
    },
    description: {
      type: DataTypes.STRING(1000),
      allowNull: false,
      field: 'Description'
    },
    manufacturer: {
      type: DataTypes.STRING(100),
      allowNull: false,
      field: 'Manufacturer'
    },
    importer: {
      type: DataTypes.STRING(100),
      allowNull: false,
      field: 'Importer'
    },
    price: {
      type: DataTypes.FLOAT,
      allowNull: false,
      field: 'Price'
    },
    unit: {
      type: DataTypes.STRING(15),
      allowNull: false,
      field: 'Unit'
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'Quantity'
    },
    discount: {
      type: DataTypes.FLOAT,
      allowNull: false,
      field: 'Discount'
    },
    picture: {
      type: DataTypes.STRING(50),
      allowNull: true,
      field: 'Picture'
    }
  }, {
    sequelize,
    tableName: 'Products',
    schema: 'dbo',
    timestamps: false,
    indexes: [
      {
        name: "PK__Products__B40CC6ED4477A654",
        unique: true,
        fields: [
          { name: "ProductID" },
        ]
      },
    ]
  });
};
