const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const config = require('../config');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const { generateSecureToken, hashToken, buildTokenPreview } = require('../utils/token');
const { sendCandidateInvitationEmail } = require('../services/emailService');
const { createNotification } = require('../services/notificationService');
const {
  calculateProfileCompletion,
  recordStatusChange,
  sanitizeEducationPayload,
  sanitizeExperiencePayload,
} = require('../services/candidateService');
const { logAudit } = require('../services/auditService');
const { getInvitationExpiryHours } = require('../services/settingsService');
const {
  CandidateInvitation,
  Candidate,
  CandidateEducation,
  CandidateExperience,
  CandidateSkill,
  User,
  Role,
  UserRole,
  sequelize,
} = require('../models');

const syncExpiredInvitations = async () => {
  await CandidateInvitation.update(
    { status: 'expired' },
    {
      where: {
        status: { [Op.in]: ['sent', 'pending'] },
        expires_at: { [Op.lt]: new Date() },
      },
    }
  );
};

exports.createInvitation = asyncHandler(async (req, res) => {
  const { candidate_name, candidate_email, candidate_phone, notes, expiry_hours } = req.body;
  if (!candidate_name || !candidate_email) {
    throw new ApiError(400, 'Candidate name and email are required');
  }

  const normalizedEmail = candidate_email.trim().toLowerCase();
  const existingCandidate = await Candidate.findOne({ where: { email: normalizedEmail } });
  if (existingCandidate) {
    throw new ApiError(409, 'A candidate profile with this email already exists');
  }

  const rawToken = generateSecureToken(24);
  const defaultHours = await getInvitationExpiryHours();
  const hours = Number(expiry_hours) || defaultHours;
  const expiresAt = new Date(Date.now() + hours * 3600 * 1000);

  const invitation = await CandidateInvitation.create({
    token_hash: hashToken(rawToken),
    token_preview: buildTokenPreview(rawToken),
    candidate_name: candidate_name.trim(),
    candidate_email: normalizedEmail,
    candidate_phone: candidate_phone || null,
    notes: notes || null,
    status: 'sent',
    invited_by: req.user.id,
    expires_at: expiresAt,
    sent_at: new Date(),
  });

  const registrationUrl = `${config.frontendUrl}/candidate/register/${rawToken}`;

  const emailResult = await sendCandidateInvitationEmail({
    candidateName: invitation.candidate_name,
    candidateEmail: invitation.candidate_email,
    registrationUrl,
    inviterName: req.user.full_name,
    expiresAt,
    sentBy: req.user.id,
  });

  await logAudit({
    userId: req.user.id,
    action: 'INVITATION_CREATED',
    entityType: 'candidate_invitation',
    entityId: invitation.id,
    details: { candidate_email: normalizedEmail, emailSent: emailResult.ok },
    req,
  });

  res.status(201).json({
    success: true,
    data: {
      invitation,
      registrationUrl,
      emailStatus: emailResult.ok ? 'sent' : 'failed',
      emailError: emailResult.ok ? null : emailResult.error,
    },
  });
});

exports.listInvitations = asyncHandler(async (req, res) => {
  await syncExpiredInvitations();
  const { status, search } = req.query;
  const where = {};

  if (!req.user.roles.includes('admin')) {
    where.invited_by = req.user.id;
  }
  if (status) where.status = status;
  if (search) {
    where[Op.or] = [
      { candidate_name: { [Op.iLike]: `%${search}%` } },
      { candidate_email: { [Op.iLike]: `%${search}%` } },
    ];
  }

  const invitations = await CandidateInvitation.findAll({
    where,
    include: [{ model: User, as: 'inviter', attributes: ['id', 'full_name', 'email'] }],
    order: [['created_at', 'DESC']],
  });

  res.json({ success: true, data: invitations });
});

