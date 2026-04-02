const Router = require('express').Router;
const gameController = require('./game-controller'); 
const router = new Router();

// router.post('/', gameController.set); 
// router.get('/', gameController.get); 

router.post('/start', gameController.start);
router.post('/finish', gameController.finish);

module.exports = router;