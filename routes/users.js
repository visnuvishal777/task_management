const express = require('express');
const { getUsers, updateUser, deleteUser } = require('../controllers/userController');
const { auth, adminAuth } = require('../middleware/auth');
const router = express.Router();

router.use(auth);
router.use(adminAuth);
router.get('/', getUsers);
router.put('/:id', updateUser);
router.delete('/:id', deleteUser);

module.exports = router;