const mongoose = require('mongoose');

const configVersionSchema = new mongoose.Schema({
  versionId: {
    type: String,
    required: true,
    unique: true
  },
  configData: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  createdBy: {
    type: String,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
}, {
  versionKey: false // Disable __v field
});

module.exports = mongoose.model('ConfigVersion', configVersionSchema);