const path = require('path');
const fs = require('fs');
const { Op } = require('sequelize');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  calculateProfileCompletion,
  recordStatusChange,
  sanitizeEducationPayload,
  sanitizeExperiencePayload,
} = require('../services/candidateService');
const { logAudit } = require('../services/auditService');
const { isCandidateSelfUpdateAllowed } = require('../services/settingsService');
const { toPdfBuffer } = require('../services/exportService');
const {
  Candidate,
  CandidateEducation,
  CandidateExperience,
  CandidateSkill,
  CandidateDocument,
  CandidateStatusHistory,
  CandidateEmployerShare,
  Employer,
  User,
} = require('../models');

const candidateFullInclude = [
  { model: CandidateEducation, as: 'education' },
  { model: CandidateExperience, as: 'experience' },
  { model: CandidateSkill, as: 'skills' },
  { model: CandidateDocument, as: 'documents' },
  {
    model: CandidateStatusHistory,
    as: 'statusHistory',
    include: [{ model: User, as: 'changer', attributes: ['id', 'full_name'] }],
  },
  {
    model: CandidateEmployerShare,
    as: 'employerShares',
    include: [{ model: Employer, as: 'employer', attributes: ['id', 'company_name', 'industry'] }],
  },
];

const resolveCandidateAccess = async (req, candidateId) => {
  const candidate = await Candidate.findByPk(candidateId, { include: candidateFullInclude });
  if (!candidate) throw new ApiError(404, 'Candidate not found');

  const isPrivileged = req.user.roles.some((r) => ['admin', 'hr'].includes(r));
  const isOwner = candidate.user_id === req.user.id;

  if (isPrivileged || isOwner) return candidate;

  if (req.user.roles.includes('employer')) {
    const employerUser = await User.findByPk(req.user.id, {
      include: [{ model: Employer, as: 'employers', through: { attributes: [] } }],
    });
    const employerIds = (employerUser?.employers || []).map((e) => e.id);
    const shared = await CandidateEmployerShare.findOne({
      where: { candidate_id: candidate.id, employer_id: { [Op.in]: employerIds } },
    });
    if (shared) return candidate;
  }

  throw new ApiError(403, 'You do not have permission to access this candidate');
};

const assertCandidateEditable = async (req, candidate) => {
  const isPrivileged = req.user.roles.some((r) => ['admin', 'hr'].includes(r));
  if (isPrivileged) return;

  const isOwner = candidate.user_id === req.user.id;
  if (!isOwner) {
    throw new ApiError(403, 'Not authorized to modify this candidate');
  }

  const selfUpdateAllowed = await isCandidateSelfUpdateAllowed();
  if (!selfUpdateAllowed) {
    throw new ApiError(403, 'Candidate profile self-updates are currently disabled by Administrator');
  }
};

exports.getMyProfile = asyncHandler(async (req, res) => {
  const candidate = await Candidate.findOne({
    where: { user_id: req.user.id },
    include: candidateFullInclude,
  });
  if (!candidate) throw new ApiError(404, 'Candidate profile not found');
  res.json({ success: true, data: candidate });
});

exports.listCandidates = asyncHandler(async (req, res) => {
  const { search, status, location, min_exp, max_exp, skill } = req.query;
  const where = {};

  if (status) where.status = status;
  if (location) where.location = { [Op.iLike]: `%${location}%` };
  if (min_exp !== undefined && min_exp !== '') {
    where.total_experience_years = { ...where.total_experience_years, [Op.gte]: Number(min_exp) };
  }
  if (max_exp !== undefined && max_exp !== '') {
    where.total_experience_years = { ...where.total_experience_years, [Op.lte]: Number(max_exp) };
  }
  if (search) {
    where[Op.or] = [
      { full_name: { [Op.iLike]: `%${search}%` } },
      { email: { [Op.iLike]: `%${search}%` } },
      { headline: { [Op.iLike]: `%${search}%` } },
      { location: { [Op.iLike]: `%${search}%` } },
    ];
  }

  const skillInclude = {
    model: CandidateSkill,
    as: 'skills',
    ...(skill ? { where: { skill_name: { [Op.iLike]: `%${skill}%` } }, required: true } : {}),
  };

  const candidates = await Candidate.findAll({
    where,
    include: [skillInclude, { model: CandidateDocument, as: 'documents' }],
    order: [['created_at', 'DESC']],
  });

  res.json({ success: true, data: candidates });
});

exports.getCandidateById = asyncHandler(async (req, res) => {
  const candidate = await resolveCandidateAccess(req, req.params.id);
  res.json({ success: true, data: candidate });
});