exports.resendInvitation = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const invitation = await CandidateInvitation.findByPk(id);
  if (!invitation) throw new ApiError(404, 'Invitation not found');
  if (invitation.status === 'completed') {
    throw new ApiError(400, 'Cannot resend a completed invitation');
  }
  if (invitation.status === 'revoked') {
    throw new ApiError(400, 'Cannot resend a revoked invitation');
  }

  const rawToken = generateSecureToken(24);
  const defaultHours = await getInvitationExpiryHours();
  const expiresAt = new Date(Date.now() + defaultHours * 3600 * 1000);

  await invitation.update({
    token_hash: hashToken(rawToken),
    token_preview: buildTokenPreview(rawToken),
    status: 'sent',
    expires_at: expiresAt,
    sent_at: new Date(),
    resend_count: invitation.resend_count + 1,
  });

  const registrationUrl = `${config.frontendUrl}/candidate/register/${rawToken}`;
  await sendCandidateInvitationEmail({
    candidateName: invitation.candidate_name,
    candidateEmail: invitation.candidate_email,
    registrationUrl,
    inviterName: req.user.full_name,
    expiresAt,
    sentBy: req.user.id,
  });

  await logAudit({
    userId: req.user.id,
    action: 'INVITATION_RESENT',
    entityType: 'candidate_invitation',
    entityId: invitation.id,
    req,
  });

  res.json({
    success: true,
    data: { invitation, registrationUrl },
    message: 'Invitation resent with a fresh secure link',
  });
});

exports.revokeInvitation = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const invitation = await CandidateInvitation.findByPk(id);
  if (!invitation) throw new ApiError(404, 'Invitation not found');
  if (invitation.status === 'completed') {
    throw new ApiError(400, 'Cannot revoke a completed invitation');
  }

  await invitation.update({ status: 'revoked' });
  await logAudit({
    userId: req.user.id,
    action: 'INVITATION_REVOKED',
    entityType: 'candidate_invitation',
    entityId: invitation.id,
    req,
  });

  res.json({ success: true, data: invitation, message: 'Invitation revoked' });
});

// PUBLIC: Validate token before showing registration form
exports.validateInvitationToken = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const invitation = await CandidateInvitation.findOne({
    where: { token_hash: hashToken(token) },
    include: [{ model: User, as: 'inviter', attributes: ['id', 'full_name'] }],
  });

  if (!invitation) {
    throw new ApiError(404, 'Invalid invitation link');
  }
  if (invitation.status === 'completed') {
    throw new ApiError(410, 'This invitation link has already been used');
  }
  if (invitation.status === 'revoked') {
    throw new ApiError(410, 'This invitation link has been revoked by HR');
  }
  if (new Date(invitation.expires_at) < new Date() || invitation.status === 'expired') {
    if (invitation.status !== 'expired') {
      await invitation.update({ status: 'expired' });
    }
    throw new ApiError(410, 'This invitation link has expired. Please request a new link from HR.');
  }

  if (invitation.status === 'sent') {
    await invitation.update({ status: 'pending' });
  }

  res.json({
    success: true,
    data: {
      candidate_name: invitation.candidate_name,
      candidate_email: invitation.candidate_email,
      candidate_phone: invitation.candidate_phone,
      expires_at: invitation.expires_at,
      inviter_name: invitation.inviter?.full_name || 'HR Team',
    },
  });
});

