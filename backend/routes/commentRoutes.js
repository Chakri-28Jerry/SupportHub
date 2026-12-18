const express = require('express');
const ctrl = require('../controllers/commentController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);

router.route('/:ticketId').post(ctrl.addComment).get(ctrl.getComments);

module.exports = router;
