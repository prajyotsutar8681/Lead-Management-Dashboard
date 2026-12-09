const mongoose = require('mongoose');

const masterTemplateSchema = new mongoose.Schema(
  {
    projectType: {
      type: String,
      required: [true, 'Project type name is required'],
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    stages: {
      type: [
        {
          title: {
            type: String,
            required: true,
            trim: true,
          },
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('MasterTemplate', masterTemplateSchema);
