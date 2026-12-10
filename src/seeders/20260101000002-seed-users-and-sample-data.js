'use strict';
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const [roles] = await queryInterface.sequelize.query('SELECT id, name FROM roles');
    const roleMap = Object.fromEntries(roles.map((r) => [r.name, r.id]));

    const adminId = uuidv4();
    const hrId = uuidv4();
    const employerUserId = uuidv4();
    const salesId = uuidv4();
    const candUser1Id = uuidv4();
    const candUser2Id = uuidv4();

    const users = [
      {
        id: adminId,
        user_id: 'ADMIN-01',
        email: 'admin@talentpulse.io',
        password_hash: await bcrypt.hash('Admin@123', 10),
        full_name: 'Elena Vance',
        phone: '+1-555-0100',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: hrId,
        user_id: 'HR-01',
        email: 'hr@talentpulse.io',
        password_hash: await bcrypt.hash('Hr@12345', 10),
        full_name: 'Marcus Sterling',
        phone: '+1-555-0101',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: employerUserId,
        user_id: 'CLI-01',
        email: 'employer@techcorp.io',
        password_hash: await bcrypt.hash('Employer@123', 10),
        full_name: 'Claire Lin',
        phone: '+1-555-0102',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: salesId,
        user_id: 'SLS-01',
        email: 'sales@talentpulse.io',
        password_hash: await bcrypt.hash('Sales@123', 10),
        full_name: 'Devon Brooks',
        phone: '+1-555-0103',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: candUser1Id,
        user_id: 'CAND-001',
        email: 'candidate@talentpulse.io',
        password_hash: await bcrypt.hash('Candidate@123', 10),
        full_name: 'Aarav Mehta',
        phone: '+1-555-0191',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: candUser2Id,
        user_id: 'CAND-002',
        email: 'sophia.chen@example.com',
        password_hash: await bcrypt.hash('Candidate@123', 10),
        full_name: 'Sophia Chen',
        phone: '+1-555-0192',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ];

    await queryInterface.bulkInsert('users', users);

    await queryInterface.bulkInsert('user_roles', [
      { id: uuidv4(), user_id: adminId, role_id: roleMap.admin, assigned_by: adminId, created_at: now, updated_at: now },
      { id: uuidv4(), user_id: hrId, role_id: roleMap.hr, assigned_by: adminId, created_at: now, updated_at: now },
      { id: uuidv4(), user_id: employerUserId, role_id: roleMap.employer, assigned_by: adminId, created_at: now, updated_at: now },
      { id: uuidv4(), user_id: salesId, role_id: roleMap.sales, assigned_by: adminId, created_at: now, updated_at: now },
      { id: uuidv4(), user_id: candUser1Id, role_id: roleMap.candidate, assigned_by: hrId, created_at: now, updated_at: now },
      { id: uuidv4(), user_id: candUser2Id, role_id: roleMap.candidate, assigned_by: hrId, created_at: now, updated_at: now },
    ]);

    const employer1Id = uuidv4();
    const employer2Id = uuidv4();
    await queryInterface.bulkInsert('employers', [
      {
        id: employer1Id,
        company_name: 'TechCorp Solutions',
        industry: 'Enterprise Software',
        website: 'https://techcorp.example.com',
        company_size: '500-1000',
        headquarters: 'San Francisco, CA',
        contact_email: 'hiring@techcorp.io',
        contact_phone: '+1-555-0200',
        description: 'Cloud-native enterprise workflow and AI analytics platform.',
        status: 'active',
        created_by: adminId,
        created_at: now,
        updated_at: now,
      },
      {
        id: employer2Id,
        company_name: 'FinEdge Systems',
        industry: 'FinTech',
        website: 'https://finedge.example.com',
        company_size: '200-500',
        headquarters: 'New York, NY',
        contact_email: 'talent@finedge.io',
        contact_phone: '+1-555-0201',
        description: 'Next-generation institutional payment infrastructure.',
        status: 'active',
        created_by: adminId,
        created_at: now,
        updated_at: now,
      },
    ]);

    await queryInterface.bulkInsert('employer_users', [
      { id: uuidv4(), employer_id: employer1Id, user_id: employerUserId, designation: 'VP of Engineering', is_primary: true, created_at: now, updated_at: now },
    ]);

    const inv1Id = uuidv4();
    const inv2Id = uuidv4();
    const cand1Id = uuidv4();
    const cand2Id = uuidv4();
    const cand3Id = uuidv4();

    await queryInterface.bulkInsert('candidate_invitations', [
      {
        id: inv1Id,
        token_hash: crypto.createHash('sha256').update('demo-completed-token-1').digest('hex'),
        token_preview: 'demo-comp...en-1',
        candidate_name: 'Aarav Mehta',
        candidate_email: 'candidate@talentpulse.io',
        candidate_phone: '+1-555-0191',
        notes: 'Senior Full-Stack Engineer referral',
        status: 'completed',
        invited_by: hrId,
        candidate_id: cand1Id,
        expires_at: new Date(now.getTime() + 72 * 3600 * 1000),
        sent_at: new Date(now.getTime() - 48 * 3600 * 1000),
        completed_at: new Date(now.getTime() - 24 * 3600 * 1000),
        resend_count: 0,
        created_at: now,
        updated_at: now,
      },
      {
        id: inv2Id,
        token_hash: crypto.createHash('sha256').update('demo-pending-token-2').digest('hex'),
        token_preview: 'demo-pend...en-2',
        candidate_name: 'Liam OConnor',
        candidate_email: 'liam.oconnor@example.com',
        candidate_phone: '+1-555-0199',
        notes: 'Cloud Architect role',
        status: 'sent',
        invited_by: hrId,
        candidate_id: null,
        expires_at: new Date(now.getTime() + 72 * 3600 * 1000),
        sent_at: now,
        completed_at: null,
        resend_count: 0,
        created_at: now,
        updated_at: now,
      },
    ]);

    await queryInterface.bulkInsert('candidates', [
      {
        id: cand1Id,
        user_id: candUser1Id,
        invitation_id: inv1Id,
        created_by: hrId,
        full_name: 'Aarav Mehta',
        email: 'candidate@talentpulse.io',
        phone: '+1-555-0191',
        location: 'San Francisco, CA',
        headline: 'Senior Full-Stack Engineer (React, Node.js, PostgreSQL)',
        summary: '7+ years building scalable SaaS platforms, distributed APIs, and modern React frontends.',
        total_experience_years: 7.5,
        current_salary: '$145,000',
        expected_salary: '$165,000',
        notice_period: '30 days',
        preferred_roles: JSON.stringify(['Senior Software Engineer', 'Tech Lead']),
        preferred_locations: JSON.stringify(['San Francisco, CA', 'Remote']),
        status: 'shortlisted',
        profile_completion: 90,
        source: 'invitation',
        created_at: now,
        updated_at: now,
      },
      {
        id: cand2Id,
        user_id: candUser2Id,
        invitation_id: null,
        created_by: hrId,
        full_name: 'Sophia Chen',
        email: 'sophia.chen@example.com',
        phone: '+1-555-0192',
        location: 'New York, NY',
        headline: 'Product Designer & Design Systems Lead',
        summary: 'Enterprise UX specialist focused on B2B SaaS workflows and accessible component libraries.',
        total_experience_years: 5.0,
        current_salary: '$130,000',
        expected_salary: '$150,000',
        notice_period: '2 weeks',
        preferred_roles: JSON.stringify(['Lead Product Designer', 'Staff UX Designer']),
        preferred_locations: JSON.stringify(['New York, NY', 'Hybrid']),
        status: 'interviewing',
        profile_completion: 85,
        source: 'hr_created',
        created_at: now,
        updated_at: now,
      },
      {
        id: cand3Id,
        user_id: null,
        invitation_id: null,
        created_by: hrId,
        full_name: 'Noah Patel',
        email: 'noah.patel@example.com',
        phone: '+1-555-0193',
        location: 'Austin, TX',
        headline: 'DevOps & Kubernetes Platform Engineer',
        summary: 'AWS certified solutions architect specializing in Terraform, EKS, and observability.',
        total_experience_years: 6.0,
        current_salary: '$140,000',
        expected_salary: '$158,000',
        notice_period: 'Immediate',
        preferred_roles: JSON.stringify(['Staff DevOps Engineer', 'SRE']),
        preferred_locations: JSON.stringify(['Austin, TX', 'Remote']),
        status: 'screening',
        profile_completion: 70,
        source: 'hr_created',
        created_at: now,
        updated_at: now,
      },
    ]);

    await queryInterface.bulkInsert('candidate_education', [
      { id: uuidv4(), candidate_id: cand1Id, institution: 'UC Berkeley', degree: 'B.S.', field_of_study: 'Computer Science', start_year: 2014, end_year: 2018, grade: '3.8 GPA', created_at: now, updated_at: now },
      { id: uuidv4(), candidate_id: cand2Id, institution: 'Parsons School of Design', degree: 'B.F.A.', field_of_study: 'Communication Design', start_year: 2016, end_year: 2020, grade: '3.9 GPA', created_at: now, updated_at: now },
    ]);

    await queryInterface.bulkInsert('candidate_experience', [
      { id: uuidv4(), candidate_id: cand1Id, company_name: 'CloudScale Inc.', job_title: 'Senior Full-Stack Engineer', location: 'San Francisco, CA', start_date: '2021-04-01', is_current: true, description: 'Led multi-tenant SaaS architecture in Node.js and React.', created_at: now, updated_at: now },
      { id: uuidv4(), candidate_id: cand2Id, company_name: 'PixelCraft Studio', job_title: 'Senior Product Designer', location: 'New York, NY', start_date: '2022-01-15', is_current: true, description: 'Built enterprise design system used across 14 products.', created_at: now, updated_at: now },
    ]);

    await queryInterface.bulkInsert('candidate_skills', [
      { id: uuidv4(), candidate_id: cand1Id, skill_name: 'React.js', proficiency: 'expert', years_of_experience: 6, created_at: now, updated_at: now },
      { id: uuidv4(), candidate_id: cand1Id, skill_name: 'Node.js', proficiency: 'expert', years_of_experience: 7, created_at: now, updated_at: now },
      { id: uuidv4(), candidate_id: cand1Id, skill_name: 'PostgreSQL', proficiency: 'advanced', years_of_experience: 5, created_at: now, updated_at: now },
      { id: uuidv4(), candidate_id: cand2Id, skill_name: 'Figma', proficiency: 'expert', years_of_experience: 5, created_at: now, updated_at: now },
      { id: uuidv4(), candidate_id: cand3Id, skill_name: 'Kubernetes', proficiency: 'expert', years_of_experience: 4, created_at: now, updated_at: now },
    ]);

    const share1Id = uuidv4();
    const share2Id = uuidv4();
    await queryInterface.bulkInsert('candidate_employer_shares', [
      { id: share1Id, candidate_id: cand1Id, employer_id: employer1Id, shared_by: hrId, status: 'shortlisted', hr_notes: 'Strong backend & frontend match.', shared_at: now, created_at: now, updated_at: now },
      { id: share2Id, candidate_id: cand2Id, employer_id: employer1Id, shared_by: hrId, status: 'interviewing', hr_notes: 'Top design systems candidate.', shared_at: now, created_at: now, updated_at: now },
    ]);

    const interview1Id = uuidv4();
    await queryInterface.bulkInsert('interviews', [
      {
        id: interview1Id,
        candidate_id: cand2Id,
        employer_id: employer1Id,
        share_id: share2Id,
        scheduled_by: employerUserId,
        interview_type: 'video',
        scheduled_at: new Date(now.getTime() + 48 * 3600 * 1000),
        duration_minutes: 60,
        meeting_link: 'https://meet.talentpulse.io/room-design-01',
        status: 'scheduled',
        notes: 'Portfolio walkthrough & system design discussion',
        created_at: now,
        updated_at: now,
      },
    ]);

    const lead1Id = uuidv4();
    const lead2Id = uuidv4();
    await queryInterface.bulkInsert('sales_leads', [
      {
        id: lead1Id,
        company_name: 'Apex HealthTech',
        contact_name: 'Dr. Maya Rao',
        contact_email: 'maya.rao@apexhealth.io',
        contact_phone: '+1-555-0301',
        industry: 'Healthcare Technology',
        source: 'inbound',
        estimated_value: 48000,
        stage: 'proposal',
        assigned_to: salesId,
        next_follow_up_at: new Date(now.getTime() + 24 * 3600 * 1000),
        notes: 'Looking for 15 senior engineers in Q1.',
        created_at: now,
        updated_at: now,
      },
      {
        id: lead2Id,
        company_name: 'Nova Logistics',
        contact_name: 'James Carter',
        contact_email: 'jcarter@novalogistics.com',
        contact_phone: '+1-555-0302',
        industry: 'Supply Chain',
        source: 'outbound',
        estimated_value: 32000,
        stage: 'qualified',
        assigned_to: salesId,
        next_follow_up_at: new Date(now.getTime() + 72 * 3600 * 1000),
        notes: 'Interested in enterprise recruitment retainer.',
        created_at: now,
        updated_at: now,
      },
    ]);

    await queryInterface.bulkInsert('lead_activities', [
      {
        id: uuidv4(),
        lead_id: lead1Id,
        user_id: salesId,
        activity_type: 'demo',
        subject: 'Platform Walkthrough & Pricing Proposal',
        description: 'Demonstrated candidate sharing & interview feedback portal.',
        outcome: 'Positive - requested formal SLA',
        completed_at: now,
        created_at: now,
        updated_at: now,
      },
    ]);

    await queryInterface.bulkInsert('notifications', [
      {
        id: uuidv4(),
        user_id: hrId,
        title: 'Candidate Profile Completed',
        message: 'Aarav Mehta completed registration via invitation link.',
        type: 'invitation',
        link: `/hr/candidates/${cand1Id}`,
        is_read: false,
        created_at: now,
        updated_at: now,
      },
      {
        id: uuidv4(),
        user_id: employerUserId,
        title: 'New Candidate Shared',
        message: 'HR shared Aarav Mehta with TechCorp Solutions.',
        type: 'info',
        link: '/employer/candidates',
        is_read: false,
        created_at: now,
        updated_at: now,
      },
    ]);

    await queryInterface.bulkInsert('system_settings', [
      { id: uuidv4(), key: 'platform_name', value: 'TalentPulse SaaS', category: 'general', description: 'Platform display name', is_public: true, updated_by: adminId, created_at: now, updated_at: now },
      { id: uuidv4(), key: 'invitation_expiry_hours', value: '72', category: 'invitations', description: 'Default candidate invitation expiry in hours', is_public: false, updated_by: adminId, created_at: now, updated_at: now },
      { id: uuidv4(), key: 'smtp_from_name', value: 'TalentPulse HR', category: 'email', description: 'Default sender display name', is_public: false, updated_by: adminId, created_at: now, updated_at: now },
      { id: uuidv4(), key: 'allow_candidate_self_update', value: 'true', category: 'candidates', description: 'Allow candidates to update profile after submission', is_public: false, updated_by: adminId, created_at: now, updated_at: now },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('system_settings', null, {});
    await queryInterface.bulkDelete('notifications', null, {});
    await queryInterface.bulkDelete('lead_activities', null, {});
    await queryInterface.bulkDelete('sales_leads', null, {});
    await queryInterface.bulkDelete('interviews', null, {});
    await queryInterface.bulkDelete('candidate_employer_shares', null, {});
    await queryInterface.bulkDelete('candidate_skills', null, {});
    await queryInterface.bulkDelete('candidate_experience', null, {});
    await queryInterface.bulkDelete('candidate_education', null, {});
    await queryInterface.bulkDelete('candidates', null, {});
    await queryInterface.bulkDelete('candidate_invitations', null, {});
    await queryInterface.bulkDelete('employer_users', null, {});
    await queryInterface.bulkDelete('employers', null, {});
    await queryInterface.bulkDelete('user_roles', null, {});
    await queryInterface.bulkDelete('users', null, {});
  },
};
