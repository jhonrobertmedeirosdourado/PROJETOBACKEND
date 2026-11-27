const router = require('express').Router();
const ctrl = require('../controllers/categoryController');
const auth = require('../middleware/auth');
const wrap = require('../utils/asyncHandler');

router.get('/search', wrap(ctrl.search)); // antes de "/:id"
router.get('/:id', wrap(ctrl.getById));
router.post('/', auth, wrap(ctrl.create));
router.put('/:id', auth, wrap(ctrl.update));
router.delete('/:id', auth, wrap(ctrl.remove));

module.exports = router;
