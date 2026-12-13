import mongoose from 'mongoose';

const { Schema } = mongoose;

const tipSchema = new Schema({
    style: String,
    color: String,
    shift: Number,
}, { _id: false }, );

// id: false so our own id field works
const charmSchema = new Schema({
    id: String,
    type: { type: String },
    x: Number,
    y: Number,
    size: Number,
    rotation: Number,
    color: String,
}, { _id: false, id: false }, );

const nailSchema = new Schema({
    finger: String,
    color: String,
    finish: String,
    accent: { type: String, default: null },
    tip: { type: tipSchema, default: null },
    charms: [charmSchema],
}, { _id: false }, );

const designSchema = new Schema({
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 60 },
    shape: { type: String, required: true },
    length: { type: Number, required: true },
    nails: [nailSchema],
}, { timestamps: true }, );

designSchema.methods.toPublic = function() {
    const { title, shape, length, nails } = this.toObject();
    return {
        id: this._id.toString(),
        title,
        shape,
        length,
        nails,
        createdAt: this.createdAt,
        updatedAt: this.updatedAt,
    };
};

export default mongoose.model('Design', designSchema);