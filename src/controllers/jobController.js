const { Op } = require('sequelize');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const { INDIA_CITIES, resolveCityCoordinates, findNearestCity, haversineKm } = require('../utils/indiaCities');
const { createNotification } = require('../services/notificationService');
const { recordStatusChange } = require('../services/candidateService');
const { logAudit } = require('../services/auditService');
const {
  JobRequisition,
  JobPost,
  JobApplication,
  Employer,
  EmployerUser,
  Candidate,
  CandidateSkill,
  User,
  Role,
  sequelize,
} = require('../models');

const getEmployerIdForUser = async (userId) => {
  const link = await EmployerUser.findOne({ where: { user_id: userId } });
  return link ? link.employer_id : null;
};

const attachCoords = (location, lat, lng) => {
  if (lat !== undefined && lat !== null && lat !== '' && lng !== undefined && lng !== null && lng !== '') {
    return { latitude: Number(lat), longitude: Number(lng) };
  }
  const city = resolveCityCoordinates(location);
  return city ? { latitude: city.lat, longitude: city.lng } : { latitude: null, longitude: null };
};

// -------------------- REQUISITIONS --------------------

exports.listRequisitions = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const where = {};
  if (status) where.status = status;

  if (req.user.roles.includes('employer') && !req.user.roles.includes('admin')) {
    const employerId = await getEmployerIdForUser(req.user.id);
    if (!employerId) return res.json({ success: true, data: [] });
    where.employer_id = employerId;
  }

  const requisitions = await JobRequisition.findAll({
    where,
    include: [
      { model: Employer, as: 'employer', attributes: ['id', 'company_name', 'industry'] },
      { model: User, as: 'requester', attributes: ['id', 'full_name', 'email'] },
      { model: JobPost, as: 'jobPost', attributes: ['id', 'status', 'published_at'] },
    ],
    order: [['created_at', 'DESC']],
  });

  res.json({ success: true, data: requisitions });
});

