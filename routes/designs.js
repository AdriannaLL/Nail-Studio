import { Router } from 'express';
import mongoose from 'mongoose';
import Design from '../models/Design.js';
import { cleanDesign, cleanTitle } from '../lib/cleanDesign.js';

const router = Router();
const MAX_DESIGNS = 200;

// only this user's design
function findMine(req) {
    if (!mongoose.isValidObjectId(req.params.id)) return null;
    return { _id: req.params.id, owner: req.session.userId };
}

const notFound = res => res.status(404).json({ error: 'Design not found.' });

router.get('/', async(req, res) => {
    const designs = await Design.find({ owner: req.session.userId }).sort({ updatedAt: -1 });
    res.json({ designs: designs.map(d => d.toPublic()) });
});

router.get('/:id', async(req, res) => {
    const filter = findMine(req);
    const design = filter && (await Design.findOne(filter));
    if (!design) return notFound(res);
    res.json({ design: design.toPublic() });
});

router.post('/', async(req, res) => {
    const { design, error } = cleanDesign(req.body);
    if (error) return res.status(400).json({ error });

    const count = await Design.countDocuments({ owner: req.session.userId });
    if (count >= MAX_DESIGNS) {
        return res.status(400).json({ error: `You can save up to ${MAX_DESIGNS} designs. Delete some first.` });
    }

    const saved = await Design.create({...design, owner: req.session.userId });
    res.status(201).json({ design: saved.toPublic() });
});

router.put('/:id', async(req, res) => {
    const { design, error } = cleanDesign(req.body);
    if (error) return res.status(400).json({ error });

    const filter = findMine(req);
    const saved = filter && (await Design.findOneAndUpdate(filter, design, { returnDocument: 'after', runValidators: true }));
    if (!saved) return notFound(res);
    res.json({ design: saved.toPublic() });
});

// rename only
router.patch('/:id', async(req, res) => {
    const title = cleanTitle((req.body || {}).title);
    if (!title) return res.status(400).json({ error: 'Name must be 1-60 characters.' });

    const filter = findMine(req);
    const saved = filter && (await Design.findOneAndUpdate(filter, { title }, { returnDocument: 'after', runValidators: true }));
    if (!saved) return notFound(res);
    res.json({ design: saved.toPublic() });
});

router.delete('/:id', async(req, res) => {
    const filter = findMine(req);
    const removed = filter && (await Design.findOneAndDelete(filter));
    if (!removed) return notFound(res);
    res.json({ ok: true });
});

export default router;