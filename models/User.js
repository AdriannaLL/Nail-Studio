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
    email: {
        type: String,
        unique: true,
        sparse: true,
        lowercase: true,
        trim: true,
        maxlength: 254,
    },
    passwordHash: { type: String, required: true },
}, { timestamps: true });

// never send the hash
userSchema.methods.toPublic = function() {
    return { id: this._id.toString(), username: this.username, email: this.email };
};

export default mongoose.model('User', userSchema);