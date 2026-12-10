const { Op } = require('sequelize');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const { logAudit } = require('../services/auditService');
const { SalesLead, LeadActivity, Employer, User, sequelize } = require('../models');

exports.listLeads = asyncHandler(async (req, res) => {
  const { stage, search } = req.query;
  const where = {};

  if (!req.user.roles.includes('admin')) {
    where.assigned_to = req.user.id;
  }
  if (stage) where.stage = stage;
  if (search) {
    where[Op.or] = [
      { company_name: { [Op.iLike]: `%${search}%` } },
      { contact_name: { [Op.iLike]: `%${search}%` } },
      { contact_email: { [Op.iLike]: `%${search}%` } },
    ];
  }

  const leads = await SalesLead.findAll({
    where,
    include: [
      { model: User, as: 'assignee', attributes: ['id', 'full_name', 'email'] },
      { model: LeadActivity, as: 'activities' },
    ],
    order: [['created_at', 'DESC']],
  });

  res.json({ success: true, data: leads });
});

exports.createLead = asyncHandler(async (req, res) => {
  const { company_name, contact_name, contact_email, contact_phone, industry, source, estimated_value, stage, next_follow_up_at, notes } = req.body;
  if (!company_name || !contact_name || !contact_email) {
    throw new ApiError(400, 'company_name, contact_name, and contact_email are required');
  }

  const lead = await SalesLead.create({
    company_name,
    contact_name,
    contact_email,
    contact_phone,
    industry,
    source: source || 'outbound',
    estimated_value: Number(estimated_value) || 0,
    stage: stage || 'new',
    assigned_to: req.body.assigned_to || req.user.id,
    next_follow_up_at: next_follow_up_at || null,
    notes,
  });

  await logAudit({
    userId: req.user.id,
    action: 'SALES_LEAD_CREATED',
    entityType: 'sales_lead',
    entityId: lead.id,
    req,
  });

  res.status(201).json({ success: true, data: lead });
});

exports.updateLead = asyncHandler(async (req, res) => {
  const lead = await SalesLead.findByPk(req.params.id);
  if (!lead) throw new ApiError(404, 'Lead not found');

  await lead.update(req.body);
  res.json({ success: true, data: lead });
});

exports.addLeadActivity = asyncHandler(async (req, res) => {
  const lead = await SalesLead.findByPk(req.params.id);
  if (!lead) throw new ApiError(404, 'Lead not found');

  const { activity_type, subject, description, outcome, scheduled_at } = req.body;
  if (!subject) throw new ApiError(400, 'subject is required');

  const activity = await LeadActivity.create({
    lead_id: lead.id,
    user_id: req.user.id,
    activity_type: activity_type || 'note',
    subject,
    description,
    outcome,
    scheduled_at: scheduled_at || null,
    completed_at: new Date(),
  });

  res.status(201).json({ success: true, data: activity });
});

exports.convertLeadToEmployer = asyncHandler(async (req, res) => {
  const lead = await SalesLead.findByPk(req.params.id);
  if (!lead) throw new ApiError(404, 'Lead not found');
  if (lead.converted_employer_id) {
    throw new ApiError(400, 'Lead is already converted to an employer');
  }

  const result = await sequelize.transaction(async (t) => {
    const employer = await Employer.create(
      {
        company_name: lead.company_name,
        industry: lead.industry,
        contact_email: lead.contact_email,
        contact_phone: lead.contact_phone,
        status: 'active',
        created_by: req.user.id,
      },
      { transaction: t }
    );

    await lead.update(
      { stage: 'won', converted_employer_id: employer.id },
      { transaction: t }
    );

    return employer;
  });

  await logAudit({
    userId: req.user.id,
    action: 'LEAD_CONVERTED_TO_EMPLOYER',
    entityType: 'sales_lead',
    entityId: lead.id,
    details: { employerId: result.id },
    req,
  });

  res.json({ success: true, data: { lead, employer: result } });
});
