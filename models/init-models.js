var DataTypes = require("sequelize").DataTypes;
var _OrderItems = require("./OrderItems");
var _Orders = require("./Orders");
var _Products = require("./Products");
var _Users = require("./Users");

function initModels(sequelize) {
  var OrderItems = _OrderItems(sequelize, DataTypes);
  var Orders = _Orders(sequelize, DataTypes);
  var Products = _Products(sequelize, DataTypes);
  var Users = _Users(sequelize, DataTypes);

  OrderItems.belongsTo(Orders, { as: "order", foreignKey: "orderId"});
  Orders.hasMany(OrderItems, { as: "orderItems", foreignKey: "orderId"});
  OrderItems.belongsTo(Products, { as: "product", foreignKey: "productId"});
  Products.hasMany(OrderItems, { as: "orderItems", foreignKey: "productId"});

  return {
    OrderItems,
    Orders,
    Products,
    Users
  };
}
module.exports = initModels;
module.exports.initModels = initModels;
module.exports.default = initModels;
