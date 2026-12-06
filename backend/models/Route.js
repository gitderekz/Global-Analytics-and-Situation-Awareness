const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define('Route', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    assetId: { type: DataTypes.INTEGER },
    name: { type: DataTypes.STRING(255) },
    travelMode: { type: DataTypes.ENUM('driving', 'walking', 'cycling', 'motorcycle', 'aircraft', 'ship', 'train'), defaultValue: 'driving' },
    status: { type: DataTypes.ENUM('active', 'completed', 'planned'), defaultValue: 'active' },
  }, { tableName: 'routes', timestamps: true });
};
