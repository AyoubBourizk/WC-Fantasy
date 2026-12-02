const { pool } = require('../config/db');

// Private league data is for members, the owner and admins only.
// Returns null when allowed, otherwise [status, message].
async function privateLeagueDenied(leagueId, user) {
  const r = await pool.query(
    `SELECT l.is_private, l.owner_id,
            EXISTS (SELECT 1 FROM league_members m WHERE m.league_id = l.id AND m.user_id = $2) AS is_member
       FROM leagues l WHERE l.id = $1`,
    [leagueId, user.id]
  );
  if (r.rows.length === 0) return [404, 'League not found'];
  const l = r.rows[0];
  if (l.is_private && !l.is_member && l.owner_id !== user.id && user.role !== 'admin') {
    return [403, 'You are not a member of this league'];
  }
  return null;
}

// Same check, starting from a battle id.
async function battleLeagueDenied(battleId, user) {
  const r = await pool.query('SELECT league_id FROM battles WHERE id = $1', [battleId]);
  if (r.rows.length === 0) return [404, 'Battle not found'];
  return privateLeagueDenied(r.rows[0].league_id, user);
}

module.exports = { privateLeagueDenied, battleLeagueDenied };
