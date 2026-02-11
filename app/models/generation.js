import mongoose from 'mongoose';

const generationSchema = new mongoose.Schema({
    jobId: { type: String, required: true, unique: true },
    userId: { type: String, required: true },
    status: { type: String, enum: ['pending', 'processing', 'completed', 'failed'], default: 'pending' },
    inputImages: {
        person: String,
        clothing: [String]
    },
    outputImages: [{
        pose: String,
        url: String
    }],
    error: String,
    creditsDeducted: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

generationSchema.pre('save', function () {
    this.updatedAt = Date.now();
});

export const Generation = mongoose.model('Generation', generationSchema, 'try-ons-generations');
