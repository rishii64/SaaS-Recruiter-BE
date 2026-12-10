const { Op } = require('sequelize');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../services/notificationService');
const { logAudit } = require('../services/auditService');
const {
  Employer,
  EmployerUser,
  Candidate,
  CandidateSkill,
  CandidateDocument,
  CandidateEmployerShare,
  Interview,
  InterviewFeedback,
  User,
} = require('../models');

const getEmployerIdForUser = async (userId) => {
  const link = await EmployerUser.findOne({ where: { user_id: userId } });
  return link ? link.employer_id : null;
};

exports.listEmployers = asyncHandler(async (req, res) => {
  const { search, status } = req.query;
  const where = {};
  if (status) where.status = status;
  if (search) {
    where[Op.or] = [
      { company_name: { [Op.iLike]: `%${search}%` } },
      { industry: { [Op.iLike]: `%${search}%` } },
      { headquarters: { [Op.iLike]: `%${search}%` } },
    ];
  }

  const employers = await Employer.findAll({
    where,
    include: [
      {
        model: CandidateEmployerShare,
        as: 'candidateShares',
        attributes: ['id', 'status'],
      },
    ],
    order: [['created_at', 'DESC']],
  });

  res.json({ success: true, data: employers });
});

exports.createEmployer = asyncHandler(async (req, res) => {
  const { company_name, industry, website, company_size, headquarters, contact_email, contact_phone, description } = req.body;
  if (!company_name) throw new ApiError(400, 'Company name is required');

  const employer = await Employer.create({
    company_name,
    industry,
    website,
    company_size,
    headquarters,
    contact_email,
    contact_phone,
    description,
    created_by: req.user.id,
  });

  await logAudit({
    userId: req.user.id,
    action: 'EMPLOYER_CREATED',
    entityType: 'employer',
    entityId: employer.id,
    req,
  });

  res.status(201).json({ success: true, data: employer });
});

exports.getMyEmployerProfile = asyncHandler(async (req, res) => {
  const employerId = await getEmployerIdForUser(req.user.id);
  if (!employerId) throw new ApiError(404, 'No employer organization linked to your account');

  const employer = await Employer.findByPk(employerId);
  res.json({ success: true, data: employer });
});

exports.updateEmployer = asyncHandler(async (req, res) => {
  const targetId = req.params.id;
  if (req.user.roles.includes('employer')) {
    const myEmployerId = await getEmployerIdForUser(req.user.id);
    if (myEmployerId !== targetId) throw new ApiError(403, 'Cannot edit another employer profile');
  }

  const employer = await Employer.findByPk(targetId);
  if (!employer) throw new ApiError(404, 'Employer not found');

  await employer.update(req.body);
  res.json({ success: true, data: employer });
});

exports.shareCandidate = asyncHandler(async (req, res) => {
  const { candidate_id, employer_id, hr_notes } = req.body;
  if (!candidate_id || !employer_id) {
    throw new ApiError(400, 'candidate_id and employer_id are required');
  }

  const candidate = await Candidate.findByPk(candidate_id);
  const employer = await Employer.findByPk(employer_id);
  if (!candidate || !employer) throw new ApiError(404, 'Candidate or Employer not found');

  const [share, created] = await CandidateEmployerShare.findOrCreate({
    where: { candidate_id, employer_id },
    defaults: {
      shared_by: req.user.id,
      status: 'shared',
      hr_notes,
      shared_at: new Date(),
    },
  });

  if (!created) {
    await share.update({ hr_notes, shared_by: req.user.id });
  }

  const employerUsers = await EmployerUser.findAll({ where: { employer_id } });
  for (const eu of employerUsers) {
    await createNotification({
      userId: eu.user_id,
      title: 'New Candidate Shared',
      message: `${candidate.full_name} has been shared with ${employer.company_name}.`,
      type: 'info',
      link: '/employer/candidates',
    });
  }

  await logAudit({
    userId: req.user.id,
    action: 'CANDIDATE_SHARED',
    entityType: 'candidate_employer_share',
    entityId: share.id,
    details: { candidate_id, employer_id },
    req,
  });

  res.status(created ? 201 : 200).json({ success: true, data: share });
});