exports.createRequisition = asyncHandler(async (req, res) => {
  const {
    title,
    department,
    location,
    latitude,
    longitude,
    employment_type,
    experience_min,
    experience_max,
    salary_range,
    openings_count,
    skills_required,
    description,
    employer_id,
  } = req.body;

  if (!title || !location) {
    throw new ApiError(400, 'Job title and location are required');
  }

  let targetEmployerId = employer_id;
  if (req.user.roles.includes('employer') && !req.user.roles.includes('admin')) {
    targetEmployerId = await getEmployerIdForUser(req.user.id);
  }
  if (!targetEmployerId) {
    throw new ApiError(400, 'No employer organization linked to your account');
  }

  const coords = attachCoords(location, latitude, longitude);
  const skillsArr = Array.isArray(skills_required)
    ? skills_required
    : String(skills_required || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  const reqRecord = await JobRequisition.create({
    employer_id: targetEmployerId,
    requested_by: req.user.id,
    title: title.trim(),
    department: department || null,
    location: location.trim(),
    latitude: coords.latitude,
    longitude: coords.longitude,
    employment_type: employment_type || 'full_time',
    experience_min: Number(experience_min) || 0,
    experience_max: experience_max ? Number(experience_max) : null,
    salary_range: salary_range || null,
    openings_count: Number(openings_count) || 1,
    skills_required: skillsArr,
    description: description || null,
    status: 'submitted',
  });

  const employer = await Employer.findByPk(targetEmployerId);
  const hrUsers = await User.findAll({
    include: [{ model: Role, as: 'roles', where: { name: 'hr' }, through: { attributes: [] } }],
  });

  for (const hr of hrUsers) {
    await createNotification({
      userId: hr.id,
      title: 'New Client Requisition Raised',
      message: `${employer?.company_name || 'Client'} raised a requisition for "${reqRecord.title}" (${reqRecord.location}).`,
      type: 'info',
      link: '/hr/requisitions',
    });
  }

  await logAudit({
    userId: req.user.id,
    action: 'REQUISITION_CREATED',
    entityType: 'job_requisition',
    entityId: reqRecord.id,
    details: { title: reqRecord.title, location: reqRecord.location },
    req,
  });

  res.status(201).json({ success: true, data: reqRecord });
});

exports.reviewRequisition = asyncHandler(async (req, res) => {
  const { action, hr_remarks } = req.body;
  const requisition = await JobRequisition.findByPk(req.params.id, {
    include: [{ model: Employer, as: 'employer' }],
  });
  if (!requisition) throw new ApiError(404, 'Requisition not found');

  if (!['post_job', 'approve', 'reject', 'close'].includes(action)) {
    throw new ApiError(400, 'Invalid review action');
  }

  const result = await sequelize.transaction(async (t) => {
    let jobPost = null;
    let nextStatus = requisition.status;

    if (action === 'post_job') {
      nextStatus = 'posted';
      const existingPost = await JobPost.findOne({ where: { requisition_id: requisition.id }, transaction: t });
      if (!existingPost) {
        jobPost = await JobPost.create(
          {
            requisition_id: requisition.id,
            employer_id: requisition.employer_id,
            posted_by: req.user.id,
            title: requisition.title,
            department: requisition.department,
            location: requisition.location,
            latitude: requisition.latitude,
            longitude: requisition.longitude,
            employment_type: requisition.employment_type,
            experience_min: requisition.experience_min,
            experience_max: requisition.experience_max,
            salary_range: requisition.salary_range,
            openings_count: requisition.openings_count,
            skills_required: requisition.skills_required,
            description: requisition.description,
            status: 'open',
            published_at: new Date(),
          },
          { transaction: t }
        );
      } else {
        jobPost = existingPost;
      }
    } else if (action === 'approve') {
      nextStatus = 'approved';
    } else if (action === 'reject') {
      nextStatus = 'rejected';
    } else if (action === 'close') {
      nextStatus = 'closed';
    }

    await requisition.update(
      {
        status: nextStatus,
        hr_remarks: hr_remarks !== undefined ? hr_remarks : requisition.hr_remarks,
        reviewed_by: req.user.id,
        reviewed_at: new Date(),
      },
      { transaction: t }
    );

    return { requisition, jobPost };
  });

  await createNotification({
    userId: requisition.requested_by,
    title: action === 'post_job' ? 'Requisition Posted as Job' : `Requisition ${result.requisition.status}`,
    message:
      action === 'post_job'
        ? `HR published "${requisition.title}" (${requisition.location}) for candidate applications.`
        : `Your requisition "${requisition.title}" was marked as ${result.requisition.status}.`,
    type: action === 'reject' ? 'warning' : 'success',
    link: '/employer/requisitions',
  });

  await logAudit({
    userId: req.user.id,
    action: `REQUISITION_${action.toUpperCase()}`,
    entityType: 'job_requisition',
    entityId: requisition.id,
    req,
  });

  res.json({ success: true, data: result });
});

exports.deleteRequisition = asyncHandler(async (req, res) => {
  const requisition = await JobRequisition.findByPk(req.params.id);
  if (!requisition) throw new ApiError(404, 'Requisition not found');

  if (req.user.roles.includes('employer') && !req.user.roles.includes('admin')) {
    const myEmployerId = await getEmployerIdForUser(req.user.id);
    if (requisition.employer_id !== myEmployerId) {
      throw new ApiError(403, 'Not authorized to delete this requisition');
    }
  }

  await requisition.destroy();

  await logAudit({
    userId: req.user.id,
    action: 'REQUISITION_DELETED',
    entityType: 'job_requisition',
    entityId: req.params.id,
    details: { title: requisition.title },
    req,
  });

  res.json({ success: true, message: 'Requisition deleted' });
});

// -------------------- HR JOB POSTS & APPLICATIONS --------------------

exports.listJobPosts = asyncHandler(async (req, res) => {
  const { status, search = '' } = req.query;
  const where = {};
  if (status) where.status = status;

  const jobs = await JobPost.findAll({
    where,
    include: [
      { model: Employer, as: 'employer', attributes: ['id', 'company_name', 'industry'] },
      { model: User, as: 'poster', attributes: ['id', 'full_name'] },
      {
        model: JobApplication,
        as: 'applications',
        include: [{ model: Candidate, as: 'candidate', attributes: ['id', 'full_name', 'email', 'location', 'status'] }],
      },
    ],
    order: [['published_at', 'DESC']],
  });

  const q = String(search || '').trim().toLowerCase();
  const filtered = !q
    ? jobs
    : jobs.filter((job) => {
        const skillsText = Array.isArray(job.skills_required) ? job.skills_required.join(' ') : '';
        const haystack = `${job.title || ''} ${job.location || ''} ${job.employer?.company_name || ''} ${skillsText}`.toLowerCase();
        return haystack.includes(q);
      });

  res.json({ success: true, data: filtered });
});

exports.createJobPost = asyncHandler(async (req, res) => {
  const {
    employer_id,
    title,
    department,
    location,
    latitude,
    longitude,
    employment_type,
    experience_min,
    experience_max,
    salary_range,
    openings_count,
    skills_required,
    description,
  } = req.body;

  if (!employer_id || !title || !location) {
    throw new ApiError(400, 'employer_id, title, and location are required');
  }

  const coords = attachCoords(location, latitude, longitude);
  const skillsArr = Array.isArray(skills_required)
    ? skills_required
    : String(skills_required || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  const post = await JobPost.create({
    employer_id,
    posted_by: req.user.id,
    title: title.trim(),
    department: department || null,
    location: location.trim(),
    latitude: coords.latitude,
    longitude: coords.longitude,
    employment_type: employment_type || 'full_time',
    experience_min: Number(experience_min) || 0,
    experience_max: experience_max ? Number(experience_max) : null,
    salary_range: salary_range || null,
    openings_count: Number(openings_count) || 1,
    skills_required: skillsArr,
    description: description || null,
    status: 'open',
    published_at: new Date(),
  });

  await logAudit({
    userId: req.user.id,
    action: 'JOB_POST_CREATED',
    entityType: 'job_post',
    entityId: post.id,
    req,
  });

  res.status(201).json({ success: true, data: post });
});

exports.updateJobPostStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const post = await JobPost.findByPk(req.params.id);
  if (!post) throw new ApiError(404, 'Job post not found');
  await post.update({ status });
  res.json({ success: true, data: post });
});