// PUBLIC: Complete candidate registration via invitation token
exports.registerViaInvitation = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const {
    full_name,
    phone,
    password,
    location,
    headline,
    summary,
    total_experience_years,
    current_salary,
    expected_salary,
    notice_period,
    preferred_roles,
    preferred_locations,
    education = [],
    experience = [],
    skills = [],
  } = req.body;

  if (!password || password.length < 8) {
    throw new ApiError(400, 'Password must be at least 8 characters');
  }

  const invitation = await CandidateInvitation.findOne({
    where: { token_hash: hashToken(token) },
  });

  if (!invitation) throw new ApiError(404, 'Invalid invitation link');
  if (invitation.status === 'completed') {
    throw new ApiError(410, 'This invitation has already been completed');
  }
  if (invitation.status === 'revoked') {
    throw new ApiError(410, 'This invitation has been revoked');
  }
  if (new Date(invitation.expires_at) < new Date()) {
    await invitation.update({ status: 'expired' });
    throw new ApiError(410, 'This invitation link has expired');
  }

  const existingUser = await User.findOne({ where: { email: invitation.candidate_email } });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const candidateRole = await Role.findOne({ where: { name: 'candidate' } });
  if (!candidateRole) {
    throw new ApiError(500, 'Candidate role not configured');
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const result = await sequelize.transaction(async (t) => {
    const user = await User.create(
      {
        user_id: `CAND-${Date.now().toString().slice(-6)}`,
        email: invitation.candidate_email,
        password_hash: passwordHash,
        full_name: full_name || invitation.candidate_name,
        phone: phone || invitation.candidate_phone,
        is_active: true,
      },
      { transaction: t }
    );

    await UserRole.create(
      { user_id: user.id, role_id: candidateRole.id, assigned_by: invitation.invited_by },
      { transaction: t }
    );

    const candidate = await Candidate.create(
      {
        user_id: user.id,
        invitation_id: invitation.id,
        created_by: invitation.invited_by,
        full_name: full_name || invitation.candidate_name,
        email: invitation.candidate_email,
        phone: phone || invitation.candidate_phone,
        location: location || null,
        headline: headline || null,
        summary: summary || null,
        total_experience_years: Number(total_experience_years) || 0,
        current_salary: current_salary || null,
        expected_salary: expected_salary || null,
        notice_period: notice_period || null,
        preferred_roles: Array.isArray(preferred_roles) ? preferred_roles : [],
        preferred_locations: Array.isArray(preferred_locations) ? preferred_locations : [],
        status: 'new',
        source: 'invitation',
      },
      { transaction: t }
    );

    if (Array.isArray(education) && education.length > 0) {
      const eduRows = education
        .filter((e) => e.institution && e.degree)
        .map((e) => sanitizeEducationPayload(e, candidate.id));
      if (eduRows.length > 0) {
        await CandidateEducation.bulkCreate(eduRows, { transaction: t });
      }
    }

    if (Array.isArray(experience) && experience.length > 0) {
      const expRows = experience
        .filter((e) => e.company_name && e.job_title)
        .map((e) => sanitizeExperiencePayload(e, candidate.id));
      if (expRows.length > 0) {
        await CandidateExperience.bulkCreate(expRows, { transaction: t });
      }
    }

    if (Array.isArray(skills) && skills.length > 0) {
      await CandidateSkill.bulkCreate(
        skills
          .filter((s) => s.skill_name)
          .map((s) => ({
            candidate_id: candidate.id,
            skill_name: s.skill_name,
            proficiency: s.proficiency || 'intermediate',
            years_of_experience: Number(s.years_of_experience) || 1,
          })),
        { transaction: t }
      );
    }

    await invitation.update(
      {
        status: 'completed',
        candidate_id: candidate.id,
        completed_at: new Date(),
      },
      { transaction: t }
    );

    return { user, candidate };
  });

  await calculateProfileCompletion(result.candidate.id);
  await recordStatusChange({
    candidateId: result.candidate.id,
    previousStatus: null,
    newStatus: 'new',
    remarks: 'Profile created via HR email invitation',
    changedBy: result.user.id,
  });

  await createNotification({
    userId: invitation.invited_by,
    title: 'Candidate Registration Completed',
    message: `${result.candidate.full_name} completed their profile via your invitation.`,
    type: 'invitation',
    link: `/hr/candidates/${result.candidate.id}`,
    metadata: { candidateId: result.candidate.id, invitationId: invitation.id },
  });

  await logAudit({
    userId: result.user.id,
    action: 'CANDIDATE_INVITATION_COMPLETED',
    entityType: 'candidate',
    entityId: result.candidate.id,
    details: { invitationId: invitation.id },
    req,
  });

  res.status(201).json({
    success: true,
    message: 'Registration completed successfully! You can now sign in with your credentials.',
    data: {
      candidateId: result.candidate.id,
      email: result.user.email,
    },
  });
});
