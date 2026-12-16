const Sequelize = require('sequelize');
module.exports = function(sequelize, DataTypes) {
  return sequelize.define('Users', {
    userId: {
      autoIncrement: true,
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      field: 'UserID'
    },
    fio: {
      type: DataTypes.STRING(100),
      allowNull: false,
      field: 'FIO'
    },
    role: {
      type: DataTypes.STRING(20),
      allowNull: false,
      field: 'Role'
    },
    login: {
      type: DataTypes.STRING(20),
      allowNull: false,
      field: 'Login'
    },
    password: {
      type: DataTypes.STRING(20),
      allowNull: false,
      field: 'Password'
    }
  }, {
    sequelize,
    tableName: 'Users',
    schema: 'dbo',
    timestamps: false,
    indexes: [
      {
        name: "PK__Users__1788CCAC2ADF6CA5",
        unique: true,
        fields: [
          { name: "UserID" },
        ]
      },
    ]
  });
};
