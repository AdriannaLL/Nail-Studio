import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
        minlength: 3,
        maxlength: 24,
    },
    passwordHash: { type: String, required: true },
}, { timestamps: true }, );

// never send the hash
userSchema.methods.toPublic = function() {
    return { id: this._id.toString(), username: this.username };
};

export default mongoose.model('User', userSchema);