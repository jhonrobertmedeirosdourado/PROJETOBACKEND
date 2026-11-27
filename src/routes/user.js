const router = require('express').Router();
const ctrl = require('../controllers/userController');
const auth = require('../middleware/auth');
const wrap = require('../utils/asyncHandler');

// Públicas: cadastro e geração do token (sem elas ninguém conseguiria obter um JWT)
router.post('/token', wrap(ctrl.token)); // precisa vir antes de "/:id"
router.post('/', wrap(ctrl.create));
router.get('/:id', wrap(ctrl.getById));
// Protegidas por JWT
router.put('/:id', auth, wrap(ctrl.update));
router.delete('/:id', auth, wrap(ctrl.remove));

module.exports = router;