exports.listSharedCandidates = asyncHandler(async (req, res) => {
  const { status, search, skill, location } = req.query;
  const where = {};

  if (req.user.roles.includes('employer') && !req.user.roles.includes('admin')) {
    const employerId = await getEmployerIdForUser(req.user.id);
    if (!employerId) return res.json({ success: true, data: [] });
    where.employer_id = employerId;
  } else if (req.query.employer_id) {
    where.employer_id = req.query.employer_id;
  }

  if (status) where.status = status;

  const candidateWhere = {};
  if (location) candidateWhere.location = { [Op.iLike]: `%${location}%` };
  if (search) {
    candidateWhere[Op.or] = [
      { full_name: { [Op.iLike]: `%${search}%` } },
      { headline: { [Op.iLike]: `%${search}%` } },
    ];
  }

  const shares = await CandidateEmployerShare.findAll({
    where,
    include: [
      {
        model: Candidate,
        as: 'candidate',
        where: Object.keys(candidateWhere).length ? candidateWhere : undefined,
        include: [
          {
            model: CandidateSkill,
            as: 'skills',
            ...(skill ? { where: { skill_name: { [Op.iLike]: `%${skill}%` } }, required: true } : {}),
          },
          { model: CandidateDocument, as: 'documents' },
        ],
      },
      { model: Employer, as: 'employer', attributes: ['id', 'company_name', 'industry'] },
    ],
    order: [['shared_at', 'DESC']],
  });

  res.json({ success: true, data: shares });
});

exports.updateShareDecision = asyncHandler(async (req, res) => {
  const { status, employer_notes } = req.body;
  const share = await CandidateEmployerShare.findByPk(req.params.shareId, {
    include: [{ model: Candidate, as: 'candidate' }],
  });
  if (!share) throw new ApiError(404, 'Shared candidate record not found');

  if (req.user.roles.includes('employer') && !req.user.roles.includes('admin')) {
    const myEmployerId = await getEmployerIdForUser(req.user.id);
    if (share.employer_id !== myEmployerId) throw new ApiError(403, 'Forbidden');
  }

  await share.update({
    ...(status ? { status } : {}),
    ...(employer_notes !== undefined ? { employer_notes } : {}),
  });

  if (share.shared_by && status) {
    await createNotification({
      userId: share.shared_by,
      title: `Employer Updated Candidate Status`,
      message: `${share.candidate?.full_name || 'Candidate'} marked as "${status}".`,
      type: status === 'shortlisted' ? 'success' : 'info',
      link: `/hr/candidates/${share.candidate_id}`,
    });
  }

  res.json({ success: true, data: share });
});

exports.listInterviews = asyncHandler(async (req, res) => {
  const where = {};
  if (req.user.roles.includes('employer') && !req.user.roles.includes('admin')) {
    const myEmployerId = await getEmployerIdForUser(req.user.id);
    if (!myEmployerId) return res.json({ success: true, data: [] });
    where.employer_id = myEmployerId;
  }

  const interviews = await Interview.findAll({
    where,
    include: [
      { model: Candidate, as: 'candidate', attributes: ['id', 'full_name', 'email', 'headline'] },
      { model: Employer, as: 'employer', attributes: ['id', 'company_name'] },
      {
        model: InterviewFeedback,
        as: 'feedback',
        include: [{ model: User, as: 'reviewer', attributes: ['id', 'full_name'] }],
      },
    ],
    order: [['scheduled_at', 'ASC']],
  });

  res.json({ success: true, data: interviews });
});

exports.scheduleInterview = asyncHandler(async (req, res) => {
  const { candidate_id, employer_id, share_id, interview_type, scheduled_at, duration_minutes, meeting_link, location, notes } = req.body;
  let targetEmployerId = employer_id;
  if (req.user.roles.includes('employer') && !targetEmployerId) {
    targetEmployerId = await getEmployerIdForUser(req.user.id);
  }

  if (!candidate_id || !targetEmployerId || !scheduled_at) {
    throw new ApiError(400, 'candidate_id, employer_id, and scheduled_at are required');
  }

  const interview = await Interview.create({
    candidate_id,
    employer_id: targetEmployerId,
    share_id: share_id || null,
    scheduled_by: req.user.id,
    interview_type: interview_type || 'video',
    scheduled_at,
    duration_minutes: Number(duration_minutes) || 45,
    meeting_link,
    location,
    notes,
  });

  const candidate = await Candidate.findByPk(candidate_id);
  if (candidate?.user_id) {
    await createNotification({
      userId: candidate.user_id,
      title: 'Interview Scheduled',
      message: `An interview has been scheduled for ${new Date(scheduled_at).toLocaleString()}.`,
      type: 'interview',
      link: '/candidate/status',
    });
  }

  res.status(201).json({ success: true, data: interview });
});

exports.submitInterviewFeedback = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { rating, technical_score, communication_score, cultural_fit_score, recommendation, comments } = req.body;

  const interview = await Interview.findByPk(id);
  if (!interview) throw new ApiError(404, 'Interview not found');

  const feedback = await InterviewFeedback.create({
    interview_id: interview.id,
    reviewer_id: req.user.id,
    rating: Number(rating) || 4,
    technical_score: technical_score ? Number(technical_score) : null,
    communication_score: communication_score ? Number(communication_score) : null,
    cultural_fit_score: cultural_fit_score ? Number(cultural_fit_score) : null,
    recommendation: recommendation || 'hire',
    comments,
  });

  await interview.update({ status: 'completed' });
  res.status(201).json({ success: true, data: feedback });
});
