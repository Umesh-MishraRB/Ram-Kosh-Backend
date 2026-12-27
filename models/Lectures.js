
import mongoose from "mongoose";

const resourceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    categorySlug: {
      type: String,
      required: true,
      trim: true,
    },

    author: {
      type: String,
      default: "Author",
    },

    media: {
      provider: {
        type: String,
        enum: ["backblaze"],
        required: true,
      },
      objectKey: {
        type: String,
        required: true,
      },
      contentType: {
        type: String,
        enum: ["video", "book", "document", "notes"],
        required: true,
      },
    },

    thumbnail: {
      type: String,
      
    },

    durationSeconds: {
      type: Number,
      default: 0,
    },

    order: {
      type: Number,
      default: 0,
    },

    isPublished: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

const Resource = mongoose.model("Resource", resourceSchema);

export default Resource;
