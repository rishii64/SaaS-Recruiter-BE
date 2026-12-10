'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('job_requisitions', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },
      employer_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'employers', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      requested_by: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      title: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      department: {
        type: Sequelize.STRING(120),
        allowNull: true,
      },
      location: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },
      latitude: {
        type: Sequelize.DECIMAL(9, 6),
        allowNull: true,
      },
      longitude: {
        type: Sequelize.DECIMAL(9, 6),
        allowNull: true,
      },
      employment_type: {
        type: Sequelize.ENUM('full_time', 'part_time', 'contract', 'internship', 'remote'),
        defaultValue: 'full_time',
        allowNull: false,
      },
      experience_min: {
        type: Sequelize.DECIMAL(4, 1),
        defaultValue: 0,
      },
      experience_max: {
        type: Sequelize.DECIMAL(4, 1),
        allowNull: true,
      },
      salary_range: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      openings_count: {
        type: Sequelize.INTEGER,
        defaultValue: 1,
        allowNull: false,
      },
      skills_required: {
        type: Sequelize.JSONB,
        defaultValue: [],
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      status: {
        type: Sequelize.ENUM('submitted', 'approved', 'posted', 'rejected', 'closed'),
        defaultValue: 'submitted',
        allowNull: false,
      },
      hr_remarks: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      reviewed_by: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE',
      },
      reviewed_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
    });

    await queryInterface.addIndex('job_requisitions', ['employer_id']);
    await queryInterface.addIndex('job_requisitions', ['status']);

    await queryInterface.createTable('job_posts', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },
      requisition_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'job_requisitions', key: 'id' },
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE',
      },
      employer_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'employers', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      posted_by: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE',
      },
      title: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      department: {
        type: Sequelize.STRING(120),
        allowNull: true,
      },
      location: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },
      latitude: {
        type: Sequelize.DECIMAL(9, 6),
        allowNull: true,
      },
      longitude: {
        type: Sequelize.DECIMAL(9, 6),
        allowNull: true,
      },
      employment_type: {
        type: Sequelize.ENUM('full_time', 'part_time', 'contract', 'internship', 'remote'),
        defaultValue: 'full_time',
        allowNull: false,
      },
      experience_min: {
        type: Sequelize.DECIMAL(4, 1),
        defaultValue: 0,
      },
      experience_max: {
        type: Sequelize.DECIMAL(4, 1),
        allowNull: true,
      },
      salary_range: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      openings_count: {
        type: Sequelize.INTEGER,
        defaultValue: 1,
        allowNull: false,
      },
      skills_required: {
        type: Sequelize.JSONB,
        defaultValue: [],
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      status: {
        type: Sequelize.ENUM('open', 'paused', 'closed'),
        defaultValue: 'open',
        allowNull: false,
      },
      published_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
    });

    await queryInterface.addIndex('job_posts', ['status']);
    await queryInterface.addIndex('job_posts', ['location']);

    await queryInterface.createTable('job_applications', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },
      job_post_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'job_posts', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      candidate_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'candidates', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      cover_note: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      status: {
        type: Sequelize.ENUM('applied', 'onboarding', 'shortlisted', 'interviewing', 'offered', 'hired', 'rejected'),
        defaultValue: 'onboarding',
        allowNull: false,
      },
      onboarding_started_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      applied_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
    });

    await queryInterface.addConstraint('job_applications', {
      fields: ['job_post_id', 'candidate_id'],
      type: 'unique',
      name: 'uq_job_applications_post_candidate',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('job_applications');
    await queryInterface.dropTable('job_posts');
    await queryInterface.dropTable('job_requisitions');
  },
};