exports.deleteJobPost = asyncHandler(async (req, res) => {
  const post = await JobPost.findByPk(req.params.id);
  if (!post) throw new ApiError(404, 'Job post not found');

  await post.destroy();

  await logAudit({
    userId: req.user.id,
    action: 'JOB_POST_DELETED',
    entityType: 'job_post',
    entityId: req.params.id,
    details: { title: post.title },
    req,
  });

  res.json({ success: true, message: 'Job post deleted' });
});

exports.updateApplicationStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const appRecord = await JobApplication.findByPk(req.params.appId, {
    include: [
      { model: JobPost, as: 'jobPost' },
      { model: Candidate, as: 'candidate' },
    ],
  });
  if (!appRecord) throw new ApiError(404, 'Application not found');

  await appRecord.update({ status });

  if (appRecord.candidate?.user_id) {
    await createNotification({
      userId: appRecord.candidate.user_id,
      title: 'Application Status Updated',
      message: `Your application for "${appRecord.jobPost?.title}" is now "${status}".`,
      type: status === 'rejected' ? 'warning' : 'success',
      link: '/candidate/status',
    });
  }

  res.json({ success: true, data: appRecord });
});

// -------------------- CANDIDATE INDIA MAP & APPLY --------------------

exports.getIndiaCities = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: INDIA_CITIES.map(({ name, state, region, lat, lng }) => ({ name, state, region, lat, lng })),
  });
});

