// Shared toJSON: _id -> id (string), drop __v, so the frontend gets `id`.
module.exports = {
  versionKey: false,
  toJSON: {
    virtuals: false,
    versionKey: false,
    transform: (_doc, ret) => {
      ret.id = String(ret._id);
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  },
};
