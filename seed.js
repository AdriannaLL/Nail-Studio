import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from './models/User.js';

// makes the test / test account
if (!process.env.MONGODB_URI) {
    console.error('Missing MONGODB_URI. Add it to your .env file.');
    process.exit(1);
}

await mongoose.connect(process.env.MONGODB_URI);

const passwordHash = await bcrypt.hash('test', 12);
await User.findOneAndUpdate({ username: 'test' }, { username: 'test', email: 'test@nailstudio.app', passwordHash }, { upsert: true, runValidators: true });

console.log('Test account ready: username "test", password "test"');
await mongoose.disconnect();