exports.searchJobsOnMap = asyncHandler(async (req, res) => {
  const { location = '', search = '', skill = '', lat: queryLat, lng: queryLng } = req.query;

  const openJobs = await JobPost.findAll({
    where: { status: 'open' },
    include: [{ model: Employer, as: 'employer', attributes: ['id', 'company_name', 'industry'] }],
    order: [['published_at', 'DESC']],
  });

  // Track jobs already applied, candidate's saved skills, and profile location fallback
  let appliedJobIds = new Set();
  let candidateSkills = [];
  let candidateProfileLocation = '';
  if (req.user.roles.includes('candidate')) {
    const candidate = await Candidate.findOne({
      where: { user_id: req.user.id },
      include: [{ model: CandidateSkill, as: 'skills', attributes: ['skill_name'] }],
    });
    if (candidate) {
      candidateProfileLocation = candidate.location || '';
      candidateSkills = (candidate.skills || []).map((s) => s.skill_name.toLowerCase());
      const apps = await JobApplication.findAll({
        where: { candidate_id: candidate.id },
        attributes: ['job_post_id'],
        raw: true,
      });
      appliedJobIds = new Set(apps.map((a) => a.job_post_id));
    }
  }

  const keywordLower = String(search || '').trim().toLowerCase();
  const requestedSkills = String(skill || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const hasGpsCoords =
    queryLat !== undefined &&
    queryLng !== undefined &&
    queryLat !== '' &&
    queryLng !== '' &&
    Number.isFinite(Number(queryLat)) &&
    Number.isFinite(Number(queryLng));

  let searchedLoc = null;
  if (location && String(location).trim()) {
    searchedLoc = resolveCityCoordinates(location);
  } else if (hasGpsCoords) {
    const nearestCity = findNearestCity(Number(queryLat), Number(queryLng));
    if (nearestCity) {
      searchedLoc = {
        ...nearestCity,
        lat: Number(queryLat),
        lng: Number(queryLng),
        matchType: 'gps',
      };
    }
  } else if (candidateProfileLocation) {
    searchedLoc = resolveCityCoordinates(candidateProfileLocation);
  }

  // Filter by keyword (title, department, description, skills_required)
  const keywordFilteredJobs = openJobs.filter((job) => {
    if (!keywordLower) return true;
    const skillsText = Array.isArray(job.skills_required) ? job.skills_required.join(' ') : '';
    const haystack = `${job.title || ''} ${job.department || ''} ${job.description || ''} ${skillsText}`.toLowerCase();
    return haystack.includes(keywordLower);
  });

  // Build city buckets across open jobs
  const locationGroups = new Map();
  const enrichedJobs = keywordFilteredJobs.map((job) => {
    const plain = job.toJSON();
    const cityMeta = resolveCityCoordinates(plain.location);
    const lat = plain.latitude !== null ? Number(plain.latitude) : cityMeta?.lat ?? null;
    const lng = plain.longitude !== null ? Number(plain.longitude) : cityMeta?.lng ?? null;
    const cityKey = cityMeta?.name || plain.location.split(',')[0].trim();
    const stateName = cityMeta?.state || '';
    const regionName = cityMeta?.region || '';

    const distanceKm =
      searchedLoc && lat !== null && lng !== null
        ? haversineKm(searchedLoc.lat, searchedLoc.lng, lat, lng)
        : null;

    let isSearchedMatch = false;
    let isStateOrRegionMatch = false;
    if (searchedLoc) {
      if (searchedLoc.matchType === 'city' || searchedLoc.matchType === 'gps') {
        isSearchedMatch =
          cityKey.toLowerCase() === searchedLoc.name.toLowerCase() ||
          (distanceKm !== null && distanceKm <= 35);
        isStateOrRegionMatch =
          !isSearchedMatch &&
          ((stateName && stateName.toLowerCase() === searchedLoc.state.toLowerCase()) ||
            (regionName && regionName.toLowerCase() === searchedLoc.region.toLowerCase()));
      } else if (searchedLoc.matchType === 'state') {
        isSearchedMatch = Boolean(stateName && stateName.toLowerCase() === searchedLoc.state.toLowerCase());
        isStateOrRegionMatch =
          !isSearchedMatch && Boolean(regionName && regionName.toLowerCase() === searchedLoc.region.toLowerCase());
      } else if (searchedLoc.matchType === 'region') {
        isSearchedMatch = Boolean(regionName && regionName.toLowerCase() === searchedLoc.region.toLowerCase());
      }
    }

    const jobSkills = Array.isArray(plain.skills_required) ? plain.skills_required : [];
    const jobTextForSkill = `${jobSkills.join(' ')} ${plain.title || ''} ${plain.description || ''}`.toLowerCase();
    const activeSkillQueries = requestedSkills.length > 0 ? requestedSkills : candidateSkills;
    const matchedSkills = activeSkillQueries.filter((sq) => jobTextForSkill.includes(sq));
    const matchesRequestedSkill =
      requestedSkills.length === 0 ? true : matchedSkills.length > 0;

    if (lat !== null && lng !== null) {
      if (!locationGroups.has(cityKey)) {
        locationGroups.set(cityKey, {
          city: cityKey,
          state: stateName,
          region: regionName,
          locationLabel: plain.location,
          latitude: lat,
          longitude: lng,
          distance_km: distanceKm,
          isSearched: isSearchedMatch,
          isRegionMatch: isStateOrRegionMatch,
          jobCount: 0,
          skillMatchCount: 0,
        });
      }
      const grp = locationGroups.get(cityKey);
      grp.jobCount += 1;
      if (matchedSkills.length > 0) grp.skillMatchCount += 1;
    }

    return {
      ...plain,
      city: cityKey,
      state: stateName,
      region: regionName,
      latitude: lat,
      longitude: lng,
      distance_km: distanceKm,
      is_searched_location: isSearchedMatch,
      is_region_match: isStateOrRegionMatch,
      matched_skills: matchedSkills,
      matches_requested_skill: matchesRequestedSkill,
      already_applied: appliedJobIds.has(plain.id),
    };
  });

  let nearestLocations = [];
  if (searchedLoc) {
    nearestLocations = Array.from(locationGroups.values())
      .filter((loc) => !loc.isSearched && loc.distance_km !== null)
      .sort((a, b) => a.distance_km - b.distance_km)
      .slice(0, 3);
  }

  const nearestCitySet = new Set(nearestLocations.map((n) => n.city.toLowerCase()));

  const finalJobs = enrichedJobs
    .map((j) => {
      const matchTier = j.is_searched_location
        ? 'searched'
        : j.is_region_match
          ? 'region'
          : nearestCitySet.has(j.city.toLowerCase())
            ? 'nearest'
            : 'other';

      let recommendationReason = '';
      if (matchTier === 'searched') {
        recommendationReason =
          requestedSkills.length > 0 && j.matches_requested_skill
            ? `${j.city} • Skill Match`
            : `${j.city} (${j.region || 'India'})`;
      } else if (matchTier === 'region') {
        recommendationReason = `Same Region (${j.region || j.state})`;
      } else if (matchTier === 'nearest') {
        recommendationReason = `Nearest Hub (${j.distance_km} km)`;
      } else if (requestedSkills.length > 0 && j.matches_requested_skill) {
        recommendationReason = `Skill Match • ${j.city}`;
      }

      return {
        ...j,
        match_tier: matchTier,
        recommendation_reason: recommendationReason,
      };
    })
    .sort((a, b) => {
      const tierRank = { searched: 0, region: 1, nearest: 1, other: 2 };
      const skillDiff = Number(b.matches_requested_skill) - Number(a.matches_requested_skill);
      if (searchedLoc && tierRank[a.match_tier] !== tierRank[b.match_tier]) {
        return tierRank[a.match_tier] - tierRank[b.match_tier];
      }
      if (requestedSkills.length > 0 && skillDiff !== 0) {
        return skillDiff;
      }
      if (a.distance_km !== null && b.distance_km !== null && a.distance_km !== b.distance_km) {
        return a.distance_km - b.distance_km;
      }
      return skillDiff;
    });

  // Determine clear recommendation summary & fallback explanation
  const searchedExactCount = finalJobs.filter((j) => j.match_tier === 'searched').length;
  const searchedSkillCount = finalJobs.filter((j) => j.match_tier === 'searched' && j.matches_requested_skill).length;
  const regionCount = finalJobs.filter((j) => j.match_tier === 'region').length;

  let recommendationMode = 'all_india';
  let recommendationMessage = 'Showing all open jobs across India.';

  if (searchedLoc) {
    if (requestedSkills.length > 0) {
      if (searchedSkillCount > 0) {
        recommendationMode = 'city_skill_match';
        recommendationMessage = `Found ${searchedSkillCount} job(s) in ${searchedLoc.name} matching "${skill}", plus ${searchedLoc.region} region & 3 nearest hubs.`;
      } else if (searchedExactCount > 0) {
        recommendationMode = 'skill_fallback_in_city';
        recommendationMessage = `No "${skill}" roles in ${searchedLoc.name} — showing other roles in ${searchedLoc.name}, "${skill}" matches across nearby hubs, and 3 nearest locations.`;
      } else if (regionCount > 0) {
        recommendationMode = 'region_fallback';
        recommendationMessage = `No jobs directly in ${searchedLoc.name} — showing ${searchedLoc.region} region & 3 nearest locations.`;
      } else {
        recommendationMode = 'nearest_fallback';
        recommendationMessage = `No jobs in ${searchedLoc.name} or ${searchedLoc.region} region — falling back to the 3 nearest job post locations.`;
      }
    } else if (searchedExactCount > 0) {
      recommendationMode = 'city_match';
      recommendationMessage = `Showing ${searchedExactCount} job(s) in ${searchedLoc.name} (${searchedLoc.region} region), plus same-region & 3 nearest locations.`;
    } else if (regionCount > 0) {
      recommendationMode = 'region_fallback';
      recommendationMessage = `No open jobs directly in ${searchedLoc.name} — falling back to ${searchedLoc.region} region & 3 nearest locations.`;
    } else {
      recommendationMode = 'nearest_fallback';
      recommendationMessage = `No open jobs in ${searchedLoc.name} or ${searchedLoc.region} region — falling back to the 3 nearest job post locations.`;
    }
  } else if (requestedSkills.length > 0) {
    const skillCount = finalJobs.filter((j) => j.matches_requested_skill).length;
    recommendationMode = 'skill_only';
    recommendationMessage =
      skillCount > 0
        ? `Showing ${skillCount} job(s) matching "${skill}" across India.`
        : `No exact matches for "${skill}" — showing all open jobs across India.`;
  }

  const markers = Array.from(locationGroups.values()).map((loc) => ({
    ...loc,
    tier: loc.isSearched
      ? 'searched'
      : loc.isRegionMatch
        ? 'region'
        : nearestCitySet.has(loc.city.toLowerCase())
          ? 'nearest'
          : 'other',
  }));

  res.json({
    success: true,
    data: {
      recommendationSummary: {
        mode: recommendationMode,
        message: recommendationMessage,
        requestedSkills,
      },
      searchedLocation: searchedLoc
        ? {
            query: location,
            matchType: searchedLoc.matchType,
            city: searchedLoc.name,
            state: searchedLoc.state,
            region: searchedLoc.region,
            latitude: searchedLoc.lat,
            longitude: searchedLoc.lng,
            jobCount: searchedExactCount,
          }
        : null,
      nearestLocations,
      markers,
      jobs: finalJobs,
    },
  });
});

exports.applyToJob = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { cover_note } = req.body;

  const candidate = await Candidate.findOne({ where: { user_id: req.user.id } });
  if (!candidate) throw new ApiError(404, 'Candidate profile not found');

  const jobPost = await JobPost.findByPk(id, {
    include: [{ model: Employer, as: 'employer' }],
  });
  if (!jobPost || jobPost.status !== 'open') {
    throw new ApiError(404, 'Job post is unavailable or closed');
  }

  const existing = await JobApplication.findOne({
    where: { job_post_id: jobPost.id, candidate_id: candidate.id },
  });
  if (existing) {
    throw new ApiError(409, 'You have already applied for this job');
  }

  const now = new Date();
  const application = await sequelize.transaction(async (t) => {
    const appRec = await JobApplication.create(
      {
        job_post_id: jobPost.id,
        candidate_id: candidate.id,
        cover_note: cover_note || null,
        status: 'onboarding',
        onboarding_started_at: now,
        applied_at: now,
      },
      { transaction: t }
    );

    if (candidate.status === 'new') {
      await candidate.update({ status: 'screening' }, { transaction: t });
    }

    return appRec;
  });

  await recordStatusChange({
    candidateId: candidate.id,
    previousStatus: candidate.status,
    newStatus: candidate.status === 'new' ? 'screening' : candidate.status,
    remarks: `Applied for "${jobPost.title}" at ${jobPost.employer?.company_name || 'Employer'} — Onboarding process started`,
    changedBy: req.user.id,
  });

  if (jobPost.posted_by) {
    await createNotification({
      userId: jobPost.posted_by,
      title: 'New Job Application & Onboarding Started',
      message: `${candidate.full_name} applied for "${jobPost.title}" (${jobPost.location}).`,
      type: 'success',
      link: '/hr/jobs',
    });
  }

  await createNotification({
    userId: req.user.id,
    title: 'Application Submitted — Onboarding Started',
    message: `Your application for "${jobPost.title}" at ${jobPost.employer?.company_name || 'Employer'} is in onboarding.`,
    type: 'success',
    link: '/candidate/status',
  });

  await logAudit({
    userId: req.user.id,
    action: 'JOB_APPLICATION_SUBMITTED',
    entityType: 'job_application',
    entityId: application.id,
    details: { jobPostId: jobPost.id, title: jobPost.title },
    req,
  });

  res.status(201).json({
    success: true,
    message: 'Application submitted and onboarding process started!',
    data: application,
  });
});

exports.getMyApplications = asyncHandler(async (req, res) => {
  const candidate = await Candidate.findOne({ where: { user_id: req.user.id } });
  if (!candidate) return res.json({ success: true, data: [] });

  const applications = await JobApplication.findAll({
    where: { candidate_id: candidate.id },
    include: [
      {
        model: JobPost,
        as: 'jobPost',
        include: [{ model: Employer, as: 'employer', attributes: ['id', 'company_name', 'industry'] }],
      },
    ],
    order: [['applied_at', 'DESC']],
  });

  res.json({ success: true, data: applications });
});
