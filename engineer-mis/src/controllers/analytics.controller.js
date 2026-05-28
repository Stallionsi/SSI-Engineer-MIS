import { getDashboardAnalytics } from '../services/analytics.service.js';
import { asyncHandler }          from '../utils/asyncHandler.js';

export const getAnalyticsDashboard = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;
  const data = await getDashboardAnalytics({ startDate, endDate });
  res.json({ success: true, data });
});
