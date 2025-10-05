const express = require('express');
const { getTasks, createTask, updateTask, deleteTask, generateReport } = require('../controllers/taskController');
const { auth } = require('../middleware/auth');
const router = express.Router();

router.use(auth);
router.get('/', getTasks);
router.get('/report', generateReport);
router.post('/', createTask);
router.put('/:id', updateTask);
router.delete('/:id', deleteTask);

module.exports = router;