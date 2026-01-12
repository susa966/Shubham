const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/my-courses', authenticateToken, (req, res) => {
  try {
    const enrollments = db.prepare(`
      SELECT e.*, c.title, c.description, c.image_url, c.price, c.category
      FROM enrollments e
      JOIN courses c ON e.course_id = c.id
      WHERE e.user_id = ?
      ORDER BY e.purchased_at DESC
    `).all(req.user.id);

    res.json({ enrollments });
  } catch (error) {
    console.error('Error fetching enrollments:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/admin/all', authenticateToken, requireAdmin, (req, res) => {
  try {
    const enrollments = db.prepare(`
      SELECT e.*, u.name as student_name, u.email as student_email, 
             c.title as course_title, c.price as course_price
      FROM enrollments e
      JOIN users u ON e.user_id = u.id
      JOIN courses c ON e.course_id = c.id
      ORDER BY e.purchased_at DESC
    `).all();

    res.json({ enrollments });
  } catch (error) {
    console.error('Error fetching all enrollments:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/purchase/:courseId', authenticateToken, (req, res) => {
  try {
    const { courseId } = req.params;
    const userId = req.user.id;

    const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const existingEnrollment = db.prepare(
      'SELECT * FROM enrollments WHERE user_id = ? AND course_id = ?'
    ).get(userId, courseId);

    if (existingEnrollment) {
      return res.status(400).json({ error: 'Already enrolled in this course' });
    }

    const id = uuidv4();
    db.prepare(`
      INSERT INTO enrollments (id, user_id, course_id, payment_status)
      VALUES (?, ?, ?, 'paid')
    `).run(id, userId, courseId);

    const enrollment = db.prepare(`
      SELECT e.*, c.title, c.description, c.image_url, c.price, c.category
      FROM enrollments e
      JOIN courses c ON e.course_id = c.id
      WHERE e.id = ?
    `).get(id);

    res.status(201).json({ 
      message: 'Course purchased successfully', 
      enrollment 
    });
  } catch (error) {
    console.error('Error purchasing course:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/admin/:enrollmentId/status', authenticateToken, requireAdmin, (req, res) => {
  try {
    const { enrollmentId } = req.params;
    const { payment_status } = req.body;

    if (!['paid', 'pending'].includes(payment_status)) {
      return res.status(400).json({ error: 'Invalid payment status' });
    }

    const enrollment = db.prepare('SELECT * FROM enrollments WHERE id = ?').get(enrollmentId);
    if (!enrollment) {
      return res.status(404).json({ error: 'Enrollment not found' });
    }

    db.prepare('UPDATE enrollments SET payment_status = ? WHERE id = ?')
      .run(payment_status, enrollmentId);

    res.json({ message: 'Payment status updated successfully' });
  } catch (error) {
    console.error('Error updating payment status:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/check/:courseId', authenticateToken, (req, res) => {
  try {
    const { courseId } = req.params;
    const userId = req.user.id;

    const enrollment = db.prepare(
      'SELECT * FROM enrollments WHERE user_id = ? AND course_id = ?'
    ).get(userId, courseId);

    res.json({ enrolled: !!enrollment, enrollment });
  } catch (error) {
    console.error('Error checking enrollment:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
