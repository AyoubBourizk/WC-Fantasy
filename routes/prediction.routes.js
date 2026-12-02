const router = require('express').Router();
const { authenticate, requireAdmin } = require('../middlewares/auth');
const {
  submitPrediction,
  getGameweekPredictions,
  getPredictionLeaderboard,
  resolvePredictions,
} = require('../controllers/prediction.controller');

router.use(authenticate);

router.post('/',                          submitPrediction);
router.get('/gameweek/:gwId',             getGameweekPredictions);
router.get('/leaderboard',                getPredictionLeaderboard);
router.post('/resolve/:gwId', requireAdmin, resolvePredictions);

module.exports = router;
