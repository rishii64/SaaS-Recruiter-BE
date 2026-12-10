const {
  Candidate,
  CandidateEducation,
  CandidateExperience,
  CandidateSkill,
  CandidateDocument,
  CandidateStatusHistory,
} = require('../models');

const calculateProfileCompletion = async (candidateId) => {
  const candidate = await Candidate.findByPk(candidateId, {
    include: [
      { model: CandidateEducation, as: 'education' },
      { model: CandidateExperience, as: 'experience' },
      { model: CandidateSkill, as: 'skills' },
      { model: CandidateDocument, as: 'documents' },
    ],
  });
  if (!candidate) return 0;

  let score = 0;
  if (candidate.full_name && candidate.email) score += 20;
  if (candidate.phone && candidate.location) score += 10;
  if (candidate.headline && candidate.summary) score += 15;
  if (candidate.expected_salary && candidate.notice_period) score += 10;
  if (candidate.education?.length > 0) score += 15;
  if (candidate.experience?.length > 0) score += 15;
  if (candidate.skills?.length > 0) score += 10;
  if (candidate.resume_url || candidate.documents?.some((d) => d.document_type === 'resume')) score += 5;

  const bounded = Math.min(100, score);
  if (candidate.profile_completion !== bounded) {
    await candidate.update({ profile_completion: bounded });
  }
  return bounded;
};

const recordStatusChange = async ({ candidateId, previousStatus, newStatus, remarks, changedBy }) => {
  return CandidateStatusHistory.create({
    candidate_id: candidateId,
    previous_status: previousStatus,
    new_status: newStatus,
    remarks,
    changed_by: changedBy,
  });
};

const toNullableInt = (val) => {
  if (val === '' || val === null || val === undefined) return null;
  const parsed = Number.parseInt(val, 10);
  return Number.isNaN(parsed) ? null : parsed;
};

const toNullableStr = (val) => {
  if (val === undefined || val === null) return null;
  const trimmed = String(val).trim();
  return trimmed === '' ? null : trimmed;
};

const extractYearFromDate = (dateStr) => {
  if (!dateStr) return null;
  const year = Number.parseInt(String(dateStr).slice(0, 4), 10);
  return Number.isNaN(year) ? null : year;
};

const sanitizeEducationPayload = (item, candidateId) => {
  const startDate = toNullableStr(item.start_date);
  const endDate = toNullableStr(item.end_date);
  return {
    candidate_id: candidateId,
    institution: String(item.institution || '').trim(),
    degree: String(item.degree || '').trim(),
    field_of_study: toNullableStr(item.field_of_study),
    start_date: startDate,
    end_date: endDate,
    start_year: toNullableInt(item.start_year) ?? extractYearFromDate(startDate),
    end_year: toNullableInt(item.end_year) ?? extractYearFromDate(endDate),
    grade: toNullableStr(item.grade),
    description: toNullableStr(item.description),
  };
};

const sanitizeExperiencePayload = (item, candidateId) => {
  const isCurrent = Boolean(item.is_current);
  return {
    candidate_id: candidateId,
    company_name: String(item.company_name || '').trim(),
    job_title: String(item.job_title || '').trim(),
    location: toNullableStr(item.location),
    start_date: toNullableStr(item.start_date),
    end_date: isCurrent ? null : toNullableStr(item.end_date),
    is_current: isCurrent,
    description: toNullableStr(item.description),
  };
};

module.exports = {
  calculateProfileCompletion,
  recordStatusChange,
  sanitizeEducationPayload,
  sanitizeExperiencePayload,
};
