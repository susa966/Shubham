const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/', (req, res) => {
  try {
    const { category, search } = req.query;
    let query = 'SELECT * FROM courses';
    const params = [];
    const conditions = [];

    if (category) {
      conditions.push('category = ?');
      params.push(category);
    }

    if (search) {
      conditions.push('(title LIKE ? OR description LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY created_at DESC';

    const courses = db.prepare(query).all(...params);
    res.json({ courses });
  } catch (error) {
    console.error('Error fetching courses:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/categories', (req, res) => {
  try {
    const categories = db.prepare('SELECT DISTINCT category FROM courses WHERE category IS NOT NULL').all();
    res.json({ categories: categories.map(c => c.category) });
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(req.params.id);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }
    res.json({ course });
  } catch (error) {
    console.error('Error fetching course:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', authenticateToken, requireAdmin, (req, res) => {
  try {
    const { title, description, image_url, price, category } = req.body;

    if (!title || price === undefined) {
      return res.status(400).json({ error: 'Title and price are required' });
    }

    const id = uuidv4();
    db.prepare(`
      INSERT INTO courses (id, title, description, image_url, price, category)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, title, description || '', image_url || '', price, category || '');

    const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(id);
    res.status(201).json({ message: 'Course created successfully', course });
  } catch (error) {
    console.error('Error creating course:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', authenticateToken, requireAdmin, (req, res) => {
  try {
    const { title, description, image_url, price, category } = req.body;
    const { id } = req.params;

    const existingCourse = db.prepare('SELECT * FROM courses WHERE id = ?').get(id);
    if (!existingCourse) {
      return res.status(404).json({ error: 'Course not found' });
    }

    db.prepare(`
      UPDATE courses 
      SET title = ?, description = ?, image_url = ?, price = ?, category = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      title || existingCourse.title,
      description !== undefined ? description : existingCourse.description,
      image_url !== undefined ? image_url : existingCourse.image_url,
      price !== undefined ? price : existingCourse.price,
      category !== undefined ? category : existingCourse.category,
      id
    );

    const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(id);
    res.json({ message: 'Course updated successfully', course });
  } catch (error) {
    console.error('Error updating course:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', authenticateToken, requireAdmin, (req, res) => {
  try {
    const { id } = req.params;

    const existingCourse = db.prepare('SELECT * FROM courses WHERE id = ?').get(id);
    if (!existingCourse) {
      return res.status(404).json({ error: 'Course not found' });
    }

    db.prepare('DELETE FROM enrollments WHERE course_id = ?').run(id);
    db.prepare('DELETE FROM courses WHERE id = ?').run(id);

    res.json({ message: 'Course deleted successfully' });
  } catch (error) {
    console.error('Error deleting course:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
