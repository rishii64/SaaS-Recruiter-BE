const { Op } = require('sequelize');
const asyncHandler = require('../utils/asyncHandler');
const { toCsv, toExcelBuffer, toPdfBuffer } = require('../services/exportService');
const {
  User,
  Candidate,
  CandidateInvitation,
  Employer,
  EmployerUser,
  CandidateEmployerShare,
  Interview,
  SalesLead,
  Notification,
  AuditLog,
} = require('../models');

exports.getDashboardOverview = asyncHandler(async (req, res) => {
  const role = req.user.primaryRole;

  if (role === 'admin') {
    const [totalUsers, activeUsers, totalCandidates, totalInvitations, totalEmployers, totalLeads, wonLeads, recentLogs] =
      await Promise.all([
        User.count(),
        User.count({ where: { is_active: true } }),
        Candidate.count(),
        CandidateInvitation.count(),
        Employer.count(),
        SalesLead.count(),
        SalesLead.count({ where: { stage: 'won' } }),
        AuditLog.findAll({
          include: [{ model: User, as: 'user', attributes: ['full_name', 'email'] }],
          order: [['created_at', 'DESC']],
          limit: 8,
        }),
      ]);

    const candidatesByStatus = await Candidate.findAll({
      attributes: ['status', [Candidate.sequelize.fn('COUNT', Candidate.sequelize.col('id')), 'count']],
      group: ['status'],
      raw: true,
    });

    return res.json({
      success: true,
      data: {
        kpis: { totalUsers, activeUsers, totalCandidates, totalInvitations, totalEmployers, totalLeads, wonLeads },
        charts: { candidatesByStatus },
        recentActivity: recentLogs,
      },
    });
  }

  if (role === 'hr') {
    const [totalCandidates, sentInvitations, completedInvitations, pendingInvitations, shortlisted, interviewsScheduled] =
      await Promise.all([
        Candidate.count(),
        CandidateInvitation.count(),
        CandidateInvitation.count({ where: { status: 'completed' } }),
        CandidateInvitation.count({ where: { status: { [Op.in]: ['sent', 'pending'] } } }),
        Candidate.count({ where: { status: 'shortlisted' } }),
        Interview.count({ where: { status: 'scheduled' } }),
      ]);

    const candidatesByStatus = await Candidate.findAll({
      attributes: ['status', [Candidate.sequelize.fn('COUNT', Candidate.sequelize.col('id')), 'count']],
      group: ['status'],
      raw: true,
    });

    const recentInvitations = await CandidateInvitation.findAll({
      order: [['created_at', 'DESC']],
      limit: 6,
    });

    return res.json({
      success: true,
      data: {
        kpis: { totalCandidates, sentInvitations, completedInvitations, pendingInvitations, shortlisted, interviewsScheduled },
        charts: { candidatesByStatus },
        recentInvitations,
      },
    });
  }

  if (role === 'employer') {
    const link = await EmployerUser.findOne({ where: { user_id: req.user.id } });
    const employerId = link?.employer_id;
    const [sharedCount, shortlistedCount, interviewingCount, upcomingInterviews] = employerId
      ? await Promise.all([
          CandidateEmployerShare.count({ where: { employer_id: employerId } }),
          CandidateEmployerShare.count({ where: { employer_id: employerId, status: 'shortlisted' } }),
          CandidateEmployerShare.count({ where: { employer_id: employerId, status: 'interviewing' } }),
          Interview.findAll({
            where: { employer_id: employerId, status: 'scheduled' },
            include: [{ model: Candidate, as: 'candidate', attributes: ['id', 'full_name', 'headline'] }],
            order: [['scheduled_at', 'ASC']],
            limit: 5,
          }),
        ])
      : [0, 0, 0, []];

    return res.json({
      success: true,
      data: {
        kpis: { sharedCount, shortlistedCount, interviewingCount, upcomingCount: upcomingInterviews.length },
        upcomingInterviews,
      },
    });
  }

  if (role === 'sales') {
    const leads = await SalesLead.findAll({ where: { assigned_to: req.user.id } });
    const totalPipelineValue = leads.reduce((sum, l) => sum + Number(l.estimated_value || 0), 0);
    const wonCount = leads.filter((l) => l.stage === 'won').length;
    const conversionRate = leads.length ? Math.round((wonCount / leads.length) * 100) : 0;

    const byStage = {};
    leads.forEach((l) => {
      byStage[l.stage] = (byStage[l.stage] || 0) + 1;
    });

    return res.json({
      success: true,
      data: {
        kpis: { totalLeads: leads.length, wonCount, conversionRate, totalPipelineValue },
        charts: { leadsByStage: Object.entries(byStage).map(([stage, count]) => ({ stage, count })) },
        upcomingFollowUps: leads.filter((l) => l.next_follow_up_at).slice(0, 5),
      },
    });
  }

  // Candidate dashboard
  const candidate = await Candidate.findOne({ where: { user_id: req.user.id } });
  const interviews = candidate
    ? await Interview.findAll({
        where: { candidate_id: candidate.id },
        include: [{ model: Employer, as: 'employer', attributes: ['company_name'] }],
        order: [['scheduled_at', 'ASC']],
      })
    : [];

  return res.json({
    success: true,
    data: {
      kpis: {
        profileCompletion: candidate?.profile_completion || 0,
        status: candidate?.status || 'new',
        interviewsCount: interviews.length,
      },
      candidate,
      interviews,
    },
  });
});

