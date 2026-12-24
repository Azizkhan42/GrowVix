import express from 'express';
import { generateContent, getContent, getContentById, updateContent, deleteContent, createContent, getContentIdeas, getContentCalendar, getJobStatus } from '../controllers/contentController.js';
import { getLatestCalendar } from '../controllers/calendarController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/generate', protect, generateContent);
router.get('/generate/job-status/:jobId', protect, getJobStatus);
router.get('/', protect, getContent);
router.post('/', protect, createContent);
router.get('/:id', protect, getContentById);
router.put('/:id', protect, updateContent);
router.delete('/:id', protect, deleteContent);
router.post('/ideas', protect, getContentIdeas);
router.post('/calendar', protect, getContentCalendar);
router.get('/calendar/latest', protect, getLatestCalendar);

export default router;
