const mongoose = require('mongoose');

module.exports = {
  User: require('./User'),
  Course: require('./Course'),
  Level: require('./Level'),
  Month: require('./Month'),
  Session: require('./Session'),
  Content: require('./Content'),
  Enrollment: require('./Enrollment'),
  ContentProgress: require('./ContentProgress'),
  Review: require('./Review'),
  Notification: require('./Notification'),
  SystemSetting: require('./SystemSetting'),
};