exports.getNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.findAll({
    where: { user_id: req.user.id },
    order: [['created_at', 'DESC']],
    limit: 30,
  });
  const unreadCount = await Notification.count({ where: { user_id: req.user.id, is_read: false } });
  res.json({ success: true, data: { notifications, unreadCount } });
});

exports.markNotificationRead = asyncHandler(async (req, res) => {
  await Notification.update(
    { is_read: true },
    { where: { id: req.params.id, user_id: req.user.id } }
  );
  res.json({ success: true });
});

exports.markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.update({ is_read: true }, { where: { user_id: req.user.id, is_read: false } });
  res.json({ success: true });
});

exports.getReportData = asyncHandler(async (req, res) => {
  const { type = 'candidates', format = 'json' } = req.query;

  let title = 'Report';
  let headers = [];
  let rows = [];

  if (type === 'candidates') {
    title = 'Candidate Recruitment Report';
    headers = [
      { label: 'Full Name', key: 'full_name', width: 24 },
      { label: 'Email', key: 'email', width: 28 },
      { label: 'Location', key: 'location', width: 20 },
      { label: 'Experience (Yrs)', key: 'total_experience_years', width: 16 },
      { label: 'Status', key: 'status', width: 15 },
      { label: 'Completion %', key: 'profile_completion', width: 14 },
    ];
    rows = await Candidate.findAll({ raw: true, order: [['created_at', 'DESC']] });
  } else if (type === 'invitations') {
    title = 'Candidate Invitations Report';
    headers = [
      { label: 'Candidate Name', key: 'candidate_name', width: 24 },
      { label: 'Email', key: 'candidate_email', width: 28 },
      { label: 'Status', key: 'status', width: 14 },
      { label: 'Resend Count', key: 'resend_count', width: 14 },
      { label: 'Sent At', key: 'sent_at', width: 24 },
    ];
    rows = await CandidateInvitation.findAll({ raw: true, order: [['created_at', 'DESC']] });
  } else if (type === 'sales') {
    title = 'Sales & Client Acquisition Report';
    headers = [
      { label: 'Company', key: 'company_name', width: 24 },
      { label: 'Contact', key: 'contact_name', width: 22 },
      { label: 'Email', key: 'contact_email', width: 26 },
      { label: 'Stage', key: 'stage', width: 15 },
      { label: 'Est. Value ($)', key: 'estimated_value', width: 16 },
    ];
    rows = await SalesLead.findAll({ raw: true, order: [['created_at', 'DESC']] });
  }

  if (format === 'csv') {
    const csv = toCsv(headers, rows);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${type}-report.csv"`);
    return res.send(csv);
  }

  if (format === 'xlsx') {
    const buf = await toExcelBuffer(title, headers, rows);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${type}-report.xlsx"`);
    return res.send(buf);
  }

  if (format === 'pdf') {
    const buf = await toPdfBuffer(title, headers, rows);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${type}-report.pdf"`);
    return res.send(buf);
  }

  res.json({ success: true, data: { title, headers, rows } });
});
