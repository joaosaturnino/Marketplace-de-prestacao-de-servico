import { Router } from 'express';
import { query } from '../db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { auditEvent } from '../services/audit.js';
import { normalizeText } from '../services/validation.js';

const router = Router();

function validHttpUrl(value) {
  if (!value) return true;
  try { return ['http:', 'https:'].includes(new URL(value).protocol); } catch { return false; }
}

router.get('/', async (req, res, next) => {
  try {
    const search = normalizeText(req.query.search, 100);
    const city = normalizeText(req.query.city, 90);
    const params = [];
    const filters = ["u.status = 'ATIVO'"];
    if (search) {
      filters.push('(u.name LIKE ? OR pp.bio LIKE ? OR EXISTS (SELECT 1 FROM services sx WHERE sx.provider_id = u.id AND sx.status = \'ATIVO\' AND sx.title LIKE ?))');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (city) { filters.push('pp.city LIKE ?'); params.push(`%${city}%`); }
    const rows = await query(
      `SELECT u.id, u.name, pp.city, pp.state, pp.bio, pp.rating, pp.is_verified,
        COUNT(DISTINCT CASE WHEN s.status = 'ATIVO' THEN s.id END) AS services_count,
        COUNT(DISTINCT r.id) AS reviews_count,
        MIN(CASE WHEN s.status = 'ATIVO' THEN s.price END) AS starting_price,
        GROUP_CONCAT(DISTINCT CASE WHEN s.status = 'ATIVO' THEN c.name END ORDER BY c.name SEPARATOR ', ') AS categories
      FROM users u
      JOIN provider_profiles pp ON pp.user_id = u.id
      LEFT JOIN services s ON s.provider_id = u.id
      LEFT JOIN service_categories c ON c.id = s.category_id
      LEFT JOIN reviews r ON r.provider_id = u.id
      WHERE u.role = 'PRESTADOR' AND ${filters.join(' AND ')}
      GROUP BY u.id, u.name, pp.city, pp.state, pp.bio, pp.rating, pp.is_verified
      ORDER BY pp.is_verified DESC, pp.rating DESC, reviews_count DESC, u.name`,
      params
    );
    return res.json(rows);
  } catch (error) { return next(error); }
});

router.get('/favorites/mine', authenticate, authorize('CLIENTE'), async (req, res, next) => {
  try {
    const rows = await query('SELECT provider_id FROM client_favorite_providers WHERE client_id = ? ORDER BY created_at DESC', [req.user.id]);
    return res.json(rows.map((row) => row.provider_id));
  } catch (error) { return next(error); }
});

router.post('/favorites/:providerId', authenticate, authorize('CLIENTE'), async (req, res, next) => {
  try {
    const providers = await query("SELECT id FROM users WHERE id = ? AND role = 'PRESTADOR' AND status = 'ATIVO' LIMIT 1", [req.params.providerId]);
    if (!providers[0]) return res.status(404).json({ message: 'Prestador não encontrado.' });
    await query('INSERT IGNORE INTO client_favorite_providers (client_id, provider_id) VALUES (?, ?)', [req.user.id, req.params.providerId]);
    return res.status(201).json({ message: 'Prestador adicionado aos favoritos.' });
  } catch (error) { return next(error); }
});

router.delete('/favorites/:providerId', authenticate, authorize('CLIENTE'), async (req, res, next) => {
  try {
    await query('DELETE FROM client_favorite_providers WHERE client_id = ? AND provider_id = ?', [req.user.id, req.params.providerId]);
    return res.json({ message: 'Prestador removido dos favoritos.' });
  } catch (error) { return next(error); }
});

router.get('/portfolio/mine', authenticate, authorize('PRESTADOR'), async (req, res, next) => {
  try {
    return res.json(await query('SELECT * FROM provider_portfolio WHERE provider_id = ? ORDER BY created_at DESC', [req.user.id]));
  } catch (error) { return next(error); }
});

router.post('/portfolio', authenticate, authorize('PRESTADOR'), async (req, res, next) => {
  const title = normalizeText(req.body.title, 120);
  const description = normalizeText(req.body.description, 700);
  const imageUrl = normalizeText(req.body.imageUrl, 500);
  const projectUrl = normalizeText(req.body.projectUrl, 500);
  if (!title || !description) return res.status(400).json({ message: 'Informe título e descrição do trabalho.' });
  if (!validHttpUrl(imageUrl) || !validHttpUrl(projectUrl)) return res.status(400).json({ message: 'Use endereços HTTP ou HTTPS válidos.' });
  try {
    const result = await query(
      'INSERT INTO provider_portfolio (provider_id, title, description, image_url, project_url) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, title, description, imageUrl || null, projectUrl || null]
    );
    await auditEvent(req, 'PROVIDER_PORTFOLIO_CREATED', { metadata: { portfolioId: result.insertId } });
    return res.status(201).json({ id: result.insertId, message: 'Trabalho adicionado ao portfólio.' });
  } catch (error) { return next(error); }
});

router.delete('/portfolio/:id', authenticate, authorize('PRESTADOR'), async (req, res, next) => {
  try {
    const result = await query('DELETE FROM provider_portfolio WHERE id = ? AND provider_id = ?', [req.params.id, req.user.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Item do portfólio não encontrado.' });
    await auditEvent(req, 'PROVIDER_PORTFOLIO_REMOVED', { metadata: { portfolioId: Number(req.params.id) } });
    return res.json({ message: 'Trabalho removido do portfólio.' });
  } catch (error) { return next(error); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const providers = await query(
      `SELECT u.id, u.name, pp.city, pp.state, pp.bio, pp.rating, pp.is_verified
      FROM users u JOIN provider_profiles pp ON pp.user_id = u.id
      WHERE u.id = ? AND u.role = 'PRESTADOR' AND u.status = 'ATIVO' LIMIT 1`,
      [req.params.id]
    );
    if (!providers[0]) return res.status(404).json({ message: 'Prestador não encontrado.' });
    const [services, reviews, portfolio, availability] = await Promise.all([
      query(`SELECT s.id, s.title, s.description, s.price, s.duration_minutes, c.name AS category_name FROM services s JOIN service_categories c ON c.id = s.category_id WHERE s.provider_id = ? AND s.status = 'ATIVO' ORDER BY s.created_at DESC`, [req.params.id]),
      query(`SELECT r.id, r.rating, r.comment, r.created_at, u.name AS client_name, s.title AS service_title FROM reviews r JOIN users u ON u.id = r.client_id JOIN service_requests sr ON sr.id = r.request_id JOIN services s ON s.id = sr.service_id WHERE r.provider_id = ? ORDER BY r.created_at DESC LIMIT 20`, [req.params.id]),
      query('SELECT id, title, description, image_url, project_url, created_at FROM provider_portfolio WHERE provider_id = ? ORDER BY created_at DESC', [req.params.id]),
      query('SELECT weekday, start_time, end_time FROM provider_availability WHERE provider_id = ? AND is_active = TRUE ORDER BY weekday', [req.params.id])
    ]);
    return res.json({ provider: providers[0], services, reviews, portfolio, availability });
  } catch (error) { return next(error); }
});

export default router;
