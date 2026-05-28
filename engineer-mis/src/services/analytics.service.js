import Engineer from '../models/Engineer.js';

// ── Dashboard analytics ───────────────────────────────────────────────────────

export async function getDashboardAnalytics({ startDate, endDate } = {}) {
  const now        = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd   = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);

  // Daily range — caller-supplied or default to last 7 days
  const rangeEnd   = endDate   ? new Date(endDate)   : todayStart;
  const rangeStart = startDate ? new Date(startDate) : (() => {
    const d = new Date(todayStart);
    d.setDate(d.getDate() - 6);
    return d;
  })();

  const [
    totalProfiles,
    profilesToday,
    todayProfilesList,
    topContributors,
    dailyAdditions,
    recentActivity,
    activeContributorIds,
  ] = await Promise.all([

    // 1. Total active profiles
    Engineer.countDocuments({ deleted: { $ne: true } }),

    // 2. Profiles added today — count
    Engineer.countDocuments({
      deleted:   { $ne: true },
      createdAt: { $gte: todayStart, $lt: todayEnd },
    }),

    // 3. Profiles added today — list (for drill-down modal)
    Engineer.find({
      deleted:   { $ne: true },
      createdAt: { $gte: todayStart, $lt: todayEnd },
    })
      .sort({ createdAt: -1 })
      .select('name skills availability experienceYears rate engineerType createdAt createdBy')
      .populate('createdBy', 'email')
      .lean(),

    // 4. Top contributors (all-time profile count)
    Engineer.aggregate([
      { $match: { deleted: { $ne: true }, createdBy: { $ne: null } } },
      { $group: { _id: '$createdBy', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from:         'users',
          localField:   '_id',
          foreignField: '_id',
          as:           'user',
        },
      },
      { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id:   1,
          count: 1,
          email: '$user.email',
          role:  '$user.role',
        },
      },
    ]),

    // 5. Daily profile additions for the requested range
    Engineer.aggregate([
      {
        $match: {
          deleted:   { $ne: true },
          createdAt: { $gte: rangeStart, $lte: new Date(rangeEnd.getTime() + 24 * 60 * 60 * 1000 - 1) },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          total: { $sum: 1 },
          byContributors: {
            $sum: { $cond: [{ $ne: ['$createdBy', null] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]),

    // 6. Recent activity — last 10 profiles added by contributors
    Engineer.find({ deleted: { $ne: true }, createdBy: { $ne: null } })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('createdBy', 'email role')
      .lean(),

    // 7. Distinct contributor IDs (for active count)
    Engineer.distinct('createdBy', {
      deleted:   { $ne: true },
      createdBy: { $ne: null },
    }),
  ]);

  return {
    stats: {
      totalProfiles,
      profilesToday,
      activeContributors: activeContributorIds.filter(Boolean).length,
      topContributor:     topContributors[0]
        ? { email: topContributors[0].email, count: topContributors[0].count }
        : null,
    },
    dailyAdditions:    fillDailyGaps(dailyAdditions, rangeStart, rangeEnd),
    todayProfilesList: todayProfilesList.map(eng => ({
      _id:          eng._id,
      name:         eng.name,
      availability: eng.availability,
      experienceYears: eng.experienceYears,
      rate:         eng.rate,
      engineerType: eng.engineerType,
      primarySkill: eng.skills?.[0] ?? null,
      createdAt:    eng.createdAt,
      addedBy:      eng.createdBy?.email ?? null,
    })),
    topContributors: topContributors.map(c => ({
      id:    String(c._id),
      email: c.email ?? '(unknown)',
      role:  c.role  ?? 'contributor',
      count: c.count,
    })),
    recentActivity: recentActivity.map(eng => ({
      _id:          eng._id,
      name:         eng.name,
      primarySkill: eng.skills?.[0] ?? null,
      createdAt:    eng.createdAt,
      createdBy:    eng.createdBy
        ? { id: String(eng.createdBy._id ?? eng.createdBy), email: eng.createdBy.email ?? null }
        : null,
    })),
  };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function fillDailyGaps(data, startDate, endDate) {
  const map = {};
  data.forEach(d => { map[d._id] = d; });

  const result = [];
  const cur    = new Date(startDate);
  while (cur <= endDate) {
    const key = cur.toISOString().slice(0, 10);
    result.push({
      date:           key,
      label:          formatLabel(key),
      total:          map[key]?.total          ?? 0,
      byContributors: map[key]?.byContributors ?? 0,
    });
    cur.setDate(cur.getDate() + 1);
  }
  return result;
}

function formatLabel(isoDate) {
  const d = new Date(isoDate);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
