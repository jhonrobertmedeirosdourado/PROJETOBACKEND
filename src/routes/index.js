const router = require('express').Router();

router.use('/user', require('./user'));
router.use('/category', require('./category'));
router.use('/product', require('./product'));

module.exports = router;
