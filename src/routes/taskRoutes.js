const router = require('express').Router();
const auth = require('../middleware/auth');
const c = require('../controllers/taskController');

router.use(auth);
router.route('/').get(c.getTasks).post(c.createTask);
router.route('/:id').get(c.getTask).put(c.updateTask).delete(c.deleteTask);

module.exports = router;
