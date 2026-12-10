'use strict';
const { v4: uuidv4 } = require('uuid');

module.exports = {
  async up(queryInterface) {
    const now = new Date();

    const roles = [
      { id: uuidv4(), name: 'admin', display_name: 'Administrator', description: 'Full platform control, user & role management, audit logs, and settings.', is_system: true, created_at: now, updated_at: now },
      { id: uuidv4(), name: 'hr', display_name: 'HR / Recruiter', description: 'Manage candidate invitations, onboarding, profiles, documents, and employer sharing.', is_system: true, created_at: now, updated_at: now },
      { id: uuidv4(), name: 'candidate', display_name: 'Candidate / Jobseeker', description: 'Manage personal profile, qualifications, experience, skills, and documents.', is_system: true, created_at: now, updated_at: now },
      { id: uuidv4(), name: 'employer', display_name: 'Client / Employer', description: 'View shared candidates, shortlist/reject, schedule interviews, and submit feedback.', is_system: true, created_at: now, updated_at: now },
      { id: uuidv4(), name: 'sales', display_name: 'Sales / Marketing', description: 'Manage client leads, acquisition pipelines, follow-ups, and conversion analytics.', is_system: true, created_at: now, updated_at: now },
    ];

    await queryInterface.bulkInsert('roles', roles);

    const permissions = [
      { id: uuidv4(), code: 'users.manage', module: 'users', description: 'Create, edit, activate/deactivate users', created_at: now, updated_at: now },
      { id: uuidv4(), code: 'roles.manage', module: 'roles', description: 'Manage roles and permissions', created_at: now, updated_at: now },
      { id: uuidv4(), code: 'settings.manage', module: 'settings', description: 'Manage system settings and email templates', created_at: now, updated_at: now },
      { id: uuidv4(), code: 'audit.view', module: 'audit', description: 'View system audit logs', created_at: now, updated_at: now },
      { id: uuidv4(), code: 'invitations.create', module: 'invitations', description: 'Create and send candidate invitations', created_at: now, updated_at: now },
      { id: uuidv4(), code: 'invitations.view', module: 'invitations', description: 'View and track candidate invitations', created_at: now, updated_at: now },
      { id: uuidv4(), code: 'candidates.view', module: 'candidates', description: 'View candidate profiles', created_at: now, updated_at: now },
      { id: uuidv4(), code: 'candidates.manage', module: 'candidates', description: 'Create, edit, and update candidate status', created_at: now, updated_at: now },
      { id: uuidv4(), code: 'candidates.self', module: 'candidates', description: 'Manage own candidate profile', created_at: now, updated_at: now },
      { id: uuidv4(), code: 'employers.view', module: 'employers', description: 'View employer profiles', created_at: now, updated_at: now },
      { id: uuidv4(), code: 'employers.manage', module: 'employers', description: 'Manage employer profiles and shared candidates', created_at: now, updated_at: now },
      { id: uuidv4(), code: 'interviews.manage', module: 'interviews', description: 'Schedule interviews and submit feedback', created_at: now, updated_at: now },
      { id: uuidv4(), code: 'leads.manage', module: 'sales', description: 'Manage sales leads and activities', created_at: now, updated_at: now },
      { id: uuidv4(), code: 'reports.view', module: 'reports', description: 'View and export analytics reports', created_at: now, updated_at: now },
    ];

    await queryInterface.bulkInsert('permissions', permissions);

    const roleByName = Object.fromEntries(roles.map((r) => [r.name, r.id]));
    const permByCode = Object.fromEntries(permissions.map((p) => [p.code, p.id]));

    const matrix = {
      admin: permissions.map((p) => p.code),
      hr: [
        'invitations.create',
        'invitations.view',
        'candidates.view',
        'candidates.manage',
        'employers.view',
        'employers.manage',
        'interviews.manage',
        'reports.view',
      ],
      candidate: ['candidates.self'],
      employer: ['employers.view', 'employers.manage', 'candidates.view', 'interviews.manage', 'reports.view'],
      sales: ['leads.manage', 'employers.view', 'reports.view'],
    };

    const rolePermissions = [];
    for (const [roleName, codes] of Object.entries(matrix)) {
      for (const code of codes) {
        rolePermissions.push({
          id: uuidv4(),
          role_id: roleByName[roleName],
          permission_id: permByCode[code],
          created_at: now,
          updated_at: now,
        });
      }
    }

    await queryInterface.bulkInsert('role_permissions', rolePermissions);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('role_permissions', null, {});
    await queryInterface.bulkDelete('permissions', null, {});
    await queryInterface.bulkDelete('roles', null, {});
  },
};