exports.createCandidate = asyncHandler(async (req, res) => {
  const {
    full_name,
    email,
    phone,
    location,
    headline,
    summary,
    total_experience_years,
    current_salary,
    expected_salary,
    notice_period,
    preferred_roles,
    preferred_locations,
  } = req.body;

  if (!full_name || !email) {
    throw new ApiError(400, 'Full name and email are required');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await Candidate.findOne({ where: { email: normalizedEmail } });
  if (existing) throw new ApiError(409, 'Candidate with this email already exists');

  const candidate = await Candidate.create({
    created_by: req.user.id,
    full_name: full_name.trim(),
    email: normalizedEmail,
    phone,
    location,
    headline,
    summary,
    total_experience_years: Number(total_experience_years) || 0,
    current_salary,
    expected_salary,
    notice_period,
    preferred_roles: Array.isArray(preferred_roles) ? preferred_roles : [],
    preferred_locations: Array.isArray(preferred_locations) ? preferred_locations : [],
    status: 'new',
    source: 'hr_created',
  });

  await calculateProfileCompletion(candidate.id);
  await recordStatusChange({
    candidateId: candidate.id,
    previousStatus: null,
    newStatus: 'new',
    remarks: 'Candidate profile created by HR',
    changedBy: req.user.id,
  });

  await logAudit({
    userId: req.user.id,
    action: 'CANDIDATE_CREATED',
    entityType: 'candidate',
    entityId: candidate.id,
    req,
  });

  const full = await Candidate.findByPk(candidate.id, { include: candidateFullInclude });
  res.status(201).json({ success: true, data: full });
});

exports.updateCandidate = asyncHandler(async (req, res) => {
  const candidate = await resolveCandidateAccess(req, req.params.id);
  await assertCandidateEditable(req, candidate);

  const allowedFields = [
    'full_name',
    'phone',
    'location',
    'headline',
    'summary',
    'total_experience_years',
    'current_salary',
    'expected_salary',
    'notice_period',
    'preferred_roles',
    'preferred_locations',
  ];

  const updates = {};
  allowedFields.forEach((f) => {
    if (req.body[f] !== undefined) updates[f] = req.body[f];
  });

  await candidate.update(updates);
  await calculateProfileCompletion(candidate.id);

  const full = await Candidate.findByPk(candidate.id, { include: candidateFullInclude });
  res.json({ success: true, data: full });
});

exports.updateCandidateStatus = asyncHandler(async (req, res) => {
  const { status, remarks } = req.body;
  if (!status) throw new ApiError(400, 'status is required');

  const candidate = await Candidate.findByPk(req.params.id);
  if (!candidate) throw new ApiError(404, 'Candidate not found');

  const previousStatus = candidate.status;
  await candidate.update({ status });
  await recordStatusChange({
    candidateId: candidate.id,
    previousStatus,
    newStatus: status,
    remarks: remarks || `Status updated from ${previousStatus} to ${status}`,
    changedBy: req.user.id,
  });

  await logAudit({
    userId: req.user.id,
    action: 'CANDIDATE_STATUS_UPDATED',
    entityType: 'candidate',
    entityId: candidate.id,
    details: { previousStatus, status },
    req,
  });

  const full = await Candidate.findByPk(candidate.id, { include: candidateFullInclude });
  res.json({ success: true, data: full });
});

exports.addEducation = asyncHandler(async (req, res) => {
  const candidate = await resolveCandidateAccess(req, req.params.id);
  await assertCandidateEditable(req, candidate);
  const item = await CandidateEducation.create(sanitizeEducationPayload(req.body, candidate.id));
  await calculateProfileCompletion(candidate.id);
  res.status(201).json({ success: true, data: item });
});

exports.deleteEducation = asyncHandler(async (req, res) => {
  const candidate = await resolveCandidateAccess(req, req.params.id);
  await assertCandidateEditable(req, candidate);
  await CandidateEducation.destroy({ where: { id: req.params.itemId, candidate_id: candidate.id } });
  await calculateProfileCompletion(candidate.id);
  res.json({ success: true, message: 'Education entry removed' });
});

exports.addExperience = asyncHandler(async (req, res) => {
  const candidate = await resolveCandidateAccess(req, req.params.id);
  await assertCandidateEditable(req, candidate);
  const item = await CandidateExperience.create(sanitizeExperiencePayload(req.body, candidate.id));
  await calculateProfileCompletion(candidate.id);
  res.status(201).json({ success: true, data: item });
});

exports.deleteExperience = asyncHandler(async (req, res) => {
  const candidate = await resolveCandidateAccess(req, req.params.id);
  await assertCandidateEditable(req, candidate);
  await CandidateExperience.destroy({ where: { id: req.params.itemId, candidate_id: candidate.id } });
  await calculateProfileCompletion(candidate.id);
  res.json({ success: true, message: 'Experience entry removed' });
});

exports.addSkill = asyncHandler(async (req, res) => {
  const candidate = await resolveCandidateAccess(req, req.params.id);
  await assertCandidateEditable(req, candidate);
  const item = await CandidateSkill.create({ ...req.body, candidate_id: candidate.id });
  await calculateProfileCompletion(candidate.id);
  res.status(201).json({ success: true, data: item });
});

exports.deleteSkill = asyncHandler(async (req, res) => {
  const candidate = await resolveCandidateAccess(req, req.params.id);
  await assertCandidateEditable(req, candidate);
  await CandidateSkill.destroy({ where: { id: req.params.itemId, candidate_id: candidate.id } });
  await calculateProfileCompletion(candidate.id);
  res.json({ success: true, message: 'Skill removed' });
});

exports.uploadDocument = asyncHandler(async (req, res) => {
  const candidate = await resolveCandidateAccess(req, req.params.id);
  await assertCandidateEditable(req, candidate);
  if (!req.file) throw new ApiError(400, 'No file uploaded');

  const docType = req.body.document_type || 'other';
  const relativePath = path.relative(process.cwd(), req.file.path).replace(/\\/g, '/');

  const doc = await CandidateDocument.create({
    candidate_id: candidate.id,
    document_type: docType,
    file_name: req.file.filename,
    original_name: req.file.originalname,
    mime_type: req.file.mimetype,
    file_size: req.file.size,
    file_path: relativePath,
    uploaded_by: req.user.id,
  });

  if (docType === 'resume') {
    await candidate.update({ resume_url: `/api/candidates/${candidate.id}/documents/${doc.id}/download` });
  } else if (docType === 'photo') {
    await candidate.update({ photo_url: `/api/candidates/${candidate.id}/documents/${doc.id}/download` });
  }

  await calculateProfileCompletion(candidate.id);
  res.status(201).json({ success: true, data: doc });
});

exports.downloadDocument = asyncHandler(async (req, res) => {
  const candidate = await resolveCandidateAccess(req, req.params.id);
  const doc = await CandidateDocument.findOne({
    where: { id: req.params.docId, candidate_id: candidate.id },
  });
  if (!doc) throw new ApiError(404, 'Document not found');

  const absPath = path.resolve(process.cwd(), doc.file_path);
  if (!fs.existsSync(absPath)) throw new ApiError(404, 'File missing on server');

  res.download(absPath, doc.original_name);
});

exports.deleteDocument = asyncHandler(async (req, res) => {
  const candidate = await resolveCandidateAccess(req, req.params.id);
  await assertCandidateEditable(req, candidate);
  const doc = await CandidateDocument.findOne({
    where: { id: req.params.docId, candidate_id: candidate.id },
  });
  if (!doc) throw new ApiError(404, 'Document not found');

  const absPath = path.resolve(process.cwd(), doc.file_path);
  if (fs.existsSync(absPath)) fs.unlinkSync(absPath);
  await doc.destroy();
  await calculateProfileCompletion(candidate.id);
  res.json({ success: true, message: 'Document deleted' });
});

exports.exportCandidatePdf = asyncHandler(async (req, res) => {
  const candidate = await resolveCandidateAccess(req, req.params.id);
  const rows = [
    { field: 'Name', value: candidate.full_name },
    { field: 'Email', value: candidate.email },
    { field: 'Phone', value: candidate.phone || '-' },
    { field: 'Location', value: candidate.location || '-' },
    { field: 'Headline', value: candidate.headline || '-' },
    { field: 'Experience', value: `${candidate.total_experience_years} years` },
    { field: 'Expected Salary', value: candidate.expected_salary || '-' },
    { field: 'Status', value: candidate.status },
    { field: 'Skills', value: (candidate.skills || []).map((s) => s.skill_name).join(', ') || '-' },
  ];
  const buffer = await toPdfBuffer(
    `Candidate Profile: ${candidate.full_name}`,
    [
      { label: 'Field', key: 'field' },
      { label: 'Details', key: 'value' },
    ],
    rows
  );
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="candidate-${candidate.id}.pdf"`);
  res.send(buffer);
});